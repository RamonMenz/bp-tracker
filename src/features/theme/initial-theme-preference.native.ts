import { DEFAULT_THEME_PREFERENCE, type ThemePreference } from './theme-preference.storage';

/** No Android a preferência só pode ser lida de forma assíncrona. */
export function getInitialThemePreference(): ThemePreference {
  return DEFAULT_THEME_PREFERENCE;
}
