import {
  collection,
  deleteDoc,
  doc,
  getDocFromCache,
  getDocs,
  getDocsFromCache,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  waitForPendingWrites,
  where,
  type DocumentData,
  type FieldValue,
  type DocumentReference,
  type DocumentSnapshot,
  type FirestoreError,
  type Query,
  type QueryConstraint,
  type QuerySnapshot,
  type Unsubscribe,
} from 'firebase/firestore';

import type { SessionReading } from '@/domain/session-average';
import { readingDocPath, readingsCollectionPath } from '@/lib/firestore-paths';
import { logError } from '@/lib/logger';
import type { ReportSourceReading, ReportSourceSnapshot } from '@/lib/report/report-model';
import { firestore } from '@/services/firebase';
import { hasUnsentWritesOf } from '@/services/firebase/local-database';
import { fetchServerTime } from '@/services/firebase/server-time';
import type { Reading, ReadingInput } from '@/types/models';

import { openHistoryCopy } from './history-copy.repo';
import { subscribeInWindows, type HistoryWindow, type OlderReadings, type ReadingsSubscription } from './history-windows';
import {
  hasUnsyncedReadings, isOutboxEnabled, recordInOutbox, takeInterruptedWrites, type OutboxEntry, type OutboxTicket,
} from './reading-outbox';
import { parseReading, parseReadingInput, READING_CHANGES, sessionReadingSchema, type ReadingChange } from './reading.schema';

type ReadingWritePayload = ReadingInput & { createdAt: FieldValue };

/** O horário com que a medição foi salva, quando o do aparelho estava adiantado; senão, nada. */
type CorrectedTime = Date | void;

export type ReadingWrite = { readingId: string } & (
  | { status: 'pending'; sync: Promise<CorrectedTime> }
  | { status: 'synchronized'; correctedAt?: CorrectedTime }
);

export interface ReadingListItem extends Reading {
  id: string;
  hasPendingWrites: boolean;
}

/** Recorte por período para `getAllReadings` — usado pela exportação de CSV com range escolhido. */
export interface ReadingDateRange {
  start: Date;
  end: Date;
}

const PERMISSION_MESSAGE = 'Sem permissão para salvar. Faça login novamente.';
const NETWORK_MESSAGE = 'Sem conexão com a internet. Verifique sua rede e tente novamente.';
/** Sem rede a escrita entra na fila: ao gravar, `unavailable` é o banco deste aparelho que falhou. */
const STORAGE_MESSAGE = 'Este aparelho não conseguiu guardar a mudança. O armazenamento pode estar cheio: libere espaço e tente novamente.';
const GENERIC_MESSAGE = 'Não foi possível salvar sua medição. Tente novamente.';
const KEPT_MESSAGE = 'Uma medição guardada neste aparelho ainda não foi aceita pelo servidor. O app tentará de novo na próxima abertura.';
const DELETED_MESSAGE = 'Esta medição já foi excluída, e a alteração não foi salva. Se precisar, registre os valores de novo.';
const DELETE_PERMISSION_MESSAGE = 'Sem permissão para excluir. Faça login novamente.';
const DELETE_GENERIC_MESSAGE = 'Não foi possível excluir a medição. Tente novamente.';
const READ_PERMISSION_MESSAGE = 'Sem permissão para ler seu histórico. Faça login novamente.';
const READ_GENERIC_MESSAGE = 'Não foi possível carregar suas medições. Tente novamente.';

/** Recorte da leitura do relatório PDF: início inclusivo (null = sem limite) e fim EXCLUSIVO. */
export interface ReportReadingsRange {
  startInclusive: Date | null;
  endExclusive: Date;
}

export type ReadingsQueryFailure = 'permission' | 'network' | 'generic';

/**
 * Falha da leitura do relatório com o MOTIVO tipado: quem chama escolhe a própria mensagem
 * amigável pelo `reason`, sem nunca exibir `error.message` (CLAUDE.md §4.3).
 */
export class ReadingsQueryError extends Error {
  readonly reason: ReadingsQueryFailure;

  constructor(reason: ReadingsQueryFailure) {
    super(`readings-query-${reason}`);
    this.name = 'ReadingsQueryError';
    this.reason = reason;
  }
}

function getErrorCode(error: unknown): string | undefined {
  if (error !== null && typeof error === 'object' && 'code' in error) {
    const code = (error as { code: unknown }).code;
    return typeof code === 'string' ? code : undefined;
  }
  return undefined;
}

class ReadingWriteError extends Error {}

/** Excluída em outro aparelho ou aba: repetir a alteração nunca vai funcionar. */
class DeletedReadingError extends ReadingWriteError {
  constructor() {
    super(DELETED_MESSAGE);
  }
}

function readingWriteError(error: unknown): ReadingWriteError {
  if (error instanceof ReadingWriteError) return error;
  const code = getErrorCode(error);
  if (code === 'permission-denied') return new ReadingWriteError(PERMISSION_MESSAGE);
  if (code === 'unavailable') return new ReadingWriteError(STORAGE_MESSAGE);
  return new ReadingWriteError(GENERIC_MESSAGE);
}

function waitForLocalWrite(
  reference: DocumentReference,
  write: Promise<CorrectedTime>,
  ticket: OutboxTicket,
): Promise<ReadingWrite> {
  const readingId = reference.id;
  let reportedPending = false;
  const sync = write.then(async (correctedAt) => {
    await ticket.confirm();
    return correctedAt;
  }, async (error) => {
    // Recusa antes de a tela dizer "pendente": o usuário vê a falha e a cópia sai. Depois disso o
    // formulário já foi limpo, então no Android a cópia é o único registro que restou: ela fica.
    if (!reportedPending || error instanceof DeletedReadingError) await ticket.discard();
    if (error instanceof DeletedReadingError) throw error;
    throw reportedPending && ticket.isDurable ? new ReadingWriteError(KEPT_MESSAGE) : readingWriteError(error);
  });
  const acknowledged = sync.then((correctedAt): ReadingWrite => ({ readingId, status: 'synchronized', correctedAt }));

  // O SDK executa a leitura de cache na mesma fila, após aplicar a mutação local.
  // O ACK continua observável para distinguir sincronização de rejeição pelo servidor.
  const local = (async (): Promise<ReadingWrite> => {
    try {
      const snapshot = await getDocFromCache(reference);
      if (snapshot.metadata.hasPendingWrites) {
        // "Pendente" só é informado com a cópia já no disco (Android).
        await ticket.stored;
        reportedPending = true;
        return { readingId, status: 'pending', sync };
      }
    } catch {
      // Sem confirmação pelo cache, só o ACK pode indicar sucesso.
    }
    return acknowledged;
  })();
  return Promise.race([acknowledged, local]);
}

function writeNewReading(reference: DocumentReference, input: ReadingInput): Promise<void> {
  const payload: ReadingWritePayload = { ...input, createdAt: serverTimestamp() };
  return setDoc(reference, payload);
}

function writeReadingChanges(reference: DocumentReference, input: ReadingInput, changed: readonly ReadingChange[]): Promise<void> {
  // Os hooks legados validam source manual; atualizar nunca reclassifica a
  // origem já armazenada, inclusive na edição e média de sessionReadings.
  const { source: _source, note, measuredAt, ...values } = input;
  return updateDoc(reference, {
    ...(changed.includes('values') ? values : undefined),
    ...(changed.includes('note') ? { note } : undefined),
    ...(changed.includes('measuredAt') ? { measuredAt } : undefined),
  });
}

/** Medições que esta execução do app mandou excluir: a resposta das escritas anteriores não interessa mais. */
const deletedPaths = new Set<string>();

/** Resposta do servidor. Sem rede, espera a conexão voltar, como a própria escrita esperaria. */
function existsOnServer(reference: DocumentReference): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const unsubscribe = onSnapshot(reference, { includeMetadataChanges: true }, (snapshot) => {
      // Com uma alteração ainda na fila, `exists()` fala do que está neste aparelho, e não do servidor.
      if (snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) return;
      unsubscribe();
      resolve(snapshot.exists());
    }, reject);
  });
}

/** As rules aceitam até 5 minutos no futuro. A folga menor cobre o tempo entre a recusa e a hora do servidor. */
const REFUSED_FUTURE_MS = 4 * 60_000;

/**
 * Com o relógio do aparelho adiantado, as rules recusam a medição por estar no futuro, e a tela já a deu
 * por registrada. Devolve o horário certo, ou `null` se a recusa teve outro motivo.
 */
async function correctFutureTime(error: unknown, measuredAt: Date): Promise<Date | null> {
  if (getErrorCode(error) !== 'permission-denied') return null;
  const serverTime = await fetchServerTime();
  if (serverTime === null || measuredAt.getTime() - serverTime < REFUSED_FUTURE_MS) return null;
  const clockAhead = Math.max(0, Date.now() - serverTime);
  return new Date(Math.min(measuredAt.getTime() - clockAhead, serverTime));
}

/** Criações ainda sem desfecho: uma alteração recusada junto só pode ser repetida depois delas. */
const creations = new Map<string, Promise<CorrectedTime>>();

/**
 * A conexão pode cair (ou o app fechar) depois de o servidor gravar e antes de ele responder. A escrita
 * é então repetida, e as rules recusam a segunda criação, porque `createdAt` não muda. A medição está
 * salva: dizer que falhou faria o usuário registrá-la de novo.
 */
function settleCreation(reference: DocumentReference, input: ReadingInput): Promise<CorrectedTime> {
  const write = writeNewReading(reference, input);
  const settled = (async (): Promise<CorrectedTime> => {
    try {
      await write;
    } catch (error) {
      const isSaved = await existsOnServer(reference).catch(() => false);
      const measuredAt = isSaved ? null : await correctFutureTime(error, input.measuredAt);
      // Conferido por último: a exclusão pode ter sido pedida durante as consultas.
      if (isSaved || deletedPaths.has(reference.path)) return;
      if (measuredAt === null) throw error;
      await writeNewReading(reference, { ...input, measuredAt });
      return measuredAt;
    }
  })();
  const forget = () => { creations.delete(reference.path); };
  creations.set(reference.path, settled);
  settled.then(forget, forget);
  return settled;
}

/** A repetição de uma alteração chega tarde se a exclusão seguinte também já foi gravada. */
async function settleChanges(
  reference: DocumentReference,
  input: ReadingInput,
  changed: readonly ReadingChange[] = READING_CHANGES,
): Promise<CorrectedTime> {
  const write = writeReadingChanges(reference, input, changed);
  try {
    await write;
  } catch (error) {
    await creations.get(reference.path)?.catch(() => undefined);
    const isGone = await existsOnServer(reference).then((exists) => !exists, () => false);
    const measuredAt = isGone ? null : await correctFutureTime(error, input.measuredAt);
    if (deletedPaths.has(reference.path)) return;
    if (isGone) throw new DeletedReadingError();
    if (measuredAt === null) throw error;
    await writeReadingChanges(reference, { ...input, measuredAt }, changed);
    return measuredAt;
  }
}

function newReadingReference(uid: string): DocumentReference {
  return doc(collection(firestore, readingsCollectionPath(uid)));
}

/** Para quem precisa saber o id antes de `addReading` gravar. */
export function createReadingId(uid: string): string {
  return newReadingReference(uid).id;
}

/**
 * Avisa se esta medição já foi gravada, neste aparelho ou no servidor. É uma escuta, e não uma consulta: logo
 * depois de abrir, o Firestore ainda não conhece a conta e responde que não há nada.
 */
export function watchForReading(uid: string, readingId: string, onFound: () => void): Unsubscribe {
  return watchUntil(uid, readingId, (snapshot) => {
    if (!snapshot.exists()) return false;
    onFound();
    return true;
  });
}

/** O mesmo para a segunda medição: avisa se esta já guarda a média das duas. */
export function watchForAverage(uid: string, readingId: string, onFound: (average: SessionReading) => void): Unsubscribe {
  return watchUntil(uid, readingId, (snapshot) => {
    if (!snapshot.exists() || !Array.isArray(snapshot.get('sessionReadings'))) return false;
    const average = sessionReadingSchema.safeParse({
      systolic: snapshot.get('systolic'), diastolic: snapshot.get('diastolic'), pulse: snapshot.get('pulse'),
    });
    if (average.success) onFound(average.data);
    return average.success;
  });
}

function watchUntil(uid: string, readingId: string, isFound: (snapshot: DocumentSnapshot) => boolean): Unsubscribe {
  const unsubscribe = onSnapshot(
    doc(firestore, readingDocPath(uid, readingId)),
    { includeMetadataChanges: true },
    (snapshot) => {
      if (isFound(snapshot) || !snapshot.metadata.fromCache) unsubscribe();
    },
    () => logError('readings.watch', new Error('reading-watch-failed'), { uid }),
  );
  return unsubscribe;
}

export async function addReading(uid: string, input: ReadingInput, readingId?: string): Promise<ReadingWrite> {
  try {
    // Validação também na fronteira do repositório. Campos extras são rejeitados,
    // inclusive mídia/transcrição/confiança; createdAt continua exclusivo do servidor.
    const validated = parseReadingInput(input);
    const reference = readingId === undefined ? newReadingReference(uid) : doc(firestore, readingDocPath(uid, readingId));
    const write = settleCreation(reference, validated);
    const ticket = recordInOutbox(uid, reference.id, { kind: 'create', input: validated });
    return await waitForLocalWrite(reference, write, ticket);
  } catch (error) {
    throw readingWriteError(error);
  }
}

async function repeatWrite(reference: DocumentReference, entry: OutboxEntry): Promise<CorrectedTime> {
  if (entry.kind === 'delete') return deleteDoc(reference);
  if (entry.kind === 'create') {
    // Se a criação já estava no servidor, a repetição é recusada e resta a alteração. As duas entram
    // na fila juntas: aplicada só depois da recusa, a alteração desfaria outra feita nesse intervalo.
    const creation = settleCreation(reference, entry.input);
    const changes = entry.amended ? settleChanges(reference, entry.input, entry.changed) : undefined;
    const [createdAs, changedTo] = await Promise.all([creation, changes]);
    return changedTo ?? createdAs;
  }
  try {
    return await settleChanges(reference, entry.input, entry.changed);
  } catch (error) {
    // Uma medição que não existe mais no servidor não tem o que alterar.
    if (!(error instanceof DeletedReadingError)) throw error;
  }
}

/**
 * Refaz, com o mesmo id, as escritas que uma execução anterior do app não viu confirmadas. Volta
 * assim que elas entram na fila do Firestore: a partir daí o Histórico já as mostra como pendentes,
 * com ou sem rede. Uma recusa não apaga a cópia — ela é tentada de novo na próxima abertura.
 */
export async function resumeInterruptedWrites(
  uid: string,
  isCurrentSession: () => boolean,
  onWrite: (write: ReadingWrite) => void,
): Promise<void> {
  try {
    const interrupted = await takeInterruptedWrites(uid, async (ids) => openHistoryCopy(uid)?.load(ids).done);
    for (const { readingId, entry, confirm } of interrupted) {
      // Outra sessão não pode enviar (nem ter recusada) a escrita desta conta.
      if (!isCurrentSession()) return;
      const sync = repeatWrite(doc(firestore, readingDocPath(uid, readingId)), entry).then(async (correctedAt) => {
        await confirm();
        return correctedAt;
      }, () => {
        logError('readings.resume', new Error('reading-resume-failed'), { uid });
        throw new ReadingWriteError(KEPT_MESSAGE);
      });
      if (entry.kind === 'delete') {
        // Não há medição a anunciar como sincronizada; a falha já foi registrada acima.
        void sync.catch(() => undefined);
      } else {
        onWrite({ readingId, status: 'pending', sync });
      }
    }
  } catch {
    logError('readings.resume', new Error('outbox-read-failed'), { uid });
  }
}

/** Para a exclusão, que só avisa depois da resposta do servidor. */
async function settleWithServer(write: Promise<void>, ticket: OutboxTicket): Promise<void> {
  try {
    await write;
  } catch (error) {
    await ticket.discard();
    throw error;
  }
  await ticket.confirm();
}

export async function updateReading(
  uid: string,
  readingId: string,
  input: ReadingInput,
  onQueued: (write: ReadingWrite) => void,
  changed: readonly ReadingChange[] = READING_CHANGES,
): Promise<void> {
  try {
    const validated = parseReadingInput(input);
    const reference = doc(firestore, readingDocPath(uid, readingId));
    const write = settleChanges(reference, validated, changed);
    const ticket = recordInOutbox(uid, readingId, { kind: 'update', input: validated, changed });
    onQueued(await waitForLocalWrite(reference, write, ticket));
  } catch (error) {
    // Erros de validação/SDK são potencialmente clínicos: não encaminhar o objeto bruto.
    logError('readings.update', new Error('reading-update-failed'), { uid });

    throw readingWriteError(error);
  }
}

function periodConstraints({ from, before }: HistoryWindow): QueryConstraint[] {
  return [
    ...(from === null ? [] : [where('measuredAt', '>=', from)]),
    ...(before === null ? [] : [where('measuredAt', '<', before)]),
  ];
}

function listenToReadings(
  uid: string,
  period: HistoryWindow,
  onList: (readings: ReadingListItem[], isServerConfirmed: boolean) => void,
  onError: (error: FirestoreError) => void,
): Unsubscribe {
  // Cada aviso do SDK traz a lista inteira: com anos de medições, validar tudo de novo a cada registro trava a tela.
  const known = new Map<string, ReadingListItem>();
  const copy = openHistoryCopy(uid);
  const keepCopy = copy?.follow(period);
  const copyLoad = copy?.load(period);
  /** Aviso retido: com a cópia do aparelho pela metade, a lista e as médias estariam erradas. */
  let held: QuerySnapshot<DocumentData> | null = null;
  let isClosed = false;

  const publish = (snapshot: QuerySnapshot<DocumentData>) => {
    const readings: ReadingListItem[] = [];
    for (const document of snapshot.docs) {
      const unchanged = known.get(document.id);
      if (unchanged !== undefined) {
        readings.push(unchanged);
        continue;
      }
      try {
        // Sem a estimativa, serverTimestamp() vira null até o ACK e o schema omite a linha.
        const reading = parseReading(document.data({ serverTimestamps: 'estimate' }));
        const item = { ...reading, id: document.id, hasPendingWrites: document.metadata.hasPendingWrites };
        known.set(document.id, item);
        readings.push(item);
      } catch {
        // Fora de `known`: a causa pode ser passageira (relógio do aparelho atrasado, por exemplo).
        logError('readings.parse', new Error('reading-parse-failed'), { uid, docId: document.id });
      }
    }
    onList(readings, !snapshot.metadata.fromCache);
  };

  // A escuta não espera a cópia: com rede, quem responde primeiro é o servidor.
  const unsubscribe = onSnapshot(
    query(collection(firestore, readingsCollectionPath(uid)), ...periodConstraints(period), orderBy('measuredAt', 'desc')),
    { includeMetadataChanges: true },
    snapshot => {
      for (const { doc: changed } of snapshot.docChanges({ includeMetadataChanges: true })) known.delete(changed.id);
      keepCopy?.(snapshot);
      if (!snapshot.metadata.fromCache) copyLoad?.stop();
      held = copyLoad?.isLoading ? snapshot : null;
      if (held === null) publish(snapshot);
    },
    onError,
  );
  void copyLoad?.done.then(() => {
    if (!isClosed && held !== null) publish(held);
    held = null;
  });
  return () => {
    isClosed = true;
    copyLoad?.stop();
    unsubscribe();
  };
}

function newestBefore(uid: string, before: Date): Query<DocumentData> {
  return query(collection(firestore, readingsCollectionPath(uid)), where('measuredAt', '<', before), orderBy('measuredAt', 'desc'), limit(1));
}

function newestMeasuredAt(snapshot: QuerySnapshot<DocumentData>): Date | null {
  const measuredAt: unknown = snapshot.docs[0]?.get('measuredAt');
  return measuredAt instanceof Timestamp ? measuredAt.toDate() : null;
}

/** As medições recentes e, a cada `loadOlder`, um trecho mais antigo. */
export function subscribeReadings(
  uid: string,
  /** `isServerConfirmed`: a lista veio do servidor, e não só do que este aparelho tinha guardado. */
  onReadings: (readings: ReadingListItem[], isServerConfirmed: boolean, older: OlderReadings) => void,
  onError: (error: FirestoreError) => void,
): ReadingsSubscription {
  return subscribeInWindows<FirestoreError>({
    now: new Date(),
    listen: (window, onList, onWindowError) => listenToReadings(uid, window, onList, onWindowError),
    watchNewest: (before, onFound, onWatchError) => onSnapshot(newestBefore(uid, before), { includeMetadataChanges: true }, (snapshot) => {
      if (!snapshot.metadata.fromCache) onFound(newestMeasuredAt(snapshot));
    }, onWatchError),
    newestOnDevice: async (before) => {
      const [copied, cached] = await Promise.all([
        openHistoryCopy(uid)?.newestBefore(before) ?? null,
        getDocsFromCache(newestBefore(uid, before)).then(newestMeasuredAt),
      ]);
      if (copied === null || cached === null) return copied ?? cached;
      return copied > cached ? copied : cached;
    },
    onReadings,
    onError,
  });
}

export async function deleteReading(uid: string, readingId: string): Promise<void> {
  try {
    const reference = doc(firestore, readingDocPath(uid, readingId));
    deletedPaths.add(reference.path);
    await settleWithServer(deleteDoc(reference), recordInOutbox(uid, readingId, { kind: 'delete' }));
  } catch (error) {
    deletedPaths.delete(readingDocPath(uid, readingId));
    logError('readings.delete', new Error('reading-delete-failed'), { uid });

    const code = getErrorCode(error);

    if (code === 'permission-denied') {
      throw new Error(DELETE_PERMISSION_MESSAGE);
    }

    if (code === 'unavailable') {
      throw new Error(STORAGE_MESSAGE);
    }

    throw new Error(DELETE_GENERIC_MESSAGE);
  }
}

/** O mesmo prazo do SDK para se dar por sem rede. Ele só o aplica ao conectar, não a uma conexão que se cala. */
export const SERVER_READ_WAIT_MS = 10_000;
/** Teto da leitura inteira do servidor, por trechos que cheguem devagar. Cabe no prazo do PDF. */
export const SLOW_READ_WAIT_MS = 25_000;
/**
 * Medições por trecho, em média. O Firestore para o app enquanto processa cada resposta: anos delas numa só o
 * travam por segundos. Trechos por período, e não por `limit`: com `limit`, cada pedido reexamina tudo o que
 * falta e já estiver na memória, e o segundo arquivo da mesma sessão demorava mais que o primeiro.
 */
const PART_READINGS = 200;
const FIRST_PART_DAYS = 30;
const DAY_MS = 86_400_000;

/** `null`: não há resposta, e quem pediu desiste. */
type ReadPart = (part: Query<DocumentData>) => Promise<QuerySnapshot<DocumentData> | null>;

/** Lê o período do mais novo para o mais antigo, um trecho por vez; `null` se `readPart` desistir. */
async function readInParts(uid: string, period: HistoryWindow, readPart: ReadPart): Promise<Omit<ReportSourceSnapshot, 'fromCache'> | null> {
  // Por id: corrigida em outro aparelho entre dois trechos, a medição poderia vir nos dois.
  const readings = new Map<string, ReportSourceReading>();
  const omittedIds = new Set<string>();
  let before = period.before;
  let days = FIRST_PART_DAYS;
  /** De onde contar os dias do próximo trecho. */
  let newest = Math.min(period.before?.getTime() ?? Infinity, Date.now());

  for (;;) {
    const start = newest - days * DAY_MS;
    const isLast = period.from !== null && start <= period.from.getTime();
    const from: Date = isLast && period.from !== null ? period.from : new Date(start);
    const part = await readPart(query(collection(firestore, readingsCollectionPath(uid)), ...periodConstraints({ from, before }), orderBy('measuredAt', 'desc')));
    if (part === null) return null;

    for (const docSnapshot of part.docs) {
      readings.delete(docSnapshot.id);
      try {
        readings.set(docSnapshot.id, {
          // Sem a estimativa, a medição que ainda não subiu tem createdAt null e ficaria de fora.
          ...parseReading(docSnapshot.data({ serverTimestamps: 'estimate' })),
          id: docSnapshot.id,
          hasPendingWrites: docSnapshot.metadata.hasPendingWrites,
        });
      } catch {
        // Um documento fora do formato não derruba a leitura inteira, mas é contado: quem exporta avisa.
        omittedIds.add(docSnapshot.id);
        logError('readings.parse', new Error('reading-parse-failed'), { uid, docId: docSnapshot.id });
      }
    }

    before = from;
    newest = from.getTime();
    let isFinished = isLast;
    if (!isLast && part.docs.length === 0) {
      // Um trecho vazio pode ser o começo do histórico ou uma pausa nas medições: pula direto para a próxima.
      const next = await readPart(newestBefore(uid, from));
      if (next === null) return null;
      const found = newestMeasuredAt(next);
      isFinished = found === null || (period.from !== null && found < period.from);
      if (found !== null) newest = found.getTime();
    } else if (part.docs.length > 0) {
      days = Math.max(1, days * Math.min(2, PART_READINGS / part.docs.length));
    }
    if (isFinished) return { readings: [...readings.values()], omittedCount: omittedIds.size };
    // Entre um trecho e outro, o app atende os toques.
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
}

/** Pergunta ao servidor e, se ele se cala, lê o que há no aparelho (`fromCache`). Nunca mistura os dois. */
async function readServerOrDevice(uid: string, period: HistoryWindow, order: 'asc' | 'desc'): Promise<ReportSourceSnapshot> {
  const deadline = Date.now() + SLOW_READ_WAIT_MS;
  const askServer: ReadPart = async (part) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const snapshot = await Promise.race([
        getDocs(part),
        new Promise<null>((resolve) => {
          timer = setTimeout(() => resolve(null), Math.min(SERVER_READ_WAIT_MS, Math.max(0, deadline - Date.now())));
        }),
      ]);
      return snapshot?.metadata.fromCache ? null : snapshot;
    } finally {
      clearTimeout(timer);
    }
  };

  const fromServer = await readInParts(uid, period, askServer);
  // O Firestore só conhece os trechos do Histórico já abertos; o resto está na cópia.
  if (fromServer === null) await openHistoryCopy(uid)?.load(period).done;
  const { readings, omittedCount } = fromServer ?? (await readInParts(uid, period, getDocsFromCache)) ?? { readings: [], omittedCount: 0 };
  return { readings: order === 'asc' ? [...readings].reverse() : readings, omittedCount, fromCache: fromServer === null };
}

/**
 * Leitura única (não é um listener) — usada pelo export, que só precisa de uma fotografia do
 * histórico. `range`, quando informado, filtra por `measuredAt` — o MESMO campo do `orderBy`, o
 * que não exige índice composto novo em firestore.indexes.json (o índice de campo único em
 * `measuredAt` já existe e cobre filtro + ordenação nele).
 */
export async function getAllReadings(uid: string, range?: ReadingDateRange): Promise<ReportSourceSnapshot> {
  try {
    const period = range === undefined
      ? { from: null, before: null }
      : { from: range.start, before: new Date(range.end.getTime() + 1) };
    return await readServerOrDevice(uid, period, 'desc');
  } catch (error) {
    const code = getErrorCode(error);

    if (code === 'permission-denied') {
      throw new Error(READ_PERMISSION_MESSAGE);
    }

    if (code === 'unavailable') {
      throw new Error(NETWORK_MESSAGE);
    }

    throw new Error(READ_GENERIC_MESSAGE);
  }
}

/**
 * Leitura única para o relatório PDF (spec-relatorio-pdf §4), do registro mais antigo ao mais novo.
 *
 * Filtra e ordena por `measuredAt` (nunca `createdAt`), o mesmo campo do índice de campo único já
 * existente — nenhum índice novo. Fim exclusivo (`<`), como o período civil do relatório.
 */
export async function getReadingsForReport(uid: string, range: ReportReadingsRange): Promise<ReportSourceSnapshot> {
  try {
    return await readServerOrDevice(uid, { from: range.startInclusive, before: range.endExclusive }, 'asc');
  } catch (error) {
    // Erro do SDK pode carregar conteúdo da consulta: só o código decide o motivo, nada é repassado.
    logError('readings.report-query', new Error('report-query-failed'), { uid });

    const code = getErrorCode(error);

    if (code === 'permission-denied') {
      throw new ReadingsQueryError('permission');
    }

    if (code === 'unavailable') {
      throw new ReadingsQueryError('network');
    }

    throw new ReadingsQueryError('generic');
  }
}

/** Quanto esperar a confirmação do que está a caminho antes de tratar como não enviado. */
const PENDING_WRITES_WAIT_MS = 1500;

/**
 * O que acontece, ao sair, com o que o servidor ainda não confirmou: no Android a cópia local é
 * apagada; na Web a fila fica no navegador e só sobe quando a mesma conta entra de novo nele.
 */
export type UnsentOnSignOut = 'none' | 'lost' | 'kept';

export async function checkUnsentOnSignOut(uid: string): Promise<UnsentOnSignOut> {
  if (isOutboxEnabled) {
    return (await hasUnsyncedReadings(uid)) ? 'lost' : 'none';
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    // Resolve na hora quando não há nada na fila, mesmo sem rede.
    const isSent = await Promise.race([
      waitForPendingWrites(firestore).then(() => true),
      new Promise<boolean>((resolve) => {
        timer = setTimeout(() => resolve(false), PENDING_WRITES_WAIT_MS);
      }),
    ]);
    // A espera pode ser pelo que outra conta deixou neste navegador.
    return isSent || !(await hasUnsentWritesOf(uid)) ? 'none' : 'kept';
  } catch {
    // Não saber não pode impedir a saída, e na Web nada se perde com ela.
    logError('readings.pending-check', new Error('pending-check-failed'), { uid });
    return 'none';
  } finally {
    clearTimeout(timer);
  }
}
