import { z } from 'zod';

import { logError } from '@/lib/logger';
import type { ReadingInput } from '@/types/models';

import { READING_CHANGES, readingInputSchema, type ReadingChange } from './reading.schema';
import { readingOutboxStorage } from './reading-outbox-storage';

/**
 * Cópia local das medições que o servidor ainda não confirmou — só no Android.
 *
 * No React Native o SDK do Firestore guarda a fila offline apenas em MEMÓRIA (não há IndexedDB):
 * sem esta cópia, fechar o app antes de a rede voltar perde uma medição já informada como
 * "Pendente de sincronização". O Firestore continua dono do envio, do cache e do que a tela
 * mostra; aqui só fica o necessário para refazer a escrita, com o MESMO id, na próxima abertura.
 *
 * Uma chave por medição: apagar é uma operação única e um item ilegível não afeta os outros.
 * Nada daqui vai para log, e falha de armazenamento nunca derruba o registro.
 */
export interface ReadingOutboxStorage {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
  getAllKeys: () => Promise<readonly string[]>;
}

export type OutboxEntry =
  /**
   * `amended`: alterada depois de criada; se a criação já chegou ao servidor, falta a alteração.
   * `changed` diz o que ela mudou; sem ele (cópia de versão anterior do app), vale inteira.
   */
  | { kind: 'create'; amended: boolean; input: ReadingInput; changed?: readonly ReadingChange[] }
  | { kind: 'update'; input: ReadingInput; changed?: readonly ReadingChange[] }
  | { kind: 'delete' };

export type OutboxWrite =
  | { kind: 'create'; input: ReadingInput }
  | { kind: 'update'; input: ReadingInput; changed?: readonly ReadingChange[] }
  /** A linha some do Histórico na hora: sem a cópia, reapareceria se o app fechasse sem rede. */
  | { kind: 'delete' };

export interface OutboxTicket {
  /** `false` na Web, onde o próprio Firestore persiste a fila. */
  isDurable: boolean;
  /** Resolve quando a cópia está no disco. Nunca rejeita. */
  stored: Promise<void>;
  /** O servidor confirmou: apaga a cópia, salvo se houver alteração mais nova. Nunca rejeita. */
  confirm: () => Promise<void>;
  /** A tela avisou que NÃO salvou: a cópia não pode reaparecer depois. Nunca rejeita. */
  discard: () => Promise<void>;
}

export interface InterruptedWrite {
  readingId: string;
  entry: OutboxEntry;
  confirm: () => Promise<void>;
}

const KEY_PREFIX = '@aferi/reading-outbox/';

const storedInputSchema = z.preprocess((value) => {
  if (typeof value !== 'object' || value === null || !('measuredAt' in value)) return value;
  // JSON guarda a data como texto ISO.
  return { ...value, measuredAt: typeof value.measuredAt === 'string' ? new Date(value.measuredAt) : value.measuredAt };
}, readingInputSchema);

const storedChangesSchema = z.array(z.enum(READING_CHANGES)).optional();

const entrySchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('create'), amended: z.boolean(), input: storedInputSchema, changed: storedChangesSchema }).strict(),
  z.object({ kind: z.literal('update'), input: storedInputSchema, changed: storedChangesSchema }).strict(),
  z.object({ kind: z.literal('delete') }).strict(),
]);

/**
 * Última revisão de cada chave escrita NESTE processo. Serve a dois fins: a confirmação de uma
 * escrita antiga não apaga a alteração mais nova, e a retomada ignora o que ainda está na fila em
 * memória do Firestore.
 */
const revisions = new Map<string, number>();
let lastRevision = 0;
let queue: Promise<unknown> = Promise.resolve();

function ownerPrefix(uid: string): string {
  return `${KEY_PREFIX}${uid}/`;
}

/** Uma operação por vez: alterar uma cópia é ler e regravar. */
function enqueue<T>(operation: () => Promise<T>): Promise<T> {
  const result = queue.then(operation);
  queue = result.catch(() => undefined);
  return result;
}

function enqueueSafely(scope: string, uid: string, operation: () => Promise<void>): Promise<void> {
  // O erro do armazenamento pode carregar conteúdo: registra-se só que falhou.
  return enqueue(operation).catch(() => logError(scope, new Error('outbox-storage-failed'), { uid }));
}

async function readEntry(storage: ReadingOutboxStorage, uid: string, key: string): Promise<OutboxEntry | null> {
  const stored = await storage.getItem(key);
  if (stored === null) return null;
  try {
    return entrySchema.parse(JSON.parse(stored));
  } catch {
    // Mantida no disco: a causa pode ser passageira (relógio do aparelho atrasado, por exemplo).
    logError('readings.outbox.parse', new Error('outbox-parse-failed'), { uid });
    return null;
  }
}

function mergeEntry(previous: OutboxEntry | null, write: OutboxWrite): OutboxEntry {
  if (write.kind === 'create') return { kind: 'create', amended: false, input: write.input };
  if (write.kind === 'delete') return { kind: 'delete' };
  if (previous?.kind === 'delete') return previous;
  // Duas correções sem rede: a segunda partiu da primeira, e as duas ainda precisam subir.
  const { changed: latest } = write;
  const isFirst = previous === null || (previous.kind === 'create' && !previous.amended);
  const earlier = isFirst ? [] : previous.changed;
  const changed = latest && earlier && READING_CHANGES.filter((change) => latest.includes(change) || earlier.includes(change));
  if (previous?.kind === 'create') {
    // A alteração nunca reclassifica a origem da medição (mesma regra de updateReading).
    return { kind: 'create', amended: true, input: { ...write.input, source: previous.input.source }, changed };
  }
  return { kind: 'update', input: write.input, changed };
}

function claim(key: string): number {
  revisions.set(key, ++lastRevision);
  return lastRevision;
}

/** A revisão sai antes: enquanto o disco apaga, uma mudança nova pode registrar a dela. */
function release(storage: ReadingOutboxStorage, key: string): Promise<void> {
  revisions.delete(key);
  return storage.removeItem(key);
}

function confirmRevision(storage: ReadingOutboxStorage, uid: string, key: string, revision: number): Promise<void> {
  return enqueueSafely('readings.outbox.confirm', uid, async () => {
    if (revisions.get(key) === revision) {
      await release(storage, key);
      return;
    }
    // Há alteração mais nova em trânsito. Se a criação já foi aceita, resta só a alteração.
    const current = await readEntry(storage, uid, key);
    if (current?.kind === 'create') {
      await storage.setItem(key, JSON.stringify({ kind: 'update', input: current.input, changed: current.changed }));
    }
  });
}

/** Chamar junto da escrita no Firestore, no mesmo passo síncrono, para manter a mesma ordem. */
export function recordInOutbox(uid: string, readingId: string, write: OutboxWrite): OutboxTicket {
  const storage = readingOutboxStorage;
  if (storage === null) {
    const done = Promise.resolve();
    return { isDurable: false, stored: done, confirm: () => done, discard: () => done };
  }

  const key = `${ownerPrefix(uid)}${readingId}`;
  const revision = claim(key);
  return {
    isDurable: true,
    stored: enqueueSafely('readings.outbox.store', uid, async () => {
      const entry = mergeEntry(await readEntry(storage, uid, key), write);
      await storage.setItem(key, JSON.stringify(entry));
    }),
    confirm: () => confirmRevision(storage, uid, key, revision),
    discard: () => enqueueSafely('readings.outbox.discard', uid, async () => {
      if (revisions.get(key) !== revision) return;
      // Recusar a alteração não descarta a criação que ainda aguarda o servidor.
      if (write.kind === 'update' && (await readEntry(storage, uid, key))?.kind === 'create') return;
      if (revisions.get(key) === revision) await release(storage, key);
    }),
  };
}

/** Escritas de uma execução anterior do app. Cada uma é entregue uma única vez por processo. */
export async function takeInterruptedWrites(
  uid: string,
  /** Chamado antes da entrega, com as medições corrigidas: uma correção só se aplica ao que o Firestore já conhece. */
  prepareUpdates: (readingIds: ReadonlySet<string>) => Promise<void> = async () => undefined,
): Promise<InterruptedWrite[]> {
  const storage = readingOutboxStorage;
  if (storage === null) return [];
  return enqueue(async () => {
    const prefix = ownerPrefix(uid);
    const interrupted: (InterruptedWrite & { key: string; revision: number })[] = [];
    for (const key of await storage.getAllKeys()) {
      if (!key.startsWith(prefix) || revisions.has(key)) continue;
      const entry = await readEntry(storage, uid, key);
      if (entry === null || revisions.has(key)) continue;
      const revision = claim(key);
      interrupted.push({
        key,
        revision,
        readingId: key.slice(prefix.length),
        entry,
        confirm: () => confirmRevision(storage, uid, key, revision),
      });
    }
    const updated = interrupted.filter(({ entry }) => entry.kind === 'update').map(({ readingId }) => readingId);
    if (updated.length > 0) await prepareUpdates(new Set(updated));
    // O Histórico já pode mostrar a medição, vinda do servidor, durante esta leitura. Corrigida ou excluída
    // nesse meio-tempo, repetir a escrita antiga agora a poria depois da mudança e a desfaria.
    return interrupted.filter(({ key, revision }) => revisions.get(key) === revision);
  });
}

/** `false` na Web, onde a fila persistida é a do próprio Firestore. */
export const isOutboxEnabled = readingOutboxStorage !== null;

/** Há medição guardada só neste aparelho? Falha de leitura responde `false` e é registrada. */
export async function hasUnsyncedReadings(uid: string): Promise<boolean> {
  const storage = readingOutboxStorage;
  if (storage === null) return false;
  try {
    return await enqueue(async () => (await storage.getAllKeys()).some((key) => key.startsWith(ownerPrefix(uid))));
  } catch {
    logError('readings.outbox.check', new Error('outbox-storage-failed'), { uid });
    return false;
  }
}

async function removeMatching(shouldRemove: (key: string) => boolean): Promise<void> {
  const storage = readingOutboxStorage;
  if (storage === null) return;
  await enqueue(async () => {
    for (const key of await storage.getAllKeys()) {
      if (!key.startsWith(KEY_PREFIX) || !shouldRemove(key)) continue;
      await release(storage, key);
    }
  });
}

/** Sair e excluir a conta apagam a cópia local. Rejeita em falha: quem chama decide o que dizer. */
export function clearReadingOutbox(uid: string): Promise<void> {
  return removeMatching((key) => key.startsWith(ownerPrefix(uid)));
}

/** Outra conta entrou neste aparelho: nada da anterior pode ficar guardado. */
export function clearReadingOutboxExcept(uid: string): Promise<void> {
  return removeMatching((key) => !key.startsWith(ownerPrefix(uid)));
}
