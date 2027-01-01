import { clearIndexedDbPersistence } from 'firebase/firestore';

import { userDocPath } from '@/lib/firestore-paths';
import { logError } from '@/lib/logger';

import { app, firestore, renewFirestore } from './firebase.web';

/**
 * A cópia das medições que o Firestore guarda no navegador (IndexedDB). O banco é um só para todas as
 * contas e para todas as abas: apagá-lo leva também o que ainda não foi enviado, então isso é conferido antes.
 */

/** Uma aba congelada pelo navegador pode segurar o banco: a pessoa não fica esperando por ela. */
const CLEAR_WAIT_MS = 3000;

/** Existe enquanto uma limpeza não termina: se a página fechar no meio, a próxima abertura a refaz. */
const CLEARING_KEY = 'bp-tracker:clearing-copy';

let work: Promise<void> = Promise.resolve();

/** Chamar antes de encerrar a sessão que terá a cópia apagada. */
export function announceLocalClearing(): void {
  try {
    window.localStorage.setItem(CLEARING_KEY, '1');
  } catch {
    // Sem a anotação, a limpeza acontece do mesmo jeito; só não é refeita se for interrompida.
    logError('firestore.copy.announce', new Error('Não foi possível anotar a limpeza da cópia.'));
  }
}

/**
 * Ao abrir sem ninguém conectado. Só com a anotação: apagar o banco encerra o Firestore das outras abas, e uma
 * delas pode estar entrando na conta neste momento.
 */
export async function finishInterruptedClearing(): Promise<void> {
  let isPending: boolean;
  try {
    isPending = window.localStorage.getItem(CLEARING_KEY) !== null;
  } catch {
    // Armazenamento bloqueado: a cópia também não foi para o disco.
    return;
  }
  if (isPending) await clearLocalDatabase();
}

/**
 * Ao fim da sessão, em todas as abas: solta o banco. Quando uma aba o apaga, o SDK encerra o Firestore das
 * outras, que sem isto não voltariam a funcionar no próximo login.
 */
export function releaseLocalDatabase(): void {
  const ended = renewFirestore();
  work = Promise.all([work, ended]).then(
    () => undefined,
    () => logError('firestore.release', new Error('Falha ao encerrar o Firestore da sessão anterior')),
  );
}

/** Quem entra espera a limpeza terminar: um Firestore aberto no meio dela seria encerrado junto. Nunca rejeita. */
export function localDatabaseReady(): Promise<void> {
  return work;
}

/**
 * Apaga a cópia do navegador, a não ser que alguma conta ainda tenha algo a enviar. O que era da conta
 * excluída (`deletedUid`) não conta: o servidor já não o aceita. Só chamar sem ninguém conectado.
 */
export async function clearLocalDatabase(deletedUid?: string): Promise<void> {
  announceLocalClearing();
  const previous = work;
  const ended = renewFirestore();
  const clearing = (async () => {
    await previous;
    await ended;
    if (!await hasUnsentWrites((uid) => uid !== deletedUid)) await clearIndexedDbPersistence(firestore);
    forgetLocalClearing();
  })();
  work = clearing.catch(() => undefined);

  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      clearing,
      new Promise((_resolve, reject) => {
        timer = setTimeout(() => reject(new Error('local-database-blocked')), CLEAR_WAIT_MS);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

function forgetLocalClearing(): void {
  try {
    window.localStorage.removeItem(CLEARING_KEY);
  } catch {
    logError('firestore.copy.forget', new Error('Não foi possível apagar a anotação da limpeza.'));
  }
}

/** Se esta conta tem alguma medição, correção ou exclusão que o servidor ainda não confirmou. */
export function hasUnsentWritesOf(uid: string): Promise<boolean> {
  return hasUnsentWrites((owner) => owner === uid);
}

/**
 * O perfil é regravado a cada abertura, e sem rede fica na fila: perdê-lo não custa nada, e contá-lo faria a saída
 * avisar de medições que não existem e deixar a cópia no navegador. O que não for reconhecido conta como medição.
 */
function isProfileOnly(userId: unknown, mutations: unknown): boolean {
  return typeof userId === 'string' && Array.isArray(mutations) && mutations.length > 0
    && mutations.every((mutation: { update?: { name?: unknown } } | null) => {
      const name = mutation?.update?.name;
      return typeof name === 'string' && name.endsWith(`/documents/${userDocPath(userId)}`);
    });
}

/**
 * O SDK não responde por conta: `waitForPendingWrites` só vale para a conectada e, até a versão 4.17 do
 * Firestore, às vezes espera pelo que outra deixou. Nome do banco e da fila são internos dele: se mudarem,
 * isto rejeita, nada é apagado e o e2e da Web falha.
 */
function hasUnsentWrites(matches: (uid: unknown) => boolean): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(`firestore/${app.name}/${app.options.projectId}/main`);
    let isMissing = false;
    request.onupgradeneeded = () => {
      // Ainda não existe: desiste de criá-lo.
      isMissing = true;
      request.transaction?.abort();
    };
    request.onerror = () => (isMissing ? resolve(false) : reject(new Error('local-database-unreadable')));
    request.onsuccess = () => {
      const database = request.result;
      try {
        const writes = database.transaction('mutations').objectStore('mutations').openCursor();
        const finish = (hasWrites: boolean) => { database.close(); resolve(hasWrites); };
        writes.onsuccess = () => {
          const cursor = writes.result;
          if (cursor === null) return finish(false);
          const { userId, mutations } = cursor.value as { userId?: unknown; mutations?: unknown };
          if (matches(userId) && !isProfileOnly(userId, mutations)) return finish(true);
          cursor.continue();
        };
        writes.onerror = () => { database.close(); reject(new Error('local-database-unreadable')); };
      } catch {
        database.close();
        reject(new Error('local-database-unreadable'));
      }
    };
  });
}
