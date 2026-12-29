import { logError } from '@/lib/logger';
import type { ReadingInput } from '@/types/models';

jest.mock('@/lib/logger', () => ({ logError: jest.fn() }));

// O "disco" sobrevive ao resetModules, que faz o papel de fechar e reabrir o app.
const mockDisk = new Map<string, string>();
let mockFailure: 'getItem' | 'setItem' | 'removeItem' | 'getAllKeys' | null = null;
let mockIsSlow = false;
const mockNextEvent = () => new Promise<void>((resolve) => { setImmediate(resolve); });
function mockAct<T>(operation: string, run: () => T): Promise<T> {
  if (mockIsSlow) return mockNextEvent().then(run);
  return mockFailure === operation ? Promise.reject(new Error('SENTINELA-SINTETICA')) : Promise.resolve().then(run);
}
jest.mock('./reading-outbox-storage', () => ({
  readingOutboxStorage: {
    getItem: (key: string) => mockAct('getItem', () => mockDisk.get(key) ?? null),
    setItem: (key: string, value: string) => mockAct('setItem', () => { mockDisk.set(key, value); }),
    removeItem: (key: string) => mockAct('removeItem', () => { mockDisk.delete(key); }),
    getAllKeys: () => mockAct('getAllKeys', () => [...mockDisk.keys()]),
  },
}));

type Outbox = typeof import('./reading-outbox');
let outbox: Outbox;
/** Fecha o app e abre de novo: a memória se perde, o disco fica. */
function restartApp(): void {
  jest.resetModules();
  outbox = jest.requireActual<Outbox>('./reading-outbox');
}

const INPUT: ReadingInput = { systolic: 125, diastolic: 85, pulse: 70, note: 'sintética',
  measuredAt: new Date('2026-01-02T10:00:00Z'), source: 'voice', sessionReadings: null };
const AVERAGE: ReadingInput = { ...INPUT, systolic: 130, source: 'manual', sessionReadings: [
  { systolic: 125, diastolic: 85, pulse: 70 }, { systolic: 135, diastolic: 85, pulse: 70 },
] };

async function interrupted(uid = 'alice') {
  return (await outbox.takeInterruptedWrites(uid)).map(({ readingId, entry }) => ({ readingId, entry }));
}

beforeEach(() => {
  jest.clearAllMocks();
  mockDisk.clear();
  mockFailure = null;
  mockIsSlow = false;
  restartApp();
});

test('medição não confirmada volta idêntica depois de reabrir o app, uma única vez', async () => {
  await outbox.recordInOutbox('alice', 'm1', { kind: 'create', input: INPUT }).stored;
  expect(await interrupted()).toEqual([]); // ainda na fila em memória do Firestore
  restartApp();
  expect(await interrupted()).toEqual([{ readingId: 'm1', entry: { kind: 'create', amended: false, input: INPUT } }]);
  expect(await interrupted()).toEqual([]);
});

test('confirmação do servidor apaga a cópia, inclusive quando chega antes do fim da gravação', async () => {
  const ticket = outbox.recordInOutbox('alice', 'm1', { kind: 'create', input: INPUT });
  await ticket.confirm();
  expect(mockDisk.size).toBe(0);
});

test('média gravada por cima preserva a origem e sobrevive à confirmação da criação', async () => {
  const create = outbox.recordInOutbox('alice', 'm1', { kind: 'create', input: INPUT });
  const update = outbox.recordInOutbox('alice', 'm1', { kind: 'update', input: AVERAGE });
  await update.stored;
  restartApp();
  expect(await interrupted()).toEqual([
    { readingId: 'm1', entry: { kind: 'create', amended: true, input: { ...AVERAGE, source: 'voice' } } },
  ]);

  // Mesma sequência, com a criação aceita antes de fechar: resta só a alteração.
  mockDisk.clear();
  const accepted = outbox.recordInOutbox('alice', 'm2', { kind: 'create', input: INPUT });
  const pending = outbox.recordInOutbox('alice', 'm2', { kind: 'update', input: AVERAGE });
  await pending.stored;
  await accepted.confirm();
  expect([...mockDisk.values()].map(value => JSON.parse(value).kind)).toEqual(['update']);
  await pending.confirm();
  expect(mockDisk.size).toBe(0);
  await create.confirm();
});

test('a cópia guarda só o que foi corrigido, somando correções seguidas, e depois da criação aceita também', async () => {
  const create = outbox.recordInOutbox('alice', 'm1', { kind: 'create', input: INPUT });
  await outbox.recordInOutbox('alice', 'm1', { kind: 'update', input: INPUT, changed: ['measuredAt'] }).stored;
  await outbox.recordInOutbox('alice', 'm1', { kind: 'update', input: INPUT, changed: ['values'] }).stored;
  const saved = () => JSON.parse([...mockDisk.values()][0]) as unknown;
  expect(saved()).toMatchObject({ kind: 'create', amended: true, changed: ['values', 'measuredAt'] });
  await create.confirm();
  expect(saved()).toMatchObject({ kind: 'update', changed: ['values', 'measuredAt'] });
});

test('mudança feita enquanto a cópia anterior é apagada também sai quando confirmada', async () => {
  for (const write of [{ kind: 'update', input: AVERAGE }, { kind: 'delete' }] as const) {
    const create = outbox.recordInOutbox('alice', 'm1', { kind: 'create', input: INPUT });
    await create.stored;
    const confirmed = create.confirm();
    // O disco começa a apagar a cópia, e só então vem a mudança.
    await Promise.resolve();
    const change = outbox.recordInOutbox('alice', 'm1', write);
    await confirmed;
    await change.stored;
    expect(mockDisk.size).toBe(1);
    await change.confirm();
    expect(mockDisk.size).toBe(0);
  }
});

test('exclusão ou correção feita durante a leitura da fila vence a escrita antiga', async () => {
  for (const write of [{ kind: 'update', input: AVERAGE }, { kind: 'delete' }] as const) {
    // O toque pode chegar entre quaisquer dois acessos ao disco, inclusive depois de a cópia ter sido lida.
    for (let step = 0; step < 6; step += 1) {
      mockIsSlow = false;
      mockDisk.clear();
      restartApp();
      await outbox.recordInOutbox('alice', 'm1', { kind: 'create', input: INPUT }).stored;
      await outbox.recordInOutbox('alice', 'm2', { kind: 'create', input: INPUT }).stored;
      restartApp();
      mockIsSlow = true;
      let isTaken = false;
      const taking = interrupted().finally(() => { isTaken = true; });
      for (let tick = 0; tick < step; tick += 1) await mockNextEvent();
      const wasTaken = isTaken;
      const change = outbox.recordInOutbox('alice', 'm1', write);
      const ids = (await taking).map(({ readingId }) => readingId);
      // Entregue antes da mudança, a escrita antiga entra na fila do Firestore antes dela: a ordem está certa.
      if (!wasTaken) expect(ids).toEqual(['m2']);
      await change.confirm();
      expect([...mockDisk.keys()].filter((key) => key.endsWith('m1'))).toEqual([]);
    }
  }
});

test('exclusão é guardada, haja ou não algo pendente, e vence uma alteração atrasada', async () => {
  await outbox.recordInOutbox('alice', 'm1', { kind: 'delete' }).stored;
  await outbox.recordInOutbox('alice', 'm2', { kind: 'create', input: INPUT }).stored;
  await outbox.recordInOutbox('alice', 'm2', { kind: 'delete' }).stored;
  await outbox.recordInOutbox('alice', 'm2', { kind: 'update', input: AVERAGE }).stored;
  restartApp();
  expect(await interrupted()).toEqual([
    { readingId: 'm1', entry: { kind: 'delete' } },
    { readingId: 'm2', entry: { kind: 'delete' } },
  ]);
});

test('descartar uma alteração recusada não perde a criação que ainda aguarda', async () => {
  await outbox.recordInOutbox('alice', 'm1', { kind: 'create', input: INPUT }).stored;
  await outbox.recordInOutbox('alice', 'm1', { kind: 'update', input: AVERAGE }).discard();
  expect(mockDisk.size).toBe(1);
  await outbox.recordInOutbox('alice', 'm2', { kind: 'create', input: INPUT }).discard();
  expect(mockDisk.size).toBe(1);
});

test('contas não se misturam: cada uma vê, limpa e retoma só as próprias medições', async () => {
  await outbox.recordInOutbox('alice', 'm1', { kind: 'create', input: INPUT }).stored;
  await outbox.recordInOutbox('alice-2', 'm2', { kind: 'create', input: INPUT }).stored;
  mockDisk.set('bp-tracker:theme', 'dark');
  restartApp();
  expect((await interrupted('alice')).map(item => item.readingId)).toEqual(['m1']);
  expect(await outbox.hasUnsyncedReadings('bob')).toBe(false);

  await outbox.clearReadingOutboxExcept('alice-2');
  expect(await outbox.hasUnsyncedReadings('alice')).toBe(false);
  expect(await outbox.hasUnsyncedReadings('alice-2')).toBe(true);
  await outbox.clearReadingOutbox('alice-2');
  expect([...mockDisk.keys()]).toEqual(['bp-tracker:theme']);
});

test.each(['não é json', '{"kind":"create"}', JSON.stringify({ kind: 'create', amended: false, input: { ...INPUT, transcript: 'x' } })])(
  'item ilegível não é enviado, não é apagado e não impede os demais', async (value) => {
    mockDisk.set('@aferi/reading-outbox/alice/ruim', value);
    await outbox.recordInOutbox('alice', 'boa', { kind: 'create', input: INPUT }).stored;
    restartApp();
    expect((await interrupted()).map(item => item.readingId)).toEqual(['boa']);
    expect(mockDisk.has('@aferi/reading-outbox/alice/ruim')).toBe(true);
  },
);

test('falha do armazenamento não derruba o registro nem leva conteúdo ao log', async () => {
  mockFailure = 'setItem';
  await expect(outbox.recordInOutbox('alice', 'm1', { kind: 'create', input: INPUT }).stored).resolves.toBeUndefined();
  mockFailure = 'getAllKeys';
  await expect(outbox.hasUnsyncedReadings('alice')).resolves.toBe(false);
  await expect(outbox.clearReadingOutbox('alice')).rejects.toThrow();
  // resetModules recria o módulo simulado do logger: consulta-se a instância em uso.
  const { logError: currentLogError } = jest.requireMock<{ logError: typeof logError }>('@/lib/logger');
  const logged = JSON.stringify(jest.mocked(currentLogError).mock.calls.map(([scope, error, context]) => [scope, String(error), context]));
  expect(logged).toContain('readings.outbox.store');
  expect(logged).not.toMatch(/SENTINELA|125|sintética/);
});
