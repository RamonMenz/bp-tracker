import type { User } from 'firebase/auth';

import { userProfileExists, writeUserProfile } from './auth.repo';
import { ensureUserProfile } from './ensureUserProfile';

jest.mock('@/lib/logger', () => ({ logError: jest.fn() }));
jest.mock('./auth.repo', () => ({ userProfileExists: jest.fn(), writeUserProfile: jest.fn() }));
jest.mock('./deleteAccount', () => ({ hasPendingAccountDeletion: jest.fn().mockResolvedValue(false) }));

const alice = { uid: 'alice', displayName: 'Alice', email: 'alice@example.com', photoURL: null } as User;
const NEVER = new Promise<void>(() => undefined);

async function isReleased(): Promise<boolean> {
  let released = false;
  void ensureUserProfile(alice).then(() => { released = true; });
  await new Promise((resolve) => { setTimeout(resolve, 20); });
  return released;
}

test('sem rede, quem já tem perfil não espera o servidor confirmar a atualização', async () => {
  jest.mocked(userProfileExists).mockResolvedValue(true);
  jest.mocked(writeUserProfile).mockReturnValue(NEVER);
  expect(await isReleased()).toBe(true);
  expect(writeUserProfile).toHaveBeenCalledWith('alice', expect.anything(), false);
});

test('no primeiro login espera: sem o perfil no servidor, as rules recusam o aceite', async () => {
  jest.mocked(userProfileExists).mockResolvedValue(false);
  jest.mocked(writeUserProfile).mockReturnValue(NEVER);
  expect(await isReleased()).toBe(false);
});

test('atualização recusada depois de liberar a sessão não vira rejeição sem tratamento', async () => {
  jest.mocked(userProfileExists).mockResolvedValue(true);
  jest.mocked(writeUserProfile).mockRejectedValue({ code: 'permission-denied' });
  expect(await isReleased()).toBe(true);
});
