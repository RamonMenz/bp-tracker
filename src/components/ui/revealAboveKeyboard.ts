import { createContext, type RefObject } from 'react';
import { TextInput, type ScrollView, type View } from 'react-native';

import { tokens } from '@/theme/tokens';

/** Uma área que rola e se encolhe para caber acima do teclado. */
export interface ScrollArea {
  scroll: RefObject<ScrollView | null>;
  /** O conteúdo inteiro, que se desloca ao rolar. */
  content: RefObject<View | null>;
}

/** A área da tela em volta; `null` fora de um `Screen`. */
export const ScrollAreaContext = createContext<ScrollArea | null>(null);

interface Box {
  top: number;
  bottom: number;
}

const MARGIN = tokens.spacing.lg;
/** O rótulo e a moldura do campo ficam acima do texto dele. */
const FIELD_HEADING = 48;

function measure(view: Pick<View, 'measureInWindow'>): Promise<Box> {
  return new Promise((resolve) => {
    view.measureInWindow((_x, top, _width, height) => resolve({ top, bottom: top + height }));
  });
}

/** Até onde rolar para o alvo aparecer inteiro, ou `null` se já aparece ou se o campo em uso sairia da vista. */
export function offsetToReveal({ area, content, target, field }: { area: Box; content: Box; target: Box; field: Box }): number | null {
  const hidden = target.bottom + MARGIN - area.bottom;
  const room = field.top - FIELD_HEADING - area.top;
  return hidden <= MARGIN || hidden > room ? null : area.top - content.top + hidden;
}

/** Com o teclado aberto, sobe a tela até `target` aparecer acima dele, sem perder de vista o campo em uso. */
export async function revealAboveKeyboard({ scroll, content }: ScrollArea, target: View | null): Promise<void> {
  const area = scroll.current?.getNativeScrollRef();
  const field = TextInput.State.currentlyFocusedInput();
  console.warn(`REVELA area=${!!area} campo=${!!field} conteudo=${!!content.current} alvo=${!!target}`);
  if (!area || !field || content.current === null || target === null) return;
  for (const [name, view] of Object.entries({ area, conteudo: content.current, alvo: target, campo: field })) {
    void measure(view).then((box) => console.warn(`REVELA ${name} ${Math.round(box.top)} a ${Math.round(box.bottom)}`));
  }

  const [areaBox, contentBox, targetBox, fieldBox] = await Promise.all([area, content.current, target, field].map(measure));
  const y = offsetToReveal({ area: areaBox, content: contentBox, target: targetBox, field: fieldBox });
  console.warn(`REVELA y=${y}`);
  setTimeout(() => void Promise.all([area, content.current as View, target].map(measure)).then((after) => console.warn(`REVELA depois ${JSON.stringify(after)}`)), 800);
  if (y !== null) scroll.current?.scrollTo({ y, animated: true });
}
