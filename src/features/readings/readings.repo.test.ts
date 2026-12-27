import { setDoc, getDocFromCache, updateDoc, deleteDoc, getDocs } from 'firebase/firestore';

import { logError } from '@/lib/logger';
import type { ReadingInput } from '@/types/models';

import { addReading, updateReading, deleteReading, getAllReadings } from './readings.repo';

jest.mock('@/services/firebase', () => ({ firestore: {} }));
jest.mock('@/lib/logger', () => ({ logError: jest.fn() }));
jest.mock('firebase/firestore', () => ({
  setDoc: jest.fn(), getDocFromCache: jest.fn(), updateDoc: jest.fn(), deleteDoc: jest.fn(), getDocs: jest.fn(), limit: jest.fn(), query: jest.fn(), orderBy: jest.fn(), where: jest.fn(), Timestamp: class {}, serverTimestamp: () => 'SERVER-TIME',
  collection: (_db: unknown, path: string) => path, doc: (parent: unknown, path?: string) => path ?? { id: 'synthetic-id', path: `${parent}/synthetic-id` },
}));
const mockAdd = jest.mocked(setDoc);
const mockUpdate = jest.mocked(updateDoc);
const INPUT: ReadingInput = { systolic: 125, diastolic: 85, pulse: null, note: null,
  measuredAt: new Date('2026-01-02T10:00:00Z'), source: 'manual', sessionReadings: null };
beforeEach(() => {
  jest.clearAllMocks();
  mockAdd.mockResolvedValue(undefined);
  jest.mocked(getDocFromCache).mockRejectedValue(new Error('SEM-CACHE'));
  mockUpdate.mockResolvedValue(undefined);
});
test.each(['manual', 'photo', 'voice'] as const)('cria %s no caminho do dono, somente whitelist e timestamp do servidor', async source => {
  await expect(addReading('alice', { ...INPUT, source })).resolves.toEqual({ readingId: 'synthetic-id', status: 'synchronized' });
  expect(mockAdd).toHaveBeenCalledWith({ id: 'synthetic-id', path: 'users/alice/readings/synthetic-id' }, { ...INPUT, source, createdAt: 'SERVER-TIME' });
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
test.each(['transcript', 'audio', 'image', 'rawText', 'confidence'])('repositório recusa %s antes de chegar ao SDK', async key => {
  await expect(addReading('alice', { ...INPUT, [key]: 'SENTINELA' })).rejects.toThrow('Não foi possível salvar');
  expect(mockAdd).not.toHaveBeenCalled();
});

test('permission-denied antes da aceitação local não é tratado como escrita pendente', async () => {
  mockAdd.mockRejectedValueOnce({ code: 'permission-denied', message: 'SENTINELA-CLINICA' });
  await expect(addReading('alice', INPUT)).rejects.toThrow('Sem permissão para salvar. Faça login novamente.');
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
