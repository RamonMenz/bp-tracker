import { colors } from '@/theme/colors';

/**
 * Põe no tema do app o que o navegador desenha: as bordas da tela no iPhone, as barras de rolagem e o fundo
 * da página. Sem isto, eles seguem o tema do sistema (`public/index.html`), que pode não ser o de Ajustes.
 */
export async function applyWindowTheme(isDark: boolean): Promise<void> {
  const scheme = isDark ? 'dark' : 'light';
  document.documentElement.style.colorScheme = scheme;
  document.body.style.backgroundColor = colors[scheme].bg;
}
