import { collection, doc, getDocs, getFirestore, limit, query, setDoc, writeBatch } from 'firebase/firestore/lite';

import { accountDeletionDocPath, devicesCollectionPath, readingsCollectionPath, userDocPath } from '@/lib/firestore-paths';
import { app } from '@/services/firebase';

const BATCH_SIZE = 500;

export async function markAccountForDeletion(uid: string): Promise<void> {
  // O commit no servidor fecha a entrada para todas as escritas, inclusive as que ainda
  // estão na fila offline de outro cliente. O marcador fica válido após excluir o Auth.
  await setDoc(doc(getFirestore(app), accountDeletionDocPath(uid)), {});
}

export async function deleteAccountCollections(uid: string, assertCurrentSession: () => void): Promise<void> {
  // Firestore Lite usa o Auth e o App Check do mesmo app. Leituras e commits vão direto ao
  // servidor, sem cache nem fila offline. As rules só permitem estas duas subcoleções.
  const server = getFirestore(app);
  const paths = [readingsCollectionPath(uid), devicesCollectionPath(uid)];

  for (const path of paths) {
    const page = query(collection(server, path), limit(BATCH_SIZE));
    while (true) {
      assertCurrentSession();
      const snapshot = await getDocs(page);
      assertCurrentSession();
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
