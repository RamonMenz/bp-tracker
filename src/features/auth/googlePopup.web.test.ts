import { reauthenticateWithPopup, signInWithPopup, type User } from 'firebase/auth';

import { reauthenticateWithGoogle } from './reauthenticateWithGoogle.web';
import { signInWithGoogle } from './signInWithGoogle.web';

jest.mock('@/services/firebase', () => ({ auth: {} }));
jest.mock('firebase/auth', () => ({
  GoogleAuthProvider: class {}, signInWithPopup: jest.fn(), reauthenticateWithPopup: jest.fn(),
}));

test.each([
  ['auth/popup-blocked', 'O navegador bloqueou a janela do Google.'],
  ['auth/web-storage-unsupported', 'O navegador está bloqueando os dados deste site.'],
])('%s diz o que liberar no navegador, ao entrar e ao confirmar a identidade', async (code, message) => {
  jest.mocked(signInWithPopup).mockRejectedValueOnce({ code });
  await expect(signInWithGoogle()).rejects.toThrow(message);
  jest.mocked(reauthenticateWithPopup).mockRejectedValueOnce({ code });
  await expect(reauthenticateWithGoogle({} as User)).rejects.toThrow(message);
});
