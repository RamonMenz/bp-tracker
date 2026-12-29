import { readFileSync } from 'node:fs';
import path from 'node:path';

import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, deleteDoc, disableNetwork, doc, enableNetwork, getDoc, getDocs, onSnapshot, setDoc, updateDoc, waitForPendingWrites, type Firestore } from 'firebase/firestore';

import type { ReadingInput } from '@/types/models';

/**
 * Reproduz, com o SDK real e o emulador, a perda no Android: a fila offline do Firestore no React
 * Native é só de memória. Cada "aparelho ligado" é uma instância nova do Firestore (memória vazia)
 * com o mesmo disco. Projeto próprio no emulador, como em report-readings.rules.test.ts.
 */
jest.mock('@/services/firebase', () => ({
  get firestore() {
    return (globalThis as { mockOfflineFirestore?: unknown }).mockOfflineFirestore;
  },
}));
// Zerar os módulos do app não pode trocar o SDK: as instâncias do Firestore são dele.
jest.mock('firebase/firestore', () => {
  const shared = globalThis as { mockFirestoreSdk?: unknown };
  shared.mockFirestoreSdk ??= jest.requireActual('firebase/firestore');
  return shared.mockFirestoreSdk;
});
jest.mock('@/lib/logger', () => ({ logError: jest.fn() }));
const mockDisk = new Map<string, string>();
jest.mock('@/features/readings/reading-outbox-storage', () => ({
  readingOutboxStorage: {
    getItem: async (key: string) => mockDisk.get(key) ?? null,
    setItem: async (key: string, value: string) => { mockDisk.set(key, value); },
    removeItem: async (key: string) => { mockDisk.delete(key); },
    getAllKeys: async () => [...mockDisk.keys()],
  },
}));

const mockFiles = new Map<string, string>();
let mockIsDiskStuck = false;
/** Um app fechado não grava mais nada, nem o que já tinha marcado para dali a pouco. */
let mockProcess = 0;
jest.mock('@/features/readings/history-copy-storage', () => {
  const owner = mockProcess;
  return {
    historyCopyStorage: {
      read: async (uid: string) => (mockIsDiskStuck ? new Promise(() => undefined) : mockFiles.get(uid) ?? null),
      write: async (uid: string, content: string) => { if (owner === mockProcess) mockFiles.set(uid, content); },
      remove: async (uid: string) => { mockFiles.delete(uid); },
      owners: async () => [...mockFiles.keys()],
    },
  };
});

type Repository = typeof import('@/features/readings/readings.repo');
type ReadingWrite = import('@/features/readings/readings.repo').ReadingWrite;

const ALICE = 'alice-uid';
const READINGS_PATH = `users/${ALICE}/readings`;
const daysAgo = (days: number) => new Date(new Date().setHours(10, 0, 0, 0) - days * 86_400_000);
const INPUT: ReadingInput = { systolic: 125, diastolic: 85, pulse: 70, note: null,
  measuredAt: daysAgo(1), source: 'manual', sessionReadings: null };
const AVERAGE: ReadingInput = { ...INPUT, systolic: 130, sessionReadings: [
  { systolic: 125, diastolic: 85, pulse: 70 }, { systolic: 135, diastolic: 85, pulse: 70 },
] };

let testEnv: RulesTestEnvironment;
let phone: Firestore;
let repo: Repository;
let historyCopy: typeof import('@/features/readings/history-copy.repo');

/** Processo novo: outra instância do Firestore e módulos do app zerados. O disco permanece. */
async function openApp({ online }: { online: boolean }): Promise<void> {
  phone = testEnv.authenticatedContext(ALICE, {
    firebase: { sign_in_provider: 'google.com', identities: {} },
  }).firestore() as unknown as Firestore;
  (globalThis as { mockOfflineFirestore?: unknown }).mockOfflineFirestore = phone;
  if (!online) await disableNetwork(phone);
  mockProcess += 1;
  jest.isolateModules(() => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    repo = require('@/features/readings/readings.repo') as Repository;
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    historyCopy = require('@/features/readings/history-copy.repo') as typeof historyCopy;
  });
}

async function resume(): Promise<ReadingWrite[]> {
  const writes: ReadingWrite[] = [];
  await repo.resumeInterruptedWrites(ALICE, () => true, (write) => writes.push(write));
  return writes;
}

async function synchronize(writes: ReadingWrite[]): Promise<void> {
  await Promise.all(writes.map((write) => (write.status === 'pending' ? write.sync : undefined)));
}

async function serverReadings(): Promise<{ id: string; systolic: unknown }[]> {
  let found: { id: string; systolic: unknown }[] = [];
  await testEnv.withSecurityRulesDisabled(async (admin) => {
    const snapshot = await getDocs(collection(admin.firestore() as unknown as Firestore, READINGS_PATH));
    found = snapshot.docs.map((document) => ({ id: document.id, systolic: document.data().systolic }));
  });
  return found;
}

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: 'demo-aferi-offline',
    firestore: { rules: readFileSync(path.resolve(__dirname, '../firestore.rules'), 'utf8'), host: '127.0.0.1', port: 8080 },
  });
});
beforeEach(async () => {
  mockDisk.clear();
  mockProcess += 1;
  mockFiles.clear();
  await testEnv.clearFirestore();
});
afterAll(() => testEnv.cleanup());

test('fechar o app antes de a rede voltar não perde a medição nem a duplica', async () => {
  await openApp({ online: false });
  const write = await repo.addReading(ALICE, INPUT);
  expect(write.status).toBe('pending');

  // App fechado. Na abertura seguinte, com rede, a memória do Firestore está vazia.
  await openApp({ online: true });
  expect(await serverReadings()).toEqual([]);

  await synchronize(await resume());
  expect(await serverReadings()).toEqual([{ id: write.readingId, systolic: 125 }]);
  expect(mockDisk.size).toBe(0);
});

test('reaberto ainda sem rede, o Histórico mostra a medição pendente e ela sobe quando a rede volta', async () => {
  await openApp({ online: false });
  const write = await repo.addReading(ALICE, INPUT);
  await openApp({ online: false });
  const resumed = await resume();

  const items = await new Promise((resolve) => {
    const history = repo.subscribeReadings(ALICE, (readings) => {
      if (readings.length > 0) { resolve(readings); history.close(); }
    }, () => undefined);
  });
  expect(items).toEqual([expect.objectContaining({ id: write.readingId, systolic: 125, hasPendingWrites: true })]);

  await enableNetwork(phone);
  await synchronize(resumed);
  expect(await serverReadings()).toHaveLength(1);
});

test('gravada no servidor, mas fechado antes da confirmação: não duplica nem desfaz edição de outro aparelho', async () => {
  await openApp({ online: false });
  const write = await repo.addReading(ALICE, INPUT);
  const copy = new Map(mockDisk);
  await enableNetwork(phone);
  if (write.status === 'pending') await write.sync;
  await updateDoc(doc(phone, READINGS_PATH, write.readingId), { systolic: 140 });

  copy.forEach((value, key) => mockDisk.set(key, value));
  await openApp({ online: true });
  await synchronize(await resume());
  expect(await serverReadings()).toEqual([{ id: write.readingId, systolic: 140 }]);
  expect(mockDisk.size).toBe(0);
});

test('média da segunda medição feita sem rede também sobrevive ao fechamento', async () => {
  await openApp({ online: false });
  const first = await repo.addReading(ALICE, INPUT);
  await repo.updateReading(ALICE, first.readingId, AVERAGE, () => undefined);
  const copy = new Map(mockDisk);

  await openApp({ online: true });
  await synchronize(await resume());
  expect(await serverReadings()).toEqual([{ id: first.readingId, systolic: 130 }]);

  // Criação já no servidor com os valores da primeira medição: falta só aplicar a média.
  await updateDoc(doc(phone, READINGS_PATH, first.readingId), { systolic: 125, sessionReadings: null });
  copy.forEach((value, key) => mockDisk.set(key, value));
  await openApp({ online: true });
  await synchronize(await resume());
  expect(await serverReadings()).toEqual([{ id: first.readingId, systolic: 130 }]);
});

test('correção feita logo ao reabrir não é desfeita pela correção anterior, repetida do aparelho', async () => {
  await openApp({ online: false });
  const first = await repo.addReading(ALICE, INPUT);
  await repo.updateReading(ALICE, first.readingId, AVERAGE, () => undefined);
  const copy = new Map(mockDisk);
  await openApp({ online: true });
  await synchronize(await resume());

  // O servidor já tem a média, mas o app fechou antes de saber.
  copy.forEach((value, key) => mockDisk.set(key, value));
  await openApp({ online: true });
  const resumed = await resume();
  const edits: ReadingWrite[] = [];
  await repo.updateReading(ALICE, first.readingId, { ...INPUT, systolic: 142 }, (write) => edits.push(write));
  await synchronize([...resumed, ...edits]);
  await waitForPendingWrites(phone);
  expect(await serverReadings()).toEqual([{ id: first.readingId, systolic: 142 }]);
});

test('observação corrigida sem rede não desfaz, ao reabrir, os valores corrigidos em outro aparelho', async () => {
  await openApp({ online: true });
  const added = await repo.addReading(ALICE, INPUT);
  await synchronize([added]);
  await disableNetwork(phone);
  // Duas correções seguidas sem rede: a segunda não pode apagar a primeira da cópia.
  await repo.updateReading(ALICE, added.readingId, { ...INPUT, note: 'depois do café' }, () => undefined, ['note']);
  const measuredAt = new Date(INPUT.measuredAt.getTime() - 60_000);
  await repo.updateReading(ALICE, added.readingId, { ...INPUT, note: 'depois do café', measuredAt }, () => undefined, ['measuredAt']);
  await testEnv.withSecurityRulesDisabled(async (admin) => {
    await updateDoc(doc(admin.firestore() as unknown as Firestore, READINGS_PATH, added.readingId), { systolic: 119 });
  });

  await openApp({ online: true });
  await synchronize(await resume());
  await waitForPendingWrites(phone);
  await testEnv.withSecurityRulesDisabled(async (admin) => {
    const saved = await getDoc(doc(admin.firestore() as unknown as Firestore, READINGS_PATH, added.readingId));
    expect(saved.data()).toMatchObject({ systolic: 119, note: 'depois do café' });
    expect((saved.data()?.measuredAt as { toMillis: () => number }).toMillis()).toBe(measuredAt.getTime());
  });
});

test.each(['criação e correção no servidor', 'só a criação no servidor'])(
  'registrada e corrigida antes de fechar, com %s: reabrir não desfaz a correção de outro aparelho', async (reached) => {
    await openApp({ online: false });
    const added = await repo.addReading(ALICE, INPUT);
    await repo.updateReading(ALICE, added.readingId, { ...INPUT, note: 'depois do café' }, () => undefined, ['note']);
    const copy = new Map(mockDisk);
    await openApp({ online: true });
    await synchronize(await resume());
    await testEnv.withSecurityRulesDisabled(async (admin) => {
      await updateDoc(doc(admin.firestore() as unknown as Firestore, READINGS_PATH, added.readingId), {
        systolic: 119, ...(reached.startsWith('só') ? { note: null } : undefined),
      });
    });

    // O app fechou sem saber que as escritas chegaram.
    copy.forEach((value, key) => mockDisk.set(key, value));
    await openApp({ online: true });
    await synchronize(await resume());
    await waitForPendingWrites(phone);
    await testEnv.withSecurityRulesDisabled(async (admin) => {
      const saved = await getDoc(doc(admin.firestore() as unknown as Firestore, READINGS_PATH, added.readingId));
      expect(saved.data()).toMatchObject({ systolic: 119, note: 'depois do café' });
    });
    expect(mockDisk.size).toBe(0);
  },
);

test('recusa mantém a cópia para a próxima abertura; com a conta em exclusão nada é recriado', async () => {
  await openApp({ online: false });
  await repo.addReading(ALICE, INPUT);
  await openApp({ online: true });
  await setDoc(doc(phone, 'accountDeletions', ALICE), {});

  const [write] = await resume();
  await expect(write.status === 'pending' ? write.sync : undefined).rejects.toThrow('ainda não foi aceita pelo servidor');
  expect(await serverReadings()).toEqual([]);
  expect(mockDisk.size).toBe(1);
});

test('corrigida ou excluída sem rede depois de sincronizada, a mudança sobrevive ao fechamento', async () => {
  await openApp({ online: true });
  const [edited, deleted] = [await repo.addReading(ALICE, INPUT), await repo.addReading(ALICE, INPUT)];
  await synchronize([edited, deleted]);
  // Como na tela: o Histórico aberto é o que mantém as medições na memória do SDK.
  const stopHistory = await new Promise<() => void>((resolve) => {
    const history = repo.subscribeReadings(ALICE, (readings, isServerConfirmed) => {
      if (isServerConfirmed && readings.length === 2) resolve(history.close);
    }, () => undefined);
  });

  await disableNetwork(phone);
  const queued = jest.fn();
  await repo.updateReading(ALICE, edited.readingId, { ...INPUT, systolic: 131 }, queued);
  expect(queued).toHaveBeenCalledWith(expect.objectContaining({ status: 'pending' }));
  void repo.deleteReading(ALICE, deleted.readingId);
  await new Promise((resolve) => setTimeout(resolve, 50));
  stopHistory();

  await openApp({ online: true });
  await synchronize(await resume());
  await waitForPendingWrites(phone);
  expect(await serverReadings()).toEqual([{ id: edited.readingId, systolic: 131 }]);
});

test('excluída sem rede antes de sincronizar, a medição não reaparece', async () => {
  await openApp({ online: false });
  const write = await repo.addReading(ALICE, INPUT);
  void repo.deleteReading(ALICE, write.readingId);
  await new Promise((resolve) => setTimeout(resolve, 50));

  await openApp({ online: true });
  expect(await resume()).toEqual([]);
  await new Promise<void>((resolve) => {
    const unsubscribe = onSnapshot(collection(phone, READINGS_PATH), { includeMetadataChanges: true }, (snapshot) => {
      if (!snapshot.metadata.fromCache && !snapshot.metadata.hasPendingWrites) { unsubscribe(); resolve(); }
    });
  });
  expect(await serverReadings()).toEqual([]);
});

type Item = import('@/features/readings/readings.repo').ReadingListItem;

/** Escuta o Histórico até `isDone`; devolve a última lista. */
function watchHistory(isDone: (items: Item[], isServerConfirmed: boolean) => boolean): Promise<Item[]> {
  return new Promise((resolve, reject) => {
    const history = repo.subscribeReadings(ALICE, (items, isServerConfirmed) => {
      if (!isDone(items, isServerConfirmed)) return;
      // O aviso pode chegar antes de `subscribeReadings` devolver o cancelamento.
      setTimeout(() => { history.close(); resolve(items); }, 0);
    }, reject);
  });
}

/** Abre com rede, com o que está no servidor, e espera a cópia ficar no aparelho. */
async function openOnlineOnce(count: number): Promise<void> {
  await openApp({ online: true });
  const history = repo.subscribeReadings(ALICE, () => undefined, () => undefined);
  while (!(mockFiles.get(ALICE)?.match(/"document":/g)?.length === count)) await new Promise((resolve) => setTimeout(resolve, 50));
  history.close();
}

async function seed(inputs: Partial<ReadingInput>[]): Promise<string[]> {
  await openApp({ online: true });
  const ids: string[] = [];
  for (const input of inputs) {
    const write = await repo.addReading(ALICE, { ...INPUT, ...input });
    if (write.status === 'pending') await write.sync;
    ids.push(write.readingId);
  }
  return ids;
}

describe('cópia do Histórico no aparelho', () => {
  const NOTE = 'Após café; ação “ç” 😀';

  test('aberto sem rede, o Histórico mostra tudo o que já tinha chegado, igual ao servidor', async () => {
    await seed([{ note: NOTE }, { ...AVERAGE, measuredAt: daysAgo(2) }]);
    await openOnlineOnce(2);
    await openApp({ online: false });

    const items = await watchHistory((list) => list.length > 0);
    expect(items).toMatchObject([
      { ...INPUT, note: NOTE, hasPendingWrites: false },
      { ...AVERAGE, measuredAt: daysAgo(2), hasPendingWrites: false },
    ]);
    expect(items[0].createdAt).toBeInstanceOf(Date);
  });

  test('aberto sem rede, dá para corrigir, excluir e registrar; fechado e reaberto, continua assim e sobe', async () => {
    const [kept, removed] = await seed([{ systolic: 121 }, { systolic: 122 }]);
    await openOnlineOnce(2);

    await openApp({ online: false });
    await watchHistory((list) => list.length === 2);
    await new Promise<void>((resolve, reject) => { repo.updateReading(ALICE, kept, { ...INPUT, systolic: 131 }, () => resolve()).catch(reject); });
    void repo.deleteReading(ALICE, removed);
    await repo.addReading(ALICE, { ...INPUT, systolic: 141 });
    const systolics = (list: Item[]) => list.map((item) => item.systolic).sort();
    await watchHistory((list) => systolics(list).join() === '131,141');

    await openApp({ online: false });
    const writes = await resume();
    await watchHistory((list) => systolics(list).join() === '131,141');
    await enableNetwork(phone);
    await synchronize(writes);
    await waitForPendingWrites(phone);
    expect((await serverReadings()).map(({ systolic }) => systolic).sort()).toEqual([131, 141]);
  });

  test('o que mudou em outro aparelho substitui a cópia assim que o servidor responde', async () => {
    const [changed, removed] = await seed([{ systolic: 121 }, { systolic: 122 }]);
    await openOnlineOnce(2);
    await testEnv.withSecurityRulesDisabled(async (admin) => {
      const server = admin.firestore() as unknown as Firestore;
      await updateDoc(doc(server, READINGS_PATH, changed), { systolic: 151 });
      await deleteDoc(doc(server, READINGS_PATH, removed));
    });

    await openApp({ online: true });
    const items = await watchHistory((_list, isServerConfirmed) => isServerConfirmed);
    expect(items.map((item) => item.systolic)).toEqual([151]);
  });

  test('uma cópia ilegível é ignorada, e a abertura com rede continua normal', async () => {
    await seed([{}]);
    mockFiles.set(ALICE, '99{"metadata":');
    await openApp({ online: true });
    expect(await watchHistory((_list, isServerConfirmed) => isServerConfirmed)).toHaveLength(1);
  });

  test('com muitas medições, a lista só aparece inteira, nunca pela metade', async () => {
    const count = 180;
    await testEnv.withSecurityRulesDisabled(async (admin) => {
      const server = admin.firestore() as unknown as Firestore;
      await Promise.all(Array.from({ length: count }, (_, index) => setDoc(doc(server, READINGS_PATH, `longa${index}`), {
        ...INPUT, measuredAt: new Date(INPUT.measuredAt.getTime() - index * 3_600_000), createdAt: INPUT.measuredAt,
      })));
    });
    await openOnlineOnce(count);
    await openApp({ online: false });

    const lengths: number[] = [];
    await watchHistory((list) => { lengths.push(list.length); return list.length === count; });
    expect(new Set(lengths)).toEqual(new Set([count]));
  });

  test('com rede, o Histórico não espera a cópia do aparelho', async () => {
    await seed([{}]);
    mockIsDiskStuck = true;
    try {
      await openApp({ online: true });
      const start = Date.now();
      expect(await watchHistory((_list, isServerConfirmed) => isServerConfirmed)).toHaveLength(1);
      expect(Date.now() - start).toBeLessThan(2000);
    } finally {
      mockIsDiskStuck = false;
    }
  });

  /** Desce a lista até o fim, um trecho por vez; devolve as datas (em dias atrás) vistas a cada aviso novo. */
  async function scrollToEnd(count: number, isServerExpected: boolean): Promise<string[]> {
    const seen: string[] = [];
    await new Promise<void>((resolve, reject) => {
      const history = repo.subscribeReadings(ALICE, (items, isServerConfirmed, older) => {
        const list = items.map(({ note }) => note).join();
        if (seen.at(-1) !== list) seen.push(list);
        if (items.length === count && isServerConfirmed === isServerExpected && (older === 'none' || !isServerExpected)) {
          setTimeout(() => { history.close(); resolve(); }, 0);
        } else setTimeout(() => history.loadOlder(), 0);
      }, reject);
    });
    return seen;
  }
  const spread = [1, 50, 80, 300].map((days) => ({ note: String(days), measuredAt: daysAgo(days) }));
  const savedCount = () => mockFiles.get(ALICE)?.split('\n').length ?? 0;

  test('as antigas só chegam, e só ficam no aparelho, quando se desce a lista', async () => {
    await seed(spread);
    mockProcess += 1;
    mockFiles.clear();
    await openApp({ online: true });
    expect((await watchHistory((_list, isServerConfirmed) => isServerConfirmed)).map(({ note }) => note)).toEqual(['1']);
    await new Promise((resolve) => setTimeout(resolve, 1500));
    expect(savedCount()).toBe(1);

    await openApp({ online: true });
    expect(await scrollToEnd(4, true)).toEqual(['1', '1,50', '1,50,80', '1,50,80,300']);
    await new Promise((resolve) => setTimeout(resolve, 1500));
    expect(savedCount()).toBe(4);

    // Sem rede, os mesmos trechos vêm do aparelho.
    await openApp({ online: false });
    expect((await scrollToEnd(4, false)).at(-1)).toBe('1,50,80,300');
  }, 30_000);

  test('sem rede, o arquivo exportado e o relatório incluem o que está no aparelho e ainda não foi mostrado', async () => {
    await seed(spread);
    await openApp({ online: true });
    await scrollToEnd(4, true);
    await new Promise((resolve) => setTimeout(resolve, 1500));

    await openApp({ online: false });
    const all = await repo.getAllReadings(ALICE);
    expect([all.fromCache, all.readings.map(({ note }) => note)]).toEqual([true, ['1', '50', '80', '300']]);
    const report = await repo.getReadingsForReport(ALICE, { startInclusive: daysAgo(90), endExclusive: daysAgo(20) });
    expect(report.readings.map(({ note }) => note)).toEqual(['80', '50']);
  }, 30_000);

  test('a correção de uma medição antiga, feita sem rede, continua na tela depois de reabrir', async () => {
    const ids = await seed(spread);
    await openApp({ online: true });
    await scrollToEnd(4, true);
    await new Promise((resolve) => setTimeout(resolve, 1500));

    await openApp({ online: false });
    await scrollToEnd(4, false);
    await new Promise<void>((resolve, reject) => { repo.updateReading(ALICE, ids[1], { ...INPUT, note: 'corrigida', measuredAt: daysAgo(50) }, () => resolve()).catch(reject); });
    await openApp({ online: false });
    const writes = await resume();
    expect((await scrollToEnd(4, false)).at(-1)).toBe('1,corrigida,80,300');
    await enableNetwork(phone);
    await synchronize(writes);
    expect((await scrollToEnd(4, true)).at(-1)).toBe('1,corrigida,80,300');
  }, 30_000);

  test('sair apaga a cópia, e nada volta a gravá-la', async () => {
    await seed([{}]);
    await openOnlineOnce(1);
    await openApp({ online: true });
    const history = repo.subscribeReadings(ALICE, () => undefined, () => undefined);
    await repo.addReading(ALICE, { ...INPUT, systolic: 141 });
    history.close();
    await historyCopy.clearHistoryCopy(ALICE);
    await new Promise((resolve) => setTimeout(resolve, 2500));
    expect(mockFiles.size).toBe(0);
  });
});
