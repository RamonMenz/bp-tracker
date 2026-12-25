import { waitForPendingWrites } from 'firebase/firestore';

import { checkUnsentOnSignOut } from './readings.repo';

// Web: sem cópia local, quem responde é a fila do Firestore.
jest.mock('./reading-outbox-storage', () => ({ readingOutboxStorage: null }));
jest.mock('@/services/firebase', () => ({ firestore: {} }));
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

test('falha na consulta não impede a saída', async () => {
  jest.mocked(waitForPendingWrites).mockRejectedValue(new Error('SENTINELA'));
  await expect(checkUnsentOnSignOut('alice')).resolves.toBe('none');
});
