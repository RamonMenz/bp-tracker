// Geometria PURA do visor de câmera (sem DOM, sem React). Usada pela fotografia Web para encaixar o
// quadro da câmera no espaço útil da tela sem distorcer: a caixa exibida mantém EXATAMENTE a
// proporção do quadro (equivalente a object-fit: contain), então o vídeo pode continuar com
// object-fit 'fill' e a guia continua em percentuais do quadro. A correspondência guia → pixel do
// vídeo não depende do tamanho da caixa, só da proporção; é isso que os testes provam.

export interface Size {
  width: number;
  height: number;
}

export interface Rect extends Size {
  x: number;
  y: number;
}

/** Maior caixa com a proporção do quadro que cabe no espaço disponível (letterbox, sem corte). */
export function fitContain(space: Size, frame: Size): Size {
  if (space.width <= 0 || space.height <= 0 || frame.width <= 0 || frame.height <= 0) return { width: 0, height: 0 };
  const scale = Math.min(space.width / frame.width, space.height / frame.height);
  return { width: frame.width * scale, height: frame.height * scale };
}

/** Retângulo em pixels do quadro → posição CSS em percentuais da caixa exibida. */
export function rectToPercent(rect: Rect, frame: Size): { left: string; top: string; width: string; height: string } {
  const percent = (value: number, total: number) => `${(100 * value) / total}%`;
  return {
    left: percent(rect.x, frame.width),
    top: percent(rect.y, frame.height),
    width: percent(rect.width, frame.width),
    height: percent(rect.height, frame.height),
  };
}

/**
 * Inverso, para verificação: retângulo desenhado na caixa exibida (px da caixa) → pixels do quadro,
 * supondo object-fit 'fill' (o quadro inteiro esticado para a caixa).
 */
export function displayedToFrame(displayed: Rect, box: Size, frame: Size): Rect {
  const sx = frame.width / box.width;
  const sy = frame.height / box.height;
  return { x: displayed.x * sx, y: displayed.y * sy, width: displayed.width * sx, height: displayed.height * sy };
}
