import type { ScrollView, View } from 'react-native';

/** Menos que isto é a barra de endereço aparecendo ou sumindo, e não um teclado. */
const MIN_KEYBOARD_HEIGHT = 150;

/**
 * No Chrome do Android e no iPhone, o teclado cobre a página sem encolhê-la, e nenhum evento diz que ele abriu.
 * O que sobra à vista está em `visualViewport`. Com zoom, essa área encolhe por outro motivo e não conta.
 */
function visibleArea(): VisualViewport | null {
  const visible = typeof window === 'undefined' ? null : window.visualViewport;
  if (!visible || Math.abs(visible.scale - 1) > 0.01) return null;
  return document.documentElement.clientHeight - visible.height > MIN_KEYBOARD_HEIGHT ? visible : null;
}

export const isKeyboardOpen = (): boolean => visibleArea() !== null;

/** O campo em uso, ou `null`. O `react-native-web` não tem `TextInput.State.currentlyFocusedInput`. */
export function focusedField(): Pick<View, 'measureInWindow'> | null {
  const field = document.activeElement;
  if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement)) return null;
  return {
    measureInWindow: (done) => {
      const { x, y, width, height } = field.getBoundingClientRect();
      done(x, y, width, height);
    },
  };
}

/** O conteúdo que rola. O `react-native-web` ignora `innerViewRef`, mas devolve o mesmo elemento por este método. */
export const scrollContent = (scroll: ScrollView): View | null => scroll.getInnerViewNode() as View | null;

/** Topo do que está à vista: o iPhone desloca a página para mostrar o campo em uso. */
export const visibleTop = (): number => visibleArea()?.offsetTop ?? 0;

/** Quanto o teclado cobre de algo que termina em `bottom`. */
export function coveredBelow(bottom: number): number {
  const visible = visibleArea();
  return visible === null ? 0 : Math.max(0, bottom - visible.offsetTop - visible.height);
}

/** Avisa quando a área à vista muda. Devolve o cancelamento. */
export function onVisibleAreaChange(listener: () => void): () => void {
  const visible = window.visualViewport;
  visible?.addEventListener('resize', listener);
  visible?.addEventListener('scroll', listener);
  return () => {
    visible?.removeEventListener('resize', listener);
    visible?.removeEventListener('scroll', listener);
  };
}

/** Avisa quando o teclado abre ou muda de altura. Devolve o cancelamento. */
export function onKeyboardShow(listener: () => void): () => void {
  const visible = window.visualViewport;
  const notify = () => { if (isKeyboardOpen()) listener(); };
  visible?.addEventListener('resize', notify);
  return () => visible?.removeEventListener('resize', notify);
}
