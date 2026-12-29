import { createContext, type RefObject } from 'react';
import type { ScrollView, View } from 'react-native';

import { tokens } from '@/theme/tokens';

import { focusedField, scrollContent, visibleTop } from './keyboard-area';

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
export function offsetToReveal({ area, content, target, field, top = 0 }: { area: Box; content: Box; target: Box; field: Box; top?: number }): number | null {
  const hidden = target.bottom - area.bottom;
  const room = field.top - FIELD_HEADING - Math.max(area.top, top);
  // A folga abaixo do alvo encolhe antes de se desistir de mostrá-lo.
  return hidden <= 0 || hidden > room ? null : area.top - content.top + Math.min(hidden + MARGIN, room);
}

/** Com o teclado aberto, sobe a tela até `target` aparecer acima dele, sem perder de vista o campo em uso. */
export async function revealAboveKeyboard({ scroll, content }: ScrollArea, target: View | null): Promise<void> {
  if (scroll.current === null) return;
  const area = scroll.current.getNativeScrollRef();
  const field = focusedField();
  const inner = content.current ?? scrollContent(scroll.current);
  if (!area || !field || !inner || target === null) return;

  const [areaBox, contentBox, targetBox, fieldBox] = await Promise.all([area, inner, target, field].map(measure));
  const y = offsetToReveal({ area: areaBox, content: contentBox, target: targetBox, field: fieldBox, top: visibleTop() });
  if (y !== null) scroll.current?.scrollTo({ y, animated: true });
}
