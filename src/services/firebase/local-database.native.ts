// No Android o Firestore guarda tudo só na memória. A cópia em arquivo é da feature: `history-copy.repo.ts`
// e `reading-outbox.ts`.

export function releaseLocalDatabase(): void {}

export function localDatabaseReady(): Promise<void> {
  return Promise.resolve();
}

/** Aqui quem sabe é o `reading-outbox.ts`; sem resposta, vale avisar. */
export function hasUnsentWritesOf(_uid: string): Promise<boolean> {
  return Promise.resolve(true);
}

export function announceLocalClearing(): void {}

export async function finishInterruptedClearing(): Promise<void> {}

export async function clearLocalDatabase(_deletedUid?: string): Promise<void> {}
