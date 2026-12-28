import { waitForPendingWrites } from 'firebase/firestore';

import { hasUnsentWritesOf } from '@/services/firebase/local-database';

import { checkUnsentOnSignOut } from './readings.repo';

// Web: sem cópia local, quem responde é a fila do Firestore.
jest.mock('./reading-outbox-storage', () => ({ readingOutboxStorage: null }));
jest.mock('@/services/firebase', () => ({ firestore: {} }));
jest.mock('@/services/firebase/local-database', () => ({ hasUnsentWritesOf: jest.fn().mockResolvedValue(true) }));
jest.mock('@/lib/logger', () => ({ logError: jest.fn() }));
jest.mock('firebase/firestore', () => ({ waitForPendingWrites: jest.fn() }));

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

test('fila vazia libera a saída na hora', async () => {
  jest.mocked(waitForPendingWrites).mockResolvedValue(undefined);
  await expect(checkUnsentOnSignOut('alice')).resolves.toBe('none');
  expect(jest.getTimerCount()).toBe(0);
});

test('sem confirmação do servidor, avisa que fica guardado no navegador', async () => {
  jest.mocked(waitForPendingWrites).mockReturnValue(new Promise(() => undefined));
  const result = checkUnsentOnSignOut('alice');
  await jest.advanceTimersByTimeAsync(1500);
  await expect(result).resolves.toBe('kept');
});

test('o que outra conta deixou no navegador não vira aviso para quem está saindo', async () => {
  jest.mocked(waitForPendingWrites).mockReturnValue(new Promise(() => undefined));
  jest.mocked(hasUnsentWritesOf).mockResolvedValueOnce(false);
  const result = checkUnsentOnSignOut('bob');
  await jest.advanceTimersByTimeAsync(1500);
  await expect(result).resolves.toBe('none');
  expect(hasUnsentWritesOf).toHaveBeenCalledWith('bob');
});

test('falha na consulta não impede a saída', async () => {
  jest.mocked(waitForPendingWrites).mockRejectedValue(new Error('SENTINELA'));
  await expect(checkUnsentOnSignOut('alice')).resolves.toBe('none');
});
