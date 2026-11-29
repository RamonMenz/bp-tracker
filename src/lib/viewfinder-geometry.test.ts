// Prova que o novo enquadramento do visor (caixa "contain" na altura útil da tela) lê EXATAMENTE a
// mesma região do quadro que o enquadramento anterior (largura 100% do cartão com aspectRatio do
// stream), em retrato e paisagem e nos dois modelos. A região lida é guideRect em pixels do quadro;
// a desenhada é a guia em percentuais sobre a caixa exibida com object-fit 'fill'.
import { guideRect, PHOTO_DEVICES } from '@/services/recognition/web-photo-hseg.web';

import { displayedToFrame, fitContain, rectToPercent, type Rect, type Size } from './viewfinder-geometry';

const FRAMES: [string, Size][] = [['retrato', { width: 720, height: 1280 }], ['paisagem', { width: 1280, height: 720 }]];
// Espaço útil do visor (CSS px) em telas de celular, tablet e desktop, nas duas orientações.
const SPACES: Size[] = [
  { width: 360, height: 470 }, { width: 390, height: 680 }, { width: 412, height: 750 },
  { width: 500, height: 360 }, { width: 760, height: 412 }, { width: 768, height: 860 }, { width: 1280, height: 640 },
];
const CARD_WIDTHS = [328, 358, 380, 736];

/** Guia desenhada (percentuais) aplicada a uma caixa exibida → região correspondente em pixels do quadro. */
function drawnRegion(box: Size, frame: Size, guide: Rect): Rect {
  const css = rectToPercent(guide, frame);
  const fraction = (value: string) => Number.parseFloat(value) / 100;
  const displayed = {
    x: fraction(css.left) * box.width, y: fraction(css.top) * box.height,
    width: fraction(css.width) * box.width, height: fraction(css.height) * box.height,
  };
  return displayedToFrame(displayed, box, frame);
}

function expectSameRect(actual: Rect, expected: Rect) {
  for (const key of ['x', 'y', 'width', 'height'] as const) expect(actual[key]).toBeCloseTo(expected[key], 6);
}

describe.each(FRAMES)('quadro em %s', (_orientation, frame) => {
  it.each(PHOTO_DEVICES.map(device => device.id))('a caixa ajustada mantém a proporção do quadro (%s)', () => {
    for (const space of SPACES) {
      const box = fitContain(space, frame);
      expect(box.width / box.height).toBeCloseTo(frame.width / frame.height, 9);
      expect(box.width).toBeLessThanOrEqual(space.width + 1e-9);
      expect(box.height).toBeLessThanOrEqual(space.height + 1e-9);
      // Encosta em pelo menos uma das bordas: o maior visor possível, sem corte.
      expect(Math.max(box.width / space.width, box.height / space.height)).toBeCloseTo(1, 9);
    }
  });

  it.each(PHOTO_DEVICES.map(device => device.id))('a guia desenhada corresponde à região lida, antes e depois (%s)', device => {
    const read = guideRect(frame.width, frame.height, device);
    // Antes: largura do cartão, altura pela proporção do stream.
    for (const width of CARD_WIDTHS) expectSameRect(drawnRegion({ width, height: width * frame.height / frame.width }, frame, read), read);
    // Depois: caixa "contain" no espaço útil do visor.
    for (const space of SPACES) expectSameRect(drawnRegion(fitContain(space, frame), frame, read), read);
  });
});

it('espaço ou quadro sem medida resulta em caixa vazia, sem divisão por zero', () => {
  expect(fitContain({ width: 0, height: 500 }, { width: 720, height: 1280 })).toEqual({ width: 0, height: 0 });
  expect(fitContain({ width: 390, height: 500 }, { width: 0, height: 0 })).toEqual({ width: 0, height: 0 });
});
