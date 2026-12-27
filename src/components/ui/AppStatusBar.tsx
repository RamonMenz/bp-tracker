import { useEffect } from 'react';
import { StatusBar } from 'react-native';

import { setNavigationBarTheme } from './navigation-bar';

/** A troca de tema do Android já terminou, e a janela não está mais se ajustando. */
const REAPPLY_DELAY_MS = 1000;

/**
 * Relógio e ícones do sistema na cor que se lê sobre o tema. O Android às vezes perde o pedido feito
 * durante a troca de tema, e repetir o mesmo valor não adianta: para ele, nada mudou. Por isso a
 * segunda vez passa pelo valor contrário.
 */
export function AppStatusBar({ isDark }: { isDark: boolean }) {
  const style = isDark ? 'light-content' : 'dark-content';

  useEffect(() => {
    void setNavigationBarTheme(isDark);
    const timer = setTimeout(() => {
      StatusBar.setBarStyle(isDark ? 'dark-content' : 'light-content');
      StatusBar.setBarStyle(style);
      void setNavigationBarTheme(isDark);
    }, REAPPLY_DELAY_MS);
    return () => clearTimeout(timer);
  }, [isDark, style]);

  return <StatusBar barStyle={style} />;
}
