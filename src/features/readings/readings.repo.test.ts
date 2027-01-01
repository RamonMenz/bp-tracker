import { setDoc, getDocFromCache, updateDoc, deleteDoc, getDocs, onSnapshot } from 'firebase/firestore';

import { logError } from '@/lib/logger';
import { fetchServerTime } from '@/services/firebase/server-time';
import type { ReadingInput } from '@/types/models';

import { clearReadingOutbox, hasUnsyncedReadings } from './reading-outbox';
import { addReading, updateReading, deleteReading, getAllReadings, watchForAverage, watchForReading, type ReadingWrite } from './readings.repo';

jest.mock('@/services/firebase', () => ({ firestore: {} }));
jest.mock('@/services/firebase/server-time', () => ({ fetchServerTime: jest.fn() }));
jest.mock('@/lib/logger', () => ({ logError: jest.fn() }));
jest.mock('firebase/firestore', () => ({
  setDoc: jest.fn(), getDocFromCache: jest.fn(), updateDoc: jest.fn(), deleteDoc: jest.fn(), getDocs: jest.fn(), onSnapshot: jest.fn(), limit: jest.fn(), query: jest.fn(), orderBy: jest.fn(), where: jest.fn(), Timestamp: class {}, serverTimestamp: () => 'SERVER-TIME',
  collection: (_db: unknown, path: string) => path, doc: (parent: unknown, path?: string) => path ?? { id: 'synthetic-id', path: `${parent}/synthetic-id` },
}));
const mockAdd = jest.mocked(setDoc);
const mockUpdate = jest.mocked(updateDoc);
const INPUT: ReadingInput = { systolic: 125, diastolic: 85, pulse: null, note: null,
  measuredAt: new Date('2026-01-02T10:00:00Z'), source: 'manual', sessionReadings: null };
beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(fetchServerTime).mockResolvedValue(null);
  mockAdd.mockResolvedValue(undefined);
  jest.mocked(getDocFromCache).mockRejectedValue(new Error('SEM-CACHE'));
  mockUpdate.mockResolvedValue(undefined);
  jest.mocked(onSnapshot).mockImplementation(() => { throw new Error('SEM-SERVIDOR'); });
});
test.each(['manual', 'photo', 'voice'] as const)('cria %s no caminho do dono, somente whitelist e timestamp do servidor', async source => {
  await expect(addReading('alice', { ...INPUT, source })).resolves.toEqual({ readingId: 'synthetic-id', status: 'synchronized' });
  expect(mockAdd).toHaveBeenCalledWith({ id: 'synthetic-id', path: 'users/alice/readings/synthetic-id' }, { ...INPUT, source, createdAt: 'SERVER-TIME' });
});
test('com o id já escolhido, grava nele: salvar de novo não cria outra medição', async () => {
  await addReading('alice', INPUT, 'id-1');
  expect(mockAdd).toHaveBeenCalledWith('users/alice/readings/id-1', expect.objectContaining({ systolic: 125 }));
});
test('procura a medição até achar ou até o servidor dizer que ela não existe', () => {
  const answer = (exists: boolean, fromCache: boolean) => {
    const next = jest.mocked(onSnapshot).mock.lastCall?.[2] as unknown as (snapshot: unknown) => void;
    next({ exists: () => exists, metadata: { fromCache } });
  };
  const stop = jest.fn();
  jest.mocked(onSnapshot).mockReturnValue(stop);
  const onFound = jest.fn();
  watchForReading('alice', 'id-1', onFound);
  expect(jest.mocked(onSnapshot).mock.lastCall?.[0]).toBe('users/alice/readings/id-1');
  answer(false, true);
  expect(stop).not.toHaveBeenCalled();
  answer(true, true);
  expect(onFound).toHaveBeenCalledTimes(1);
  expect(stop).toHaveBeenCalledTimes(1);

  watchForReading('alice', 'id-2', onFound);
  answer(false, false);
  expect(onFound).toHaveBeenCalledTimes(1);
  expect(stop).toHaveBeenCalledTimes(2);
});
test('procura a média até achar ou até o servidor dizer que a medição ainda é uma só', () => {
  const sessionReadings = [{ systolic: 120, diastolic: 80, pulse: 70 }, { systolic: 130, diastolic: 90, pulse: 80 }];
  const answer = (data: object | null, metadata: object) => {
    const next = jest.mocked(onSnapshot).mock.lastCall?.[2] as unknown as (snapshot: unknown) => void;
    next({ exists: () => data !== null, get: (field: string) => (data as Record<string, unknown>)?.[field], metadata });
  };
  const stop = jest.fn();
  jest.mocked(onSnapshot).mockReturnValue(stop);
  const onFound = jest.fn();
  const single = { systolic: 120, diastolic: 80, pulse: 70, sessionReadings: null };
  watchForAverage('alice', 'id-1', onFound);
  answer(null, { fromCache: true });
  answer(single, { fromCache: true });
  expect(stop).not.toHaveBeenCalled();
  answer({ systolic: 125, diastolic: 85, pulse: 75, sessionReadings }, { fromCache: true });
  expect(onFound).toHaveBeenCalledWith({ systolic: 125, diastolic: 85, pulse: 75 });
  expect(stop).toHaveBeenCalledTimes(1);

  watchForAverage('alice', 'id-1', onFound);
  answer(single, { fromCache: false });
  expect(onFound).toHaveBeenCalledTimes(1);
  expect(stop).toHaveBeenCalledTimes(2);
});
test('update preserva source existente por omissão, createdAt e detalhes da sessão', async () => {
  const input = { ...INPUT, sessionReadings: [
    { systolic: 120, diastolic: 80, pulse: 70 }, { systolic: 130, diastolic: 90, pulse: 80 },
  ] as ReadingInput['sessionReadings'] };
  await updateReading('alice', 'reading-1', input, jest.fn());
  const { source: _source, ...changes } = input;
  expect(mockUpdate).toHaveBeenCalledWith('users/alice/readings/reading-1', changes);
  expect(mockUpdate.mock.calls[0][1]).not.toHaveProperty('source');
  expect(mockUpdate.mock.calls[0][1]).not.toHaveProperty('createdAt');
});
test('correção só da observação não regrava os valores, que podem ter mudado em outro aparelho', async () => {
  await updateReading('alice', 'reading-1', { ...INPUT, note: 'nova' }, jest.fn(), ['note']);
  expect(mockUpdate).toHaveBeenCalledWith('users/alice/readings/reading-1', { note: 'nova' });
  await updateReading('alice', 'reading-1', INPUT, jest.fn(), ['values']);
  expect(mockUpdate).toHaveBeenLastCalledWith('users/alice/readings/reading-1', { systolic: 125, diastolic: 85, pulse: null, sessionReadings: null });
});
test.each(['transcript', 'audio', 'image', 'rawText', 'confidence'])('repositório recusa %s antes de chegar ao SDK', async key => {
  await expect(addReading('alice', { ...INPUT, [key]: 'SENTINELA' })).rejects.toThrow('Não foi possível salvar');
  expect(mockAdd).not.toHaveBeenCalled();
});

test('permission-denied antes da aceitação local não é tratado como escrita pendente', async () => {
  mockAdd.mockRejectedValueOnce({ code: 'permission-denied', message: 'SENTINELA-CLINICA' });
  await expect(addReading('alice', INPUT)).rejects.toThrow('Sem permissão para salvar. Faça login novamente.');
});
describe('relógio do aparelho adiantado', () => {
  const HOUR = 3_600_000;
  const REFUSED = { code: 'permission-denied' };
  const isNear = (measuredAt: Date, time: number) => Math.abs(measuredAt.getTime() - time) < 5_000;

  test('a medição recusada por estar no futuro é regravada, no mesmo documento, com a hora do servidor', async () => {
    const serverTime = Date.now() - HOUR;
    jest.mocked(fetchServerTime).mockResolvedValue(serverTime);
    mockAdd.mockRejectedValueOnce(REFUSED);
    // Medida dez minutos antes de salvar: a diferença se mantém.
    const write = await addReading('alice', { ...INPUT, measuredAt: new Date(Date.now() - HOUR / 6) });

    expect(mockAdd).toHaveBeenCalledTimes(2);
    expect(mockAdd.mock.calls[1][0]).toBe(mockAdd.mock.calls[0][0]);
    const { measuredAt } = mockAdd.mock.calls[1][1] as unknown as ReadingInput;
    expect(isNear(measuredAt, serverTime - HOUR / 6)).toBe(true);
    expect(write).toMatchObject({ status: 'synchronized', correctedAt: measuredAt });
  });

  test('a correção de uma medição segue a mesma regra', async () => {
    const serverTime = Date.now() - HOUR;
    jest.mocked(fetchServerTime).mockResolvedValue(serverTime);
    mockUpdate.mockRejectedValueOnce(REFUSED);
    await updateReading('alice', 'reading-1', { ...INPUT, measuredAt: new Date() }, jest.fn());
    const { measuredAt } = mockUpdate.mock.calls[1][1] as unknown as ReadingInput;
    expect(isNear(measuredAt, serverTime)).toBe(true);
  });

  test('recusa com o horário certo não é repetida', async () => {
    jest.mocked(fetchServerTime).mockResolvedValue(Date.now());
    mockAdd.mockRejectedValueOnce(REFUSED);
    await expect(addReading('alice', { ...INPUT, measuredAt: new Date() })).rejects.toThrow('Sem permissão para salvar');
    expect(mockAdd).toHaveBeenCalledTimes(1);
  });
});

test.each([
  { exists: false, message: 'Esta medição já foi excluída', isKept: false },
  { exists: true, message: 'O app tentará de novo na próxima abertura', isKept: true },
])('alteração recusada depois de "pendente", com a medição no servidor: $exists', async ({ exists, message, isKept }) => {
  jest.mocked(getDocFromCache).mockResolvedValue({ metadata: { hasPendingWrites: true } } as unknown as Awaited<ReturnType<typeof getDocFromCache>>);
  jest.mocked(onSnapshot).mockImplementation((...args: unknown[]) => {
    const onNext = args[2] as (snapshot: unknown) => void;
    // Enquanto a alteração está na fila, o que se vê é o deste aparelho.
    setImmediate(() => onNext({ exists: () => true, metadata: { fromCache: false, hasPendingWrites: true } }));
    setImmediate(() => onNext({ exists: () => exists, metadata: { fromCache: false, hasPendingWrites: false } }));
    return () => undefined;
  });
  let refuse!: () => void;
  mockUpdate.mockReturnValueOnce(new Promise((_resolve, reject) => { refuse = () => reject({ code: 'permission-denied' }); }));
  const onQueued = jest.fn<void, [ReadingWrite]>();
  await updateReading('alice', 'reading-1', INPUT, onQueued);
  const [write] = onQueued.mock.calls[0];
  if (write.status !== 'pending') throw new Error('deveria estar pendente');

  refuse();
  await expect(write.sync).rejects.toThrow(message);
  expect(await hasUnsyncedReadings('alice')).toBe(isKept);
  await clearReadingOutbox('alice');
});

test('erro bruto de SDK na atualização não chega ao logger', async () => {
  mockUpdate.mockRejectedValue(new Error('SENTINELA-CLINICA'));
  await expect(updateReading('alice', 'reading-1', INPUT, jest.fn())).rejects.toThrow('Não foi possível salvar');
  expect(logError).toHaveBeenCalledWith('readings.update', new Error('reading-update-failed'), { uid: 'alice' });
});

test('exclusão não encaminha mensagem potencialmente clínica do SDK ao logger', async () => {
  jest.mocked(deleteDoc).mockRejectedValue(Object.assign(new Error('SENTINELA-SINTETICA'), { code: 'permission-denied' }));
  await expect(deleteReading('alice', 'synthetic-id')).rejects.toThrow('Sem permissão para excluir');
  expect(logError).toHaveBeenCalledWith('readings.delete', new Error('reading-delete-failed'), { uid: 'alice' });
});
test('sem espaço no aparelho, salvar e excluir não culpam a internet', async () => {
  // Sem rede a escrita só entra na fila: nela, `unavailable` é o banco deste aparelho que falhou.
  mockAdd.mockRejectedValueOnce({ code: 'unavailable' });
  await expect(addReading('alice', INPUT)).rejects.toThrow('O armazenamento pode estar cheio');
  jest.mocked(deleteDoc).mockRejectedValueOnce({ code: 'unavailable' });
  await expect(deleteReading('alice', 'reading-1')).rejects.toThrow('O armazenamento pode estar cheio');
});

test('export descarta documento inválido sem logar conteúdo do erro e preserva os válidos', async () => {
  const good = { ...INPUT, createdAt: INPUT.measuredAt };
  const bad = { ...good, measuredAt: { toDate: () => { throw new Error('SENTINELA-SINTETICA'); } } };
  jest.mocked(getDocs).mockResolvedValue({ docs: [], metadata: { fromCache: false } } as unknown as Awaited<ReturnType<typeof getDocs>>);
  jest.mocked(getDocs).mockResolvedValueOnce({ docs: [
    { id: 'bad-synthetic', data: () => bad }, { id: 'good-synthetic', data: () => good, metadata: { hasPendingWrites: false } },
  ], metadata: { fromCache: false } } as unknown as Awaited<ReturnType<typeof getDocs>>);
  expect(await getAllReadings('alice')).toMatchObject({ readings: [{ systolic: expect.any(Number) }], omittedCount: 1 });
  expect(logError).toHaveBeenCalledWith('readings.parse', new Error('reading-parse-failed'), { uid: 'alice', docId: 'bad-synthetic' });
});
