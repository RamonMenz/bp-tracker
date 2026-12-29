import { Keyboard, type ScrollView, TextInput, type View } from 'react-native';

export const isKeyboardOpen = (): boolean => Keyboard.isVisible();

/** Avisa quando o teclado termina de abrir. Devolve o cancelamento. */
export function onKeyboardShow(listener: () => void): () => void {
  const subscription = Keyboard.addListener('keyboardDidShow', listener);
  return () => subscription.remove();
}

/** O campo em uso, ou `null`. */
export const focusedField = (): Pick<View, 'measureInWindow'> | null => TextInput.State.currentlyFocusedInput();

/** Só a Web precisa: aqui `innerViewRef` já entrega o conteúdo. */
export const scrollContent = (_scroll: ScrollView): View | null => null;

/** Topo do que está à vista: o teclado do Android não desloca a janela. */
export const visibleTop = (): number => 0;
