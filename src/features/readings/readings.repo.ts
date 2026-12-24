import {
  collection,
  deleteDoc,
  doc,
  getDocFromCache,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type FieldValue,
  type DocumentReference,
  type FirestoreError,
  type QueryConstraint,
  type Unsubscribe,
} from 'firebase/firestore';

import { readingDocPath, readingsCollectionPath } from '@/lib/firestore-paths';
import { logError } from '@/lib/logger';
import type { ReportSourceReading, ReportSourceSnapshot } from '@/lib/report/report-model';
import { firestore } from '@/services/firebase';
import type { Reading, ReadingInput } from '@/types/models';

import { parseReading, parseReadingInput } from './reading.schema';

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

function waitForLocalWrite(reference: DocumentReference, write: Promise<void>): Promise<ReadingWrite> {
  const readingId = reference.id;
  const sync = write.catch(error => { throw readingWriteError(error); });
  const acknowledged = sync.then((): ReadingWrite => ({ readingId, status: 'synchronized' }));

  // O SDK executa a leitura de cache na mesma fila, após aplicar a mutação local.
  // O ACK continua observável para distinguir sincronização de rejeição pelo servidor.
  const local = (async (): Promise<ReadingWrite> => {
    try {
      const snapshot = await getDocFromCache(reference);
      if (snapshot.metadata.hasPendingWrites) return { readingId, status: 'pending', sync };
    } catch {
      // Sem confirmação pelo cache, só o ACK pode indicar sucesso.
    }
    return acknowledged;
  })();
  return Promise.race([acknowledged, local]);
}

export async function addReading(uid: string, input: ReadingInput): Promise<ReadingWrite> {
  try {
    // Validação também na fronteira do repositório. Campos extras são rejeitados,
    // inclusive mídia/transcrição/confiança; createdAt continua exclusivo do servidor.
    const validated = parseReadingInput(input);
    const payload: ReadingWritePayload = {
      ...validated,
      createdAt: serverTimestamp(),
    };

    const reference = doc(collection(firestore, readingsCollectionPath(uid)));
    return await waitForLocalWrite(reference, setDoc(reference, payload));
  } catch (error) {
    throw readingWriteError(error);
  }
}

export async function updateReading(
  uid: string,
  readingId: string,
  input: ReadingInput,
  onQueued?: (write: ReadingWrite) => void,
): Promise<void> {
  try {
    const validated = parseReadingInput(input);
    // Os hooks legados validam source manual; atualizar nunca reclassifica a
    // origem já armazenada, inclusive na edição e média de sessionReadings.
    const { source: _source, ...changes } = validated;
    const reference = doc(firestore, readingDocPath(uid, readingId));
    const write = updateDoc(reference, changes);
    if (onQueued) {
      onQueued(await waitForLocalWrite(reference, write));
    } else {
      await write;
    }
  } catch (error) {
    // Erros de validação/SDK são potencialmente clínicos: não encaminhar o objeto bruto.
    logError('readings.update', new Error('reading-update-failed'), { uid });

    throw readingWriteError(error);
  }
}

export function subscribeReadings(
  uid: string,
  /** `isServerConfirmed`: a lista veio do servidor, e não só do que este aparelho tinha guardado. */
  onReadings: (readings: ReadingListItem[], isServerConfirmed: boolean) => void,
  onError: (error: FirestoreError) => void,
): Unsubscribe {
  return onSnapshot(
    query(collection(firestore, readingsCollectionPath(uid)), orderBy('measuredAt', 'desc')),
    { includeMetadataChanges: true },
    snapshot => {
      const readings: ReadingListItem[] = [];
      for (const document of snapshot.docs) {
        try {
          // Sem a estimativa, serverTimestamp() vira null até o ACK e o schema omite a linha.
          const reading = parseReading(document.data({ serverTimestamps: 'estimate' }));
          readings.push({ ...reading, id: document.id, hasPendingWrites: document.metadata.hasPendingWrites });
        } catch {
          logError('readings.parse', new Error('reading-parse-failed'), { uid, docId: document.id });
        }
      }
      onReadings(readings, !snapshot.metadata.fromCache);
    },
    onError,
  );
}

export async function deleteReading(uid: string, readingId: string): Promise<void> {
  try {
    await deleteDoc(doc(firestore, readingDocPath(uid, readingId)));
  } catch (error) {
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

/**
 * Leitura única (não é um listener) — usada pelo export, que só precisa de uma fotografia do
 * histórico. `range`, quando informado, filtra por `measuredAt` — o MESMO campo do `orderBy`, o
 * que não exige índice composto novo em firestore.indexes.json (o índice de campo único em
 * `measuredAt` já existe e cobre filtro + ordenação nele).
 */
export async function getAllReadings(uid: string, range?: ReadingDateRange): Promise<Reading[]> {
  try {
    const constraints: QueryConstraint[] = [orderBy('measuredAt', 'desc')];

    if (range !== undefined) {
      constraints.push(where('measuredAt', '>=', range.start), where('measuredAt', '<=', range.end));
    }

    const snapshot = await getDocs(query(collection(firestore, readingsCollectionPath(uid)), ...constraints));

    const readings: Reading[] = [];

    for (const docSnapshot of snapshot.docs) {
      try {
        readings.push(parseReading(docSnapshot.data()));
      } catch {
        // Mesma política do useReadings: um documento fora do formato não derruba o export inteiro.
        logError('readings.parse', new Error('reading-parse-failed'), { uid, docId: docSnapshot.id });
      }
    }

    return readings;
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
 * Leitura única para o relatório PDF (spec-relatorio-pdf §4). NÃO substitui `getAllReadings`, que
 * segue intacta para o CSV: aqui o retorno precisa de mais do que os registros — o id (desempate
 * estável), `hasPendingWrites` por registro, `fromCache` do conjunto e QUANTOS documentos foram
 * omitidos por não passarem no schema. Sem isso, o PDF apresentaria um subconjunto como se fosse o
 * histórico completo.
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

    const snapshot = await getDocs(query(collection(firestore, readingsCollectionPath(uid)), ...constraints));

    const readings: ReportSourceReading[] = [];
    let omittedCount = 0;

    for (const docSnapshot of snapshot.docs) {
      try {
        readings.push({
          ...parseReading(docSnapshot.data()),
          id: docSnapshot.id,
          hasPendingWrites: docSnapshot.metadata.hasPendingWrites,
        });
      } catch {
        omittedCount += 1;
        logError('readings.parse', new Error('reading-parse-failed'), { uid, docId: docSnapshot.id });
      }
    }

    return { readings, fromCache: snapshot.metadata.fromCache, omittedCount };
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
