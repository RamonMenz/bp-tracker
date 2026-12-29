import { logError } from '@/lib/logger';

import { getInitialThemePreference } from './initial-theme-preference.web';
import { THEME_PREFERENCE_KEY } from './theme-preference.storage';

jest.mock('@/lib/logger', () => ({ logError: jest.fn() }));

const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');

function stubStorage(getItem: (key: string) => string | null) {
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem } });
}

afterEach(() => {
  jest.clearAllMocks();
  if (original) Object.defineProperty(globalThis, 'localStorage', original);
  else Reflect.deleteProperty(globalThis, 'localStorage');
});

describe('getInitialThemePreference na web', () => {
  it.each([
    ['dark', 'dark'],
    ['light', 'light'],
    ['system', 'system'],
    [null, 'system'],
    ['roxo', 'system'],
  ])('com %s gravado, começa em %s', (stored, expected) => {
    stubStorage((key) => (key === THEME_PREFERENCE_KEY ? stored : null));

    expect(getInitialThemePreference()).toBe(expected);
  });

  it('segue o sistema quando o navegador bloqueia o armazenamento', () => {
    stubStorage(() => {
      throw new Error('SecurityError');
    });

    expect(getInitialThemePreference()).toBe('system');
    expect(logError).toHaveBeenCalledTimes(1);
  });
});
