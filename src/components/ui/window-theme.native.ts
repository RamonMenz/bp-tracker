import { requireNativeModule } from 'expo';
import { Platform } from 'react-native';

import { logError } from '@/lib/logger';

interface SystemBarsModule {
  setWindowTheme: (isDark: boolean) => Promise<void>;
}

/**
 * Põe no tema do app o que o Android desenha: a faixa dos botões, o calendário e o relógio. Usa o módulo
 * do próprio app (`native-modules/aferi-system-bars`).
 */
export async function applyWindowTheme(isDark: boolean): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    await requireNativeModule<SystemBarsModule>('AferiSystemBars').setWindowTheme(isDark);
  } catch (error) {
    // Só aparência: o app segue como o Android o deixou.
    logError('theme.window', error);
  }
}
