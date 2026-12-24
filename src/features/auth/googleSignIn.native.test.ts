import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { reauthenticateWithCredential, signInWithCredential, type User } from 'firebase/auth';

import { auth } from '@/services/firebase';

import { reauthenticateWithGoogle } from './reauthenticateWithGoogle.native';
import { signInWithGoogle } from './signInWithGoogle.native';

// Login e reautenticação do Android: o e2e da Web não passa por aqui (tools/e2e-web/README.md).
const mockExtra: { googleWebClientId?: string } = {};
jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { get expoConfig() { return { extra: mockExtra }; } },
}));
jest.mock('@/services/firebase', () => ({ auth: { nome: 'auth-sintetico' } }));
jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: { configure: jest.fn(), hasPlayServices: jest.fn(), signIn: jest.fn() },
}));
jest.mock('firebase/auth', () => ({
  GoogleAuthProvider: { credential: (idToken: string) => ({ idToken }) },
  signInWithCredential: jest.fn(),
  reauthenticateWithCredential: jest.fn(),
}));

const user = { uid: 'conta-sintetica' } as User;
const mockSignIn = jest.mocked(GoogleSignin.signIn);
type SignInResponse = Awaited<ReturnType<typeof GoogleSignin.signIn>>;
const success = (idToken: string | null) => ({ type: 'success', data: { idToken } }) as SignInResponse;

const FLOWS = [
  { name: 'entrar', run: () => signInWithGoogle() as Promise<unknown>, exchange: jest.mocked(signInWithCredential) as jest.Mock,
    target: auth, cancelled: 'Login cancelado.', generic: 'Não foi possível entrar. Tente novamente.' },
  { name: 'reautenticar', run: () => reauthenticateWithGoogle(user) as Promise<unknown>, exchange: jest.mocked(reauthenticateWithCredential) as jest.Mock,
    target: user, cancelled: 'Confirmação cancelada.', generic: 'Não foi possível confirmar sua identidade. Tente novamente.' },
];

beforeEach(() => {
  jest.clearAllMocks();
  delete mockExtra.googleWebClientId;
  jest.mocked(GoogleSignin.hasPlayServices).mockResolvedValue(true);
  mockSignIn.mockResolvedValue(success('token-sintetico'));
});

describe.each(FLOWS)('$name com o Google no Android', ({ run, exchange, target, cancelled, generic }) => {
  // Primeiro da suíte: a configuração do módulo acontece uma única vez por processo.
  it('falha com mensagem amigável enquanto a configuração do Google não existe', async () => {
    await expect(run()).rejects.toThrow(generic);
    expect(GoogleSignin.configure).not.toHaveBeenCalled();
    expect(mockSignIn).not.toHaveBeenCalled();
  });

  it('configura uma vez e troca o token do Google pela credencial do Firebase', async () => {
    mockExtra.googleWebClientId = 'cliente-web-sintetico';
    await run();
    await run();
    expect(GoogleSignin.configure).toHaveBeenCalledTimes(1);
    expect(GoogleSignin.configure).toHaveBeenCalledWith({ webClientId: 'cliente-web-sintetico' });
    expect(exchange).toHaveBeenCalledTimes(2);
    expect(exchange).toHaveBeenCalledWith(target, { idToken: 'token-sintetico' });
  });

  it('distingue o cancelamento e não toca no Firebase', async () => {
    mockSignIn.mockResolvedValue({ type: 'cancelled', data: null });
    await expect(run()).rejects.toThrow(cancelled);
    expect(exchange).not.toHaveBeenCalled();
  });

  it('sem token do Google, não tenta trocar a credencial', async () => {
    mockSignIn.mockResolvedValue(success(null));
    await expect(run()).rejects.toThrow(generic);
    expect(exchange).not.toHaveBeenCalled();
  });

  it('nunca repassa a mensagem interna do Google Play Services nem do Firebase', async () => {
    jest.mocked(GoogleSignin.hasPlayServices).mockRejectedValueOnce(new Error('PLAY_SERVICES_NOT_AVAILABLE'));
    await expect(run()).rejects.toThrow(generic);
    exchange.mockRejectedValueOnce(Object.assign(new Error('interno'), { code: 'auth/internal-error' }));
    await expect(run()).rejects.toThrow(generic);
  });
});

it('sem rede, o login explica que falta conexão', async () => {
  jest.mocked(signInWithCredential).mockRejectedValueOnce(Object.assign(new Error('interno'), { code: 'auth/network-request-failed' }));
  await expect(signInWithGoogle()).rejects.toThrow('Sem conexão com a internet. Verifique sua rede e tente novamente.');
});
