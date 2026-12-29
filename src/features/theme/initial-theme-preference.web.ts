import { logError } from '@/lib/logger';

import {
  DEFAULT_THEME_PREFERENCE,
  isThemePreference,
  THEME_PREFERENCE_KEY,
  type ThemePreference,
} from './theme-preference.storage';

/**
 * A preferência gravada, já no primeiro render: na web o AsyncStorage guarda no localStorage, com a mesma
 * chave. Esperar a leitura assíncrona pintava o tema do sistema por um instante a cada abertura.
 */
export function getInitialThemePreference(): ThemePreference {
  try {
    const stored: unknown = localStorage.getItem(THEME_PREFERENCE_KEY);
    return isThemePreference(stored) ? stored : DEFAULT_THEME_PREFERENCE;
  } catch (error) {
    logError('theme.initialPreference', error);
    return DEFAULT_THEME_PREFERENCE;
  }
}
