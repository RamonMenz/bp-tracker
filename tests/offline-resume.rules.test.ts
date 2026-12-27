import { readFileSync } from 'node:fs';
import path from 'node:path';

import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, disableNetwork, doc, enableNetwork, getDocs, onSnapshot, setDoc, updateDoc, waitForPendingWrites, type Firestore } from 'firebase/firestore';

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
// Como no Android: o histórico chega em partes.
jest.mock('@/features/readings/recent-days', () => ({ RECENT_DAYS: 35 }));
const mockDisk = new Map<string, string>();
jest.mock('@/features/readings/reading-outbox-storage', () => ({
  readingOutboxStorage: {
    getItem: async (key: string) => mockDisk.get(key) ?? null,
    setItem: async (key: string, value: string) => { mockDisk.set(key, value); },
    removeItem: async (key: string) => { mockDisk.delete(key); },
    getAllKeys: async () => [...mockDisk.keys()],
  },
}));

type Repository = typeof import('@/features/readings/readings.repo');
type ReadingWrite = import('@/features/readings/readings.repo').ReadingWrite;

const ALICE = 'alice-uid';
const READINGS_PATH = `users/${ALICE}/readings`;
const INPUT: ReadingInput = { systolic: 125, diastolic: 85, pulse: 70, note: null,
  measuredAt: new Date('2026-01-15T10:00:00.000Z'), source: 'manual', sessionReadings: null };
const AVERAGE: ReadingInput = { ...INPUT, systolic: 130, sessionReadings: [
  { systolic: 125, diastolic: 85, pulse: 70 }, { systolic: 135, diastolic: 85, pulse: 70 },
] };

let testEnv: RulesTestEnvironment;
let phone: Firestore;
let repo: Repository;

/** Processo novo: outra instância do Firestore e módulos do app zerados. O disco permanece. */
async function openApp({ online }: { online: boolean }): Promise<void> {
  phone = testEnv.authenticatedContext(ALICE, {
    firebase: { sign_in_provider: 'google.com', identities: {} },
  }).firestore() as unknown as Firestore;
  (globalThis as { mockOfflineFirestore?: unknown }).mockOfflineFirestore = phone;
  if (!online) await disableNetwork(phone);
  jest.isolateModules(() => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    repo = require('@/features/readings/readings.repo') as Repository;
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
    const unsubscribe = repo.subscribeReadings(ALICE, (readings) => {
      if (readings.length > 0) { resolve(readings); unsubscribe(); }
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
    const unsubscribe = repo.subscribeReadings(ALICE, (readings, isServerConfirmed) => {
      if (isServerConfirmed && readings.length === 2) resolve(unsubscribe);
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
