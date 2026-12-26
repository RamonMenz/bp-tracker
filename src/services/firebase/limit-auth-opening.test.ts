import { getReactNativePersistence, initializeAuth } from '@firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { initializeApp } from 'firebase/app';
import { CustomProvider, initializeAppCheck } from 'firebase/app-check';

import { limitAuthOpening } from './limit-auth-opening';

jest.mock('@/lib/logger', () => ({ logError: jest.fn() }));

const originalFetch = globalThis.fetch;
const originalNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
const neverAnswers = () => new Promise<never>(() => undefined);
let appCount = 0;

/** App reaberto com a conta guardada no aparelho. SDK real: se uma atualização mudar o prazo dele, reprova aqui. */
async function openApp({ isLimited = true, isAppCheckStuck = false } = {}) {
  const name = `abertura-${++appCount}`;
  const expirationTime = Date.now() + 60 * 60_000;
  await AsyncStorage.setItem(`firebase:authUser:sintetica:${name}`, JSON.stringify({
    uid: 'alice', emailVerified: true, isAnonymous: false, providerData: [], apiKey: 'sintetica', appName: name,
    stsTokenManager: { refreshToken: 'sintetico', accessToken: 'sintetico', expirationTime },
  }));
  const app = initializeApp({ apiKey: 'sintetica', projectId: 'demo-abertura', appId: 'sintetica' }, name);
  const auth = initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
  if (isLimited) limitAuthOpening(auth);
  if (isAppCheckStuck) initializeAppCheck(app, { provider: new CustomProvider({ getToken: neverAnswers }) });
  const opening = { auth, isOpen: false };
  void auth.authStateReady().then(() => { opening.isOpen = true; });
  return opening;
}

beforeEach(() => {
  jest.useFakeTimers();
  globalThis.fetch = jest.fn(neverAnswers);
  // O do React Native, sem `onLine` nem `connection`. O Node só tem um a partir da versão 21.
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { product: 'ReactNative' } });
});
afterEach(() => {
  jest.useRealTimers();
  globalThis.fetch = originalFetch;
  if (originalNavigator) Object.defineProperty(globalThis, 'navigator', originalNavigator);
  else Reflect.deleteProperty(globalThis, 'navigator');
});

test('o motivo do limite: sozinho, o SDK espera meio minuto pelo servidor mudo (um, no Android)', async () => {
  const opening = await openApp({ isLimited: false });
  await jest.advanceTimersByTimeAsync(29_000);
  expect(opening.isOpen).toBe(false);
  await jest.advanceTimersByTimeAsync(2_000);
  expect(opening.isOpen).toBe(true);
});

test.each([false, true])('com o servidor mudo, abre em 5 segundos e mantém a conta (App Check preso: %s)', async (isAppCheckStuck) => {
  const opening = await openApp({ isAppCheckStuck });
  await jest.advanceTimersByTimeAsync(4_900);
  expect(opening.isOpen).toBe(false);
  await jest.advanceTimersByTimeAsync(200);
  expect(opening.isOpen).toBe(true);
  expect(opening.auth.currentUser?.uid).toBe('alice');
  expect(jest.mocked(globalThis.fetch).mock.calls.length).toBe(isAppCheckStuck ? 0 : 1);
});

test('depois da abertura, o estado da conexão volta a ser o real', async () => {
  expect('onLine' in navigator).toBe(false);
  await openApp();
  expect(navigator.onLine).toBe(false);
  await jest.advanceTimersByTimeAsync(5_100);
  expect('onLine' in navigator || 'connection' in navigator).toBe(false);
});
