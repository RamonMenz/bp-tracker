import { waitForPendingWrites } from 'firebase/firestore';
import { collection, doc, getDocs, getFirestore, limit, query, writeBatch } from 'firebase/firestore/lite';

import { devicesCollectionPath, readingsCollectionPath, userDocPath } from '@/lib/firestore-paths';
import { app, firestore } from '@/services/firebase';

const BATCH_SIZE = 500;
const PENDING_WRITES_TIMEOUT_MS = 10_000;

async function flushPendingWrites(): Promise<void> {
  // O SDK principal pode ter medições enfileiradas. Sincronize-as antes de listar o servidor.
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      waitForPendingWrites(firestore),
      new Promise<never>((_, reject) => {
        timeout = setTimeout(() => {
          reject(Object.assign(new Error('Escritas pendentes sem confirmação'), { code: 'deadline-exceeded' }));
        }, PENDING_WRITES_TIMEOUT_MS);
      }),
    ]);
  } finally {
    clearTimeout(timeout);
  }
}

export async function deleteAccountCollections(uid: string): Promise<void> {
  await flushPendingWrites();

  // Firestore Lite usa o Auth e o App Check do mesmo app. Leituras e commits vão direto ao
  // servidor, sem cache nem fila offline. As rules só permitem estas duas subcoleções.
  const server = getFirestore(app);
  const paths = [readingsCollectionPath(uid), devicesCollectionPath(uid)];

  for (const path of paths) {
    const page = query(collection(server, path), limit(BATCH_SIZE));
    while (true) {
      const snapshot = await getDocs(page);
      if (snapshot.empty) break;

      const batch = writeBatch(server);
      for (const document of snapshot.docs) {
        batch.delete(document.ref);
      }
      await batch.commit();
    }
  }
}

export async function deleteAccountProfile(uid: string): Promise<void> {
  const server = getFirestore(app);
  const batch = writeBatch(server);
  batch.delete(doc(server, userDocPath(uid)));
  await batch.commit();
  // schedules/{uid} é exclusivo do Admin SDK e não é criado sem as Cloud Functions.
}
