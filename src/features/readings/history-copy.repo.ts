import { loadBundle, Timestamp, type DocumentData, type QuerySnapshot } from 'firebase/firestore';

import { readingDocPath } from '@/lib/firestore-paths';
import { logError } from '@/lib/logger';
import { firestore } from '@/services/firebase';

import { historyCopyStorage } from './history-copy-storage';

/**
 * Cópia do Histórico no aparelho — só no Android.
 *
 * No React Native o Firestore guarda tudo em memória: a cada abertura do zero, o Histórico espera a rede
 * e, sem ela, fica vazio. A cópia devolve ao Firestore, na abertura, o que o servidor já tinha confirmado,
 * no formato público de `loadBundle`. Ele continua dono do que a tela mostra: a lista chega como vinda do
 * aparelho (`fromCache`), aceita correção e exclusão sem rede, e é trocada pela do servidor quando ele
 * responde. O que ainda não subiu não entra aqui; é papel do `reading-outbox`.
 *
 * Nada daqui vai para log, e uma falha nunca impede de abrir o app nem de registrar.
 */
export interface HistoryCopyStorage {
  read: (uid: string) => Promise<string | null>;
  write: (uid: string, content: string) => Promise<void>;
  remove: (uid: string) => Promise<void>;
  /** Contas com cópia neste aparelho. */
  owners: () => Promise<readonly string[]>;
}

/** Espera a lista assentar: cada gravação reescreve o arquivo inteiro. */
const SAVE_DELAY_MS = 1000;
/** Se o disco não responde, a abertura segue sem a cópia. */
const READ_WAIT_MS = 3000;
/** Medições devolvidas por vez. O Firestore para o app enquanto lê cada parte: de uma vez só, anos delas o travam por segundos. */
const LOAD_SLICE = 50;
/** Mais antiga que qualquer versão real: a do servidor sempre vence a da cópia. */
const COPY_VERSION = '1970-01-01T00:00:01Z';

/** Um arquivo por vez, na ordem dos pedidos: apagar vem sempre depois de uma gravação em andamento. */
let queue: Promise<unknown> = Promise.resolve();
/** Quem mantém a cópia de cada conta agora. A limpeza o tira daqui, e ele não grava mais. */
const writers = new Map<string, symbol>();
const loads = new Map<string, HistoryCopyLoad>();

export interface HistoryCopyLoad {
  /** Falso quando a cópia inteira entrou, ou quando não é mais preciso: o servidor respondeu ou a conta saiu. */
  isLoading: boolean;
  /** Nunca rejeita. */
  done: Promise<void>;
}

function stopLoading(uid: string): void {
  const load = loads.get(uid);
  if (load !== undefined) load.isLoading = false;
}

function enqueue<T>(operation: () => Promise<T>): Promise<T> {
  const result = queue.then(operation);
  queue = result.catch(() => undefined);
  return result;
}

/** O valor no formato JSON do Firestore. */
function encodeValue(value: unknown): object {
  if (value === null || value === undefined) return { nullValue: null };
  if (typeof value === 'string') return { stringValue: value };
  if (typeof value === 'number') return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
  if (typeof value === 'boolean') return { booleanValue: value };
  if (value instanceof Timestamp) return { timestampValue: value.toDate().toISOString() };
  if (Array.isArray(value)) return { arrayValue: { values: value.map(encodeValue) } };
  if (typeof value === 'object') return { mapValue: { fields: encodeFields(value) } };
  throw new Error('unsupported-field');
}

function encodeFields(data: object): Record<string, object> {
  return Object.fromEntries(Object.entries(data).map(([name, value]) => [name, encodeValue(value)]));
}

/** Cada item do pacote é precedido do seu tamanho em bytes; sem acentos soltos, ele é o do texto. */
function encodeElement(element: object): string {
  const json = JSON.stringify(element).replace(/[\u0080-\uffff]/g, (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`);
  return `${json.length}${json}`;
}

function encodeDocument(uid: string, id: string, data: DocumentData): string {
  const name = `projects/${firestore.app.options.projectId}/databases/(default)/documents/${readingDocPath(uid, id)}`;
  return encodeElement({ documentMetadata: { name, readTime: COPY_VERSION, exists: true } })
    + encodeElement({ document: { name, fields: encodeFields(data), createTime: COPY_VERSION, updateTime: COPY_VERSION } });
}

/** Um pacote por parte. O Firestore ignora um `id` que já carregou, então cada parte tem o seu. */
function encodeBundle(id: string, documents: readonly string[]): string {
  const body = documents.join('');
  const metadata = { id, createTime: COPY_VERSION, version: 1, totalDocuments: documents.length, totalBytes: body.length };
  return encodeElement({ metadata }) + body;
}

async function readCopy(storage: HistoryCopyStorage, uid: string): Promise<string | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      enqueue(() => storage.read(uid)),
      new Promise<null>((resolve) => { timer = setTimeout(() => resolve(null), READ_WAIT_MS); }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

async function load(storage: HistoryCopyStorage, uid: string, current: HistoryCopyLoad): Promise<void> {
  try {
    // Uma medição por linha: o JSON não tem quebra de linha solta.
    const documents = (await readCopy(storage, uid))?.split('\n').filter((line) => line !== '') ?? [];
    for (let start = 0; current.isLoading && start < documents.length; start += LOAD_SLICE) {
      await loadBundle(firestore, encodeBundle(`historico-${uid}-${start}`, documents.slice(start, start + LOAD_SLICE)));
      // Entre uma parte e outra, o app atende os toques e a resposta do servidor.
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  } catch {
    // Ilegível agora, ilegível depois: sai, e a próxima resposta do servidor grava outra.
    logError('readings.copy.load', new Error('history-copy-load-failed'), { uid });
    await enqueue(() => storage.remove(uid)).catch(() => undefined);
  } finally {
    console.warn(`TEMPO copia fim inteira=${current.isLoading}`);
    current.isLoading = false;
  }
}

/** Devolve a cópia ao Firestore aos poucos, uma vez por abertura do app. `null` quando não existe cópia (Web). */
export function loadHistoryCopy(uid: string): HistoryCopyLoad | null {
  const storage = historyCopyStorage;
  if (storage === null) return null;
  const known = loads.get(uid);
  if (known !== undefined) return known;
  const current: HistoryCopyLoad = { isLoading: true, done: Promise.resolve() };
  loads.set(uid, current);
  current.done = load(storage, uid, current);
  return current;
}

export interface HistoryCopyWriter {
  /** Chamar a cada aviso da escuta do Histórico inteiro. */
  update: (snapshot: QuerySnapshot) => void;
  close: () => void;
}

/** Mantém a cópia igual ao que o servidor confirmou. */
export function openHistoryCopyWriter(uid: string): HistoryCopyWriter {
  const storage = historyCopyStorage;
  if (storage === null) return { update: () => undefined, close: () => undefined };

  const encoded = new Map<string, string>();
  const writer = Symbol(uid);
  writers.set(uid, writer);
  const isActive = () => writers.get(uid) === writer;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let hasChanges = true;

  const save = (snapshot: QuerySnapshot) => {
    void enqueue(async () => {
      if (!isActive()) return;
      const documents = snapshot.docs.map((document) => {
        const known = encoded.get(document.id) ?? encodeDocument(uid, document.id, document.data());
        encoded.set(document.id, known);
        return known;
      });
      hasChanges = false;
      await storage.write(uid, documents.join('\n'));
    }).catch(() => {
      // O erro pode citar conteúdo: registra-se só que falhou. A cópia anterior continua valendo.
      logError('readings.copy.save', new Error('history-copy-save-failed'), { uid });
    });
  };

  return {
    update: (snapshot) => {
      if (!snapshot.metadata.fromCache) stopLoading(uid);
      for (const { doc: changed } of snapshot.docChanges({ includeMetadataChanges: true })) {
        encoded.delete(changed.id);
        hasChanges = true;
      }
      if (!hasChanges || snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) return;
      clearTimeout(timer);
      timer = setTimeout(() => save(snapshot), SAVE_DELAY_MS);
    },
    close: () => clearTimeout(timer),
  };
}

async function removeCopies(shouldRemove: (owner: string) => boolean): Promise<void> {
  const storage = historyCopyStorage;
  if (storage === null) return;
  for (const owner of writers.keys()) if (shouldRemove(owner)) writers.delete(owner);
  for (const owner of loads.keys()) if (shouldRemove(owner)) stopLoading(owner);
  await enqueue(async () => {
    for (const owner of await storage.owners()) {
      if (shouldRemove(owner)) await storage.remove(owner);
    }
  });
}

/** Sair e excluir a conta apagam a cópia. Rejeita em falha: quem chama decide o que dizer. */
export function clearHistoryCopy(uid: string): Promise<void> {
  return removeCopies((owner) => owner === uid);
}

/** Outra conta entrou neste aparelho: a cópia da anterior não pode ficar. */
export function clearHistoryCopyExcept(uid: string): Promise<void> {
  return removeCopies((owner) => owner !== uid);
}
