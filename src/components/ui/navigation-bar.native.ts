import { requireNativeModule } from 'expo';
import { Platform } from 'react-native';

import { logError } from '@/lib/logger';

interface SystemBarsModule {
  setNavigationBarTheme: (isDark: boolean) => Promise<void>;
}

/** Faixa dos botões do Android na cor do tema, pelo módulo do próprio app (`native-modules/aferi-system-bars`). */
export async function setNavigationBarTheme(isDark: boolean): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    await requireNativeModule<SystemBarsModule>('AferiSystemBars').setNavigationBarTheme(isDark);
  } catch (error) {
    // Só aparência: o app segue com a faixa na cor anterior.
    logError('theme.navigation-bar', error);
  }
}
