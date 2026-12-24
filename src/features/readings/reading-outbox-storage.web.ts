import type { ReadingOutboxStorage } from './reading-outbox';

// Na Web a fila do próprio Firestore já sobrevive ao fechamento (`persistentLocalCache` em
// firebase.web.ts): uma segunda cópia da medição no navegador só aumentaria a exposição.
export const readingOutboxStorage: ReadingOutboxStorage | null = null;
