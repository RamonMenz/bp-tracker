import {
  collection,
  deleteDoc,
  doc,
  getDocFromCache,
  getDocs,
  getDocsFromCache,
  getDocsFromServer,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  waitForPendingWrites,
  where,
  type DocumentData,
  type FieldValue,
  type DocumentReference,
  type FirestoreError,
  type Query,
  type QueryConstraint,
  type QuerySnapshot,
  type Unsubscribe,
} from 'firebase/firestore';

import { readingDocPath, readingsCollectionPath } from '@/lib/firestore-paths';
import { logError } from '@/lib/logger';
import type { ReportSourceReading, ReportSourceSnapshot } from '@/lib/report/report-model';
import { firestore } from '@/services/firebase';
import type { Reading, ReadingInput } from '@/types/models';

import { subscribeInWindows, type ReadingsSubscription } from './history-windows';
import {
  hasUnsyncedReadings, isOutboxEnabled, recordInOutbox, takeInterruptedWrites, type OutboxEntry, type OutboxTicket,
} from './reading-outbox';
import { parseReading, parseReadingInput } from './reading.schema';
import { RECENT_DAYS } from './recent-days';

type ReadingWritePayload = ReadingInput & { createdAt: FieldValue };

export type ReadingWrite = { readingId: string } & (
  | { status: 'pending'; sync: Promise<void> }
  | { status: 'synchronized' }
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
const GENERIC_MESSAGE = 'Não foi possível salvar sua medição. Tente novamente.';
const KEPT_MESSAGE = 'Uma medição guardada neste aparelho ainda não foi aceita pelo servidor. O app tentará de novo na próxima abertura.';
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

function readingWriteError(error: unknown): ReadingWriteError {
  if (error instanceof ReadingWriteError) return error;
  const code = getErrorCode(error);
  if (code === 'permission-denied') return new ReadingWriteError(PERMISSION_MESSAGE);
  if (code === 'unavailable') return new ReadingWriteError(NETWORK_MESSAGE);
  return new ReadingWriteError(GENERIC_MESSAGE);
}

function waitForLocalWrite(
  reference: DocumentReference,
  write: Promise<void>,
  ticket: OutboxTicket,
): Promise<ReadingWrite> {
  const readingId = reference.id;
  let reportedPending = false;
  const sync = write.then(ticket.confirm, async (error) => {
    // Recusa antes de a tela dizer "pendente": o usuário vê a falha e a cópia sai. Depois disso o
    // formulário já foi limpo, então no Android a cópia é o único registro que restou: ela fica.
    if (!reportedPending) await ticket.discard();
    throw reportedPending && ticket.isDurable ? new ReadingWriteError(KEPT_MESSAGE) : readingWriteError(error);
  });
  const acknowledged = sync.then((): ReadingWrite => ({ readingId, status: 'synchronized' }));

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

function writeReadingChanges(reference: DocumentReference, input: ReadingInput): Promise<void> {
  // Os hooks legados validam source manual; atualizar nunca reclassifica a
  // origem já armazenada, inclusive na edição e média de sessionReadings.
  const { source: _source, ...changes } = input;
  return updateDoc(reference, changes);
}

/** Medições que esta execução do app mandou excluir: a resposta das escritas anteriores não interessa mais. */
const deletedPaths = new Set<string>();

/** Resposta do servidor. Sem rede, espera a conexão voltar, como a própria escrita esperaria. */
function existsOnServer(reference: DocumentReference): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const unsubscribe = onSnapshot(reference, { includeMetadataChanges: true }, (snapshot) => {
      if (snapshot.metadata.fromCache) return;
      unsubscribe();
      resolve(snapshot.exists());
    }, reject);
  });
}

/**
 * A conexão pode cair (ou o app fechar) depois de o servidor gravar e antes de ele responder. A escrita
 * é então repetida, e as rules recusam a segunda criação, porque `createdAt` não muda. A medição está
 * salva: dizer que falhou faria o usuário registrá-la de novo.
 */
async function settleCreation(reference: DocumentReference, write: Promise<void>): Promise<void> {
  try {
    await write;
  } catch (error) {
    const isSaved = await existsOnServer(reference).catch(() => false);
    // Conferido por último: a exclusão pode ter sido pedida durante a consulta.
    if (isSaved || deletedPaths.has(reference.path)) return;
    throw error;
  }
}

/** A repetição de uma alteração chega tarde se a exclusão seguinte também já foi gravada. */
async function settleChanges(reference: DocumentReference, write: Promise<void>): Promise<void> {
  try {
    await write;
  } catch (error) {
    if (!deletedPaths.has(reference.path)) throw error;
  }
}

export async function addReading(uid: string, input: ReadingInput): Promise<ReadingWrite> {
  try {
    // Validação também na fronteira do repositório. Campos extras são rejeitados,
    // inclusive mídia/transcrição/confiança; createdAt continua exclusivo do servidor.
    const validated = parseReadingInput(input);
    const reference = doc(collection(firestore, readingsCollectionPath(uid)));
    const write = settleCreation(reference, writeNewReading(reference, validated));
    const ticket = recordInOutbox(uid, reference.id, { kind: 'create', input: validated });
    return await waitForLocalWrite(reference, write, ticket);
  } catch (error) {
    throw readingWriteError(error);
  }
}

async function repeatWrite(reference: DocumentReference, entry: OutboxEntry): Promise<void> {
  if (entry.kind === 'delete') return deleteDoc(reference);
  if (entry.kind === 'create') {
    // Se a criação já estava no servidor, a repetição é recusada e resta a alteração. As duas entram
    // na fila juntas: aplicada só depois da recusa, a alteração desfaria outra feita nesse intervalo.
    const creation = settleCreation(reference, writeNewReading(reference, entry.input));
    const changes = entry.amended ? settleChanges(reference, writeReadingChanges(reference, entry.input)) : undefined;
    await Promise.all([creation, changes]);
    return;
  }
  try {
    await settleChanges(reference, writeReadingChanges(reference, entry.input));
  } catch (error) {
    // Uma medição que não existe mais no servidor não tem o que alterar.
    if (await existsOnServer(reference)) throw error;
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
    for (const { readingId, entry, confirm } of await takeInterruptedWrites(uid)) {
      // Outra sessão não pode enviar (nem ter recusada) a escrita desta conta.
      if (!isCurrentSession()) return;
      const sync = repeatWrite(doc(firestore, readingDocPath(uid, readingId)), entry).then(confirm, () => {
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
): Promise<void> {
  try {
    const validated = parseReadingInput(input);
    const reference = doc(firestore, readingDocPath(uid, readingId));
    const write = settleChanges(reference, writeReadingChanges(reference, validated));
    const ticket = recordInOutbox(uid, readingId, { kind: 'update', input: validated });
    onQueued(await waitForLocalWrite(reference, write, ticket));
  } catch (error) {
    // Erros de validação/SDK são potencialmente clínicos: não encaminhar o objeto bruto.
    logError('readings.update', new Error('reading-update-failed'), { uid });

    throw readingWriteError(error);
  }
}

function listenToReadings(
  uid: string,
  period: QueryConstraint[],
  onList: (readings: ReadingListItem[], isServerConfirmed: boolean) => void,
  onError: (error: FirestoreError) => void,
): Unsubscribe {
  // Cada aviso do SDK traz a lista inteira: com anos de medições, validar tudo de novo a cada registro trava a tela.
  const known = new Map<string, ReadingListItem>();
  return onSnapshot(
    query(collection(firestore, readingsCollectionPath(uid)), ...period, orderBy('measuredAt', 'desc')),
    { includeMetadataChanges: true },
    snapshot => {
      for (const { doc: changed } of snapshot.docChanges({ includeMetadataChanges: true })) known.delete(changed.id);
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
    },
    onError,
  );
}

/** Data da medição mais antiga da conta. */
async function findOldestMeasuredAt(uid: string): Promise<Date | null> {
  const { docs } = await getDocs(query(collection(firestore, readingsCollectionPath(uid)), orderBy('measuredAt', 'asc'), limit(1)));
  return docs.length === 0 ? null : parseReading(docs[0].data({ serverTimestamps: 'estimate' })).measuredAt;
}

export function subscribeReadings(
  uid: string,
  /**
   * `isServerConfirmed`: a lista veio do servidor, e não só do que este aparelho tinha guardado.
   * `isComplete`: falso enquanto faltarem medições mais antigas (só no Android).
   */
  onReadings: (readings: ReadingListItem[], isServerConfirmed: boolean, isComplete: boolean) => void,
  onError: (error: FirestoreError) => void,
  /** Falso traz só o histórico recente, até `loadAll` (só no Android). */
  isAllWanted = true,
): ReadingsSubscription {
  if (RECENT_DAYS === null) {
    const close = listenToReadings(uid, [], (readings, isServerConfirmed) => onReadings(readings, isServerConfirmed, true), onError);
    return { close, loadAll: () => undefined };
  }
  return subscribeInWindows<FirestoreError>({
    isAllWanted,
    recentDays: RECENT_DAYS,
    now: new Date(),
    listen: ({ from, before }, onList, onWindowError) => listenToReadings(uid, [
      ...(from === null ? [] : [where('measuredAt', '>=', from)]),
      ...(before === null ? [] : [where('measuredAt', '<', before)]),
    ], onList, onWindowError),
    findOldest: () => findOldestMeasuredAt(uid),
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
      throw new Error(NETWORK_MESSAGE);
    }

    throw new Error(DELETE_GENERIC_MESSAGE);
  }
}

/** Um documento fora do formato não derruba a leitura inteira, mas é contado: quem exporta avisa. */
function toSourceSnapshot(uid: string, snapshot: QuerySnapshot): ReportSourceSnapshot {
  const readings: ReportSourceReading[] = [];
  let omittedCount = 0;

  for (const docSnapshot of snapshot.docs) {
    try {
      readings.push({
        // Sem a estimativa, a medição que ainda não subiu tem createdAt null e ficaria de fora.
        ...parseReading(docSnapshot.data({ serverTimestamps: 'estimate' })),
        id: docSnapshot.id,
        hasPendingWrites: docSnapshot.metadata.hasPendingWrites,
      });
    } catch {
      omittedCount += 1;
      logError('readings.parse', new Error('reading-parse-failed'), { uid, docId: docSnapshot.id });
    }
  }

  return { readings, fromCache: snapshot.metadata.fromCache, omittedCount };
}

/** O mesmo prazo do SDK para se dar por sem rede. Ele só o aplica ao conectar, não a uma conexão que se cala. */
export const SERVER_READ_WAIT_MS = 10_000;
/** Com o servidor respondendo: anos de medições numa rede lenta passam do prazo acima. Cabe no prazo do PDF. */
export const SLOW_READ_WAIT_MS = 25_000;

/** Pergunta ao servidor e, se ele não responde, lê a cópia do aparelho (`metadata.fromCache`). */
async function readServerOrCache(source: Query<DocumentData>): Promise<QuerySnapshot<DocumentData>> {
  // Um pedido mínimo, antes do grande: a resposta dele distingue o servidor mudo de uma lista ainda baixando.
  let isServerAnswering = false;
  getDocsFromServer(query(source, limit(1))).then(() => { isServerAnswering = true; }, () => undefined);

  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      getDocs(source),
      new Promise<QuerySnapshot<DocumentData>>((resolve, reject) => {
        const readCopy = () => getDocsFromCache(source).then(resolve, reject);
        timer = setTimeout(() => {
          if (isServerAnswering) timer = setTimeout(readCopy, SLOW_READ_WAIT_MS - SERVER_READ_WAIT_MS);
          else void readCopy();
        }, SERVER_READ_WAIT_MS);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Leitura única (não é um listener) — usada pelo export, que só precisa de uma fotografia do
 * histórico. `range`, quando informado, filtra por `measuredAt` — o MESMO campo do `orderBy`, o
 * que não exige índice composto novo em firestore.indexes.json (o índice de campo único em
 * `measuredAt` já existe e cobre filtro + ordenação nele).
 */
export async function getAllReadings(uid: string, range?: ReadingDateRange): Promise<ReportSourceSnapshot> {
  try {
    const constraints: QueryConstraint[] = [orderBy('measuredAt', 'desc')];

    if (range !== undefined) {
      constraints.push(where('measuredAt', '>=', range.start), where('measuredAt', '<=', range.end));
    }

    const snapshot = await readServerOrCache(query(collection(firestore, readingsCollectionPath(uid)), ...constraints));

    return toSourceSnapshot(uid, snapshot);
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
    const constraints: QueryConstraint[] = [orderBy('measuredAt', 'asc')];

    if (range.startInclusive !== null) {
      constraints.push(where('measuredAt', '>=', range.startInclusive));
    }

    constraints.push(where('measuredAt', '<', range.endExclusive));

    const snapshot = await readServerOrCache(query(collection(firestore, readingsCollectionPath(uid)), ...constraints));

    return toSourceSnapshot(uid, snapshot);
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
    return await Promise.race([
      waitForPendingWrites(firestore).then((): UnsentOnSignOut => 'none'),
      new Promise<UnsentOnSignOut>((resolve) => {
        timer = setTimeout(() => resolve('kept'), PENDING_WRITES_WAIT_MS);
      }),
    ]);
  } catch {
    // Não saber não pode impedir a saída, e na Web nada se perde com ela.
    logError('readings.pending-check', new Error('pending-check-failed'), { uid });
    return 'none';
  } finally {
    clearTimeout(timer);
  }
}
