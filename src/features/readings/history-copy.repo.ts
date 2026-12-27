import { loadBundle, Timestamp, type DocumentData, type QuerySnapshot } from 'firebase/firestore';

import { readingDocPath } from '@/lib/firestore-paths';
import { logError } from '@/lib/logger';
import { firestore } from '@/services/firebase';

import { historyCopyStorage } from './history-copy-storage';
import type { HistoryWindow } from './history-windows';

/**
 * Cópia do Histórico no aparelho — só no Android.
 *
 * No React Native o Firestore guarda tudo em memória: a cada abertura do zero, o Histórico espera a rede
 * e, sem ela, fica vazio. Aqui fica o que o servidor já confirmou, e cada parte do Histórico, ao abrir,
 * devolve ao Firestore o que há dela na cópia, no formato público de `loadBundle`. Ele continua dono do que
 * a tela mostra: a lista chega como vinda do aparelho (`fromCache`), aceita correção e exclusão sem rede, e
 * é trocada pela do servidor quando ele responde. O que ainda não subiu é papel do `reading-outbox`.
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
/** Medições devolvidas por vez. O Firestore para o app enquanto lê cada leva: anos delas de uma vez o travam por segundos. */
const LOAD_SLICE = 50;
/** Mais antiga que qualquer versão real: a do servidor sempre vence a da cópia. */
const COPY_VERSION = '1970-01-01T00:00:01Z';

export interface HistoryCopyLoad {
  isLoading: boolean;
  /** Nunca rejeita. */
  done: Promise<void>;
  /** O servidor respondeu: o resto da cópia não é mais preciso. */
  stop: () => void;
}

export interface HistoryCopy {
  /** Data da medição mais nova da cópia antes de `before`. */
  newestBefore: (before: Date) => Promise<Date | null>;
  /** Devolve ao Firestore, aos poucos, as medições de um período ou as destes ids. */
  load: (wanted: HistoryWindow | ReadonlySet<string>) => HistoryCopyLoad;
  /** Mantém este período da cópia igual ao que o servidor confirmou: chamar a cada aviso da escuta dele. */
  follow: (window: HistoryWindow) => (snapshot: QuerySnapshot) => void;
}

interface Entry {
  measuredAt: number;
  document: string;
}

interface OpenCopy extends HistoryCopy {
  /** A conta saiu: nada mais é lido nem gravado. */
  close: () => void;
}

const copies = new Map<string, OpenCopy>();
/** Um arquivo por vez, na ordem dos pedidos: apagar vem sempre depois de uma gravação em andamento. */
let queue: Promise<unknown> = Promise.resolve();
/** O Firestore ignora um pacote cujo `id` já carregou. */
let bundleCount = 0;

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

function encodeDocument(uid: string, id: string, data: DocumentData): Entry {
  const name = `projects/${firestore.app.options.projectId}/databases/(default)/documents/${readingDocPath(uid, id)}`;
  const measuredAt: unknown = data.measuredAt;
  if (!(measuredAt instanceof Timestamp)) throw new Error('unsupported-field');
  return {
    measuredAt: measuredAt.toMillis(),
    document: encodeElement({ documentMetadata: { name, readTime: COPY_VERSION, exists: true } })
      + encodeElement({ document: { name, fields: encodeFields(data), createTime: COPY_VERSION, updateTime: COPY_VERSION } }),
  };
}

function encodeBundle(id: string, documents: readonly string[]): string {
  const body = documents.join('');
  const metadata = { id, createTime: COPY_VERSION, version: 1, totalDocuments: documents.length, totalBytes: body.length };
  return encodeElement({ metadata }) + body;
}

/** Uma medição por linha: data, id e documento. O JSON não tem quebra de linha solta. */
function parseFile(content: string): Map<string, Entry> {
  const entries = new Map<string, Entry>();
  for (const line of content.split('\n')) {
    const [, measuredAt, id, document] = /^(-?\d+) (\S+) (.+)$/.exec(line) ?? [];
    if (document !== undefined) entries.set(id, { measuredAt: Number(measuredAt), document });
  }
  return entries;
}

const formatFile = (entries: Map<string, Entry>) => [...entries].map(([id, { measuredAt, document }]) => `${measuredAt} ${id} ${document}`).join('\n');

const isInside = ({ from, before }: HistoryWindow, measuredAt: number) =>
  (from === null || measuredAt >= from.getTime()) && (before === null || measuredAt < before.getTime());

function openCopy(storage: HistoryCopyStorage, uid: string): OpenCopy {
  let entries = new Map<string, Entry>();
  let isClosed = false;
  let saveTimer: ReturnType<typeof setTimeout> | undefined;

  const forgetFile = async () => {
    // Ilegível agora, ilegível depois: sai, e a próxima resposta do servidor grava outra.
    logError('readings.copy.load', new Error('history-copy-load-failed'), { uid });
    entries = new Map();
    await enqueue(() => storage.remove(uid)).catch(() => undefined);
  };

  const fileRead = enqueue(() => storage.read(uid)).then((content) => {
    const at = Date.now();
    if (content !== null && !isClosed) entries = parseFile(content);
    console.warn(`TEMPO copia lida n=${entries.size} interpretar=${Date.now() - at}`);
  }).catch(forgetFile);
  const isReady = new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, READ_WAIT_MS);
    void fileRead.then(() => { clearTimeout(timer); resolve(); });
  });

  const save = () => {
    void enqueue(async () => {
      if (isClosed) return;
      const at = Date.now();
      const content = formatFile(entries);
      const formatted = Date.now();
      const writing = storage.write(uid, content);
      const handed = Date.now();
      await writing;
      console.warn(`TEMPO copia gravada n=${entries.size} montar=${formatted - at} entregar=${handed - formatted} gravar=${Date.now() - handed}`);
    }).catch(() => {
      // O erro pode citar conteúdo: registra-se só que falhou. O arquivo anterior continua valendo.
      logError('readings.copy.save', new Error('history-copy-save-failed'), { uid });
    });
  };

  const merge = (window: HistoryWindow, snapshot: QuerySnapshot, changedIds: ReadonlySet<string>) => {
    if (isClosed) return;
    let hasChanges = false;
    const confirmedIds = new Set(snapshot.docs.map((document) => document.id));
    for (const [id, { measuredAt }] of entries) {
      if (!confirmedIds.has(id) && isInside(window, measuredAt)) hasChanges = entries.delete(id);
    }
    for (const document of snapshot.docs) {
      const known = entries.get(document.id);
      if (known !== undefined && !changedIds.has(document.id)) continue;
      const entry = encodeDocument(uid, document.id, document.data());
      if (known?.document === entry.document) continue;
      entries.set(document.id, entry);
      hasChanges = true;
    }
    if (!hasChanges) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(save, SAVE_DELAY_MS);
  };

  const loadWanted = async (wanted: HistoryWindow | ReadonlySet<string>, load: HistoryCopyLoad) => {
    try {
      await isReady;
      const documents = [...entries]
        .filter(([id, { measuredAt }]) => ('from' in wanted ? isInside(wanted, measuredAt) : wanted.has(id)))
        .map(([, { document }]) => document);
      for (let start = 0; load.isLoading && !isClosed && start < documents.length; start += LOAD_SLICE) {
        bundleCount += 1;
        await loadBundle(firestore, encodeBundle(`historico-${uid}-${bundleCount}`, documents.slice(start, start + LOAD_SLICE)));
        // Entre uma leva e outra, o app atende os toques e a resposta do servidor.
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
    } catch {
      await forgetFile();
    } finally {
      load.isLoading = false;
    }
  };

  return {
    newestBefore: async (before) => {
      await isReady;
      let newest = -Infinity;
      for (const { measuredAt } of entries.values()) if (measuredAt < before.getTime()) newest = Math.max(newest, measuredAt);
      return newest === -Infinity ? null : new Date(newest);
    },
    load: (wanted) => {
      const load: HistoryCopyLoad = { isLoading: true, done: Promise.resolve(), stop: () => { load.isLoading = false; } };
      load.done = loadWanted(wanted, load);
      return load;
    },
    follow: (window) => {
      const changedIds = new Set<string>();
      return (snapshot) => {
        for (const { doc: changed } of snapshot.docChanges({ includeMetadataChanges: true })) changedIds.add(changed.id);
        if (snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) return;
        const changed = new Set(changedIds);
        changedIds.clear();
        fileRead.then(() => merge(window, snapshot, changed)).catch(() => {
          logError('readings.copy.save', new Error('history-copy-merge-failed'), { uid });
        });
      };
    },
    close: () => {
      isClosed = true;
      clearTimeout(saveTimer);
      entries = new Map();
    },
  };
}

/** A cópia da conta, lida do disco uma vez por abertura do app. `null` quando não existe (Web). */
export function openHistoryCopy(uid: string): HistoryCopy | null {
  if (historyCopyStorage === null) return null;
  const known = copies.get(uid);
  if (known !== undefined) return known;
  const copy = openCopy(historyCopyStorage, uid);
  copies.set(uid, copy);
  return copy;
}

async function removeCopies(shouldRemove: (owner: string) => boolean): Promise<void> {
  const storage = historyCopyStorage;
  if (storage === null) return;
  for (const [owner, copy] of copies) {
    if (!shouldRemove(owner)) continue;
    copy.close();
    copies.delete(owner);
  }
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
