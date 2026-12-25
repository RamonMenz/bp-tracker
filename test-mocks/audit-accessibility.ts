import { isHiddenFromAccessibility, type RenderResult } from '@testing-library/react-native';

import { DIASTOLIC_MAX, DIASTOLIC_MIN } from '@/features/readings/reading.schema';

type Element = RenderResult['container'];

function childrenOf(element: Element): Element[] {
  return element.children.filter(child => typeof child !== 'string');
}

function textOf(element: Element): string {
  return element.children.map(child => typeof child === 'string' ? child : textOf(child)).join('');
}

function hasPressureWithSlash(text: string): boolean {
  const pairs = text.matchAll(/(?<![\d/])\b(\d{2,3})\s*\/\s*(\d{2,3})\b(?!\s*\/)/g);
  // A faixa da diastólica distingue pressão de datas compactas e do contador de 280 caracteres.
  return Array.from(pairs).some(([, , diastolic]) => Number(diastolic) >= DIASTOLIC_MIN && Number(diastolic) <= DIASTOLIC_MAX);
}

export function auditAccessibility({ container }: RenderResult): string[] {
  const failures: string[] = [];

  function visit(element: Element, namedByAncestor = false, isTouchBlocked = false): void {
    const { props, type } = element;
    const isText = type === 'Text' || type === 'RCTText' || type === 'RCTVirtualText';
    const isTouchable = [props.onPress, props.onLongPress, props.onClick].some(handler => typeof handler === 'function')
      // O Switch do Android ignora o próprio pointerEvents; só uma View acima dele bloqueia o toque.
      || (type === 'RCTSwitch' && !isTouchBlocked);
    const label: string | undefined = props['aria-label'] ?? props.accessibilityLabel;
    const text = isText || isTouchable || props.accessible ? textOf(element).trim() : '';
    const description = label || props.testID || text || type;

    if (isTouchable && (!props.accessibilityRole || props.accessibilityRole === 'none' || props.role === 'presentation')) {
      failures.push(`${description}: falta accessibilityRole no alvo de toque`);
    }
    // Os ícones do Aferi são SVG. Uma ação sem texto visível precisa de um rótulo explícito.
    if (isTouchable && !text && !props.accessibilityLabel?.trim()) {
      failures.push(`${description}: falta accessibilityLabel na ação sem texto`);
    }
    if (isText || type === 'TextInput') {
      if (props.allowFontScaling === false) failures.push(`${description}: allowFontScaling desativado`);
      if (props.maxFontSizeMultiplier >= 1) failures.push(`${description}: maxFontSizeMultiplier limita a escala`);
    }

    const groupsText = Boolean(label) && (isText || isTouchable || props.accessible === true);
    if (!namedByAncestor && props.accessible !== false && !isHiddenFromAccessibility(element)) {
      const spoken = [label ?? text, props.accessibilityHint, props.accessibilityValue?.text];
      for (const value of spoken) {
        if (typeof value === 'string' && hasPressureWithSlash(value)) {
          failures.push(`Pressão anunciada com barra: ${value}`);
        }
      }
    }
    const blocksTouch = isTouchBlocked || (type === 'View' && props.pointerEvents === 'none');
    for (const child of childrenOf(element)) visit(child, namedByAncestor || groupsText, blocksTouch);
  }

  for (const element of childrenOf(container)) visit(element);
  return failures;
}
