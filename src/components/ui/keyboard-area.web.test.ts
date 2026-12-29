import { coveredBelow, isKeyboardOpen, visibleTop } from './keyboard-area.web';

/** O ambiente do Jest não tem DOM: uma janela de 844 px, com só `height` à vista a partir de `offsetTop`. */
function showing({ height, offsetTop = 0, scale = 1 }: { height: number; offsetTop?: number; scale?: number }) {
  (globalThis as { document?: unknown }).document = { documentElement: { clientHeight: 844 } };
  (window as { visualViewport?: unknown }).visualViewport = { height, offsetTop, scale };
}

afterEach(() => {
  delete (globalThis as { document?: unknown }).document;
  delete (window as { visualViewport?: unknown }).visualViewport;
});

it('mede quanto o teclado cobre', () => {
  showing({ height: 508 });
  expect(isKeyboardOpen()).toBe(true);
  expect(coveredBelow(844)).toBe(336);
  expect(coveredBelow(400)).toBe(0);
});

it('desconta o quanto o iPhone já deslocou a página para mostrar o campo', () => {
  showing({ height: 508, offsetTop: 120 });
  expect(coveredBelow(844)).toBe(216);
  expect(visibleTop()).toBe(120);
});

it.each([
  ['a barra de endereço', { height: 780 }],
  ['o zoom com os dedos', { height: 422, offsetTop: 200, scale: 2 }],
])('não confunde %s com um teclado', (_name, visible) => {
  showing(visible);
  expect(isKeyboardOpen()).toBe(false);
  expect(coveredBelow(844)).toBe(0);
  expect(visibleTop()).toBe(0);
});

it('sem suporte no navegador, nada muda', () => {
  expect(isKeyboardOpen()).toBe(false);
  expect(coveredBelow(844)).toBe(0);
});
