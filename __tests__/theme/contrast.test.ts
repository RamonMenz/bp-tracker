import { cameraColors, categoryColors, type ColorScheme } from '@/theme/colors';
import { tokens } from '@/theme/tokens';

const NORMAL_TEXT = 4.5;
const LARGE_TEXT = 3;
const NON_TEXT = 3;
const DECORATIVE_BORDER_EXEMPTIONS = [
  'cards e divisórias usam border com contraste abaixo de 3:1 porque não identificam controles; texto, espaçamento e estrutura identificam essas regiões.',
  'bordas de selos de classificação acompanham o fundo tingido. O texto fg e o rótulo identificam a categoria.',
] as const;

type Rgb = readonly number[];

function rgb(hex: string): Rgb {
  return [1, 3, 5].map((index) => Number.parseInt(hex.slice(index, index + 2), 16));
}

function composite(foreground: Rgb, background: Rgb, opacity: number): Rgb {
  return foreground.map((channel, index) => channel * opacity + background[index] * (1 - opacity));
}

function rgbaOver(color: string, background: string): Rgb {
  const [red, green, blue, opacity] = color.slice(5, -1).split(',').map(Number);
  return composite([red, green, blue], rgb(background), opacity);
}

function luminance(color: Rgb): number {
  // Luminância relativa WCAG 2.2 para sRGB.
  const [red, green, blue] = color.map((channel) => {
    const srgb = channel / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(foreground: Rgb, background: Rgb): number {
  const a = luminance(foreground);
  const b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

interface ContrastCase {
  name: string;
  ratio: number;
  minimum: number;
}

const cases: ContrastCase[] = [];

function add(name: string, foreground: string | Rgb, background: string | Rgb, minimum: number) {
  const fg = typeof foreground === 'string' ? rgb(foreground) : foreground;
  const bg = typeof background === 'string' ? rgb(background) : background;
  cases.push({ name, ratio: contrast(fg, bg), minimum });
}

const schemes: readonly ColorScheme[] = ['light', 'dark'];
const surfaces = ['bg', 'surface'] as const;

for (const scheme of schemes) {
  const palette = tokens.colors[scheme];
  const themed = (
    name: string,
    foreground: string | Rgb,
    background: string | Rgb,
    minimum: number,
  ) => add(`${scheme} · ${name}`, foreground, background, minimum);

  // Screen/Card, campos, abas, botões sem preenchimento, avisos e gráfico.
  for (const surface of surfaces) {
    const background = palette[surface];
    themed(`text / ${surface}`, palette.text, background, NORMAL_TEXT);
    themed(`text grande / ${surface}`, palette.text, background, LARGE_TEXT);
    themed(`muted / ${surface}`, palette.muted, background, NORMAL_TEXT);
    themed(`ícone ou traço muted / ${surface}`, palette.muted, background, NON_TEXT);
    themed(`texto primary / ${surface}`, palette.primary, background, NORMAL_TEXT);
    themed(`ícone, foco ou controle primary / ${surface}`, palette.primary, background, NON_TEXT);
    themed(`texto danger / ${surface}`, palette.danger, background, NORMAL_TEXT);
    themed(`borda de erro ou ícone danger / ${surface}`, palette.danger, background, NON_TEXT);
    themed(`borda decorativa / ${surface} (isenta)`, palette.border, background, 0);
    themed(`borda de controle / ${surface}`, palette.controlBorder, background, NON_TEXT);
  }

  // Seletor de tema, filtros de exportação, consentimento, aviso de PDF e ícones de seção.
  themed('text / primaryTint', palette.text, palette.primaryTint, NORMAL_TEXT);
  themed('muted / primaryTint', palette.muted, palette.primaryTint, NORMAL_TEXT);
  themed('ícone ou borda text / primaryTint', palette.text, palette.primaryTint, NON_TEXT);
  themed('texto primary / primaryTint', palette.primary, palette.primaryTint, NORMAL_TEXT);
  themed('ícone ou borda primary / primaryTint', palette.primary, palette.primaryTint, NON_TEXT);
  themed('texto success / surface', palette.success, palette.surface, NORMAL_TEXT);
  themed('ícone ou borda success / surface', palette.success, palette.surface, NON_TEXT);
  themed('borda success / bg', palette.success, palette.bg, NON_TEXT);

  // A primária usa texto branco no claro e primaryFg escuro no tema escuro.
  themed('primaryFg / primary (botão)', palette.primaryFg, palette.primary, NORMAL_TEXT);
  themed('dangerFg / danger (botão)', palette.dangerFg, palette.danger, NORMAL_TEXT);
  themed('disabledFg / disabledBg (texto)', palette.disabledFg, palette.disabledBg, NORMAL_TEXT);
  themed('disabledFg / disabledBg (indicador)', palette.disabledFg, palette.disabledBg, NON_TEXT);
  themed('switchThumb / switchTrackOn', palette.switchThumb, palette.switchTrackOn, NON_TEXT);
  // No Android, a bolinha passa da faixa e cai sobre o fundo. No claro, quem a separa dele é a sombra.
  if (scheme === 'dark') {
    for (const surface of surfaces) themed(`switchThumb / ${surface}`, palette.switchThumb, palette[surface], NON_TEXT);
  }
  for (const surface of surfaces) themed(`switchTrackOn / ${surface}`, palette.switchTrackOn, palette[surface], NON_TEXT);
  themed('switchThumb / controlBorder', palette.switchThumb, palette.controlBorder, NON_TEXT);

  themed('numberPlaceholder / surface (texto grande)', palette.numberPlaceholder, palette.surface, LARGE_TEXT);
  themed('text / numberSelection (texto grande)', palette.text, palette.numberSelection, LARGE_TEXT);
  themed('numberSelection / surface (realce)', palette.numberSelection, palette.surface, NON_TEXT);

  // O React Native aplica a opacidade ao grupo: cada cor visível se mistura com o fundo externo.
  for (const surface of surfaces) {
    const canvas = rgb(palette[surface]);
    const pressed = (color: string) => composite(rgb(color), canvas, tokens.opacity.pressedButton);
    themed(`primaryFg / primary pressionado sobre ${surface}`, pressed(palette.primaryFg), pressed(palette.primary), NORMAL_TEXT);
    themed(`primary pressionado / ${surface}`, pressed(palette.primary), canvas, NON_TEXT);
    themed(`dangerFg / danger pressionado sobre ${surface}`, pressed(palette.dangerFg), pressed(palette.danger), NORMAL_TEXT);
    themed(`danger pressionado / ${surface}`, pressed(palette.danger), canvas, NON_TEXT);
    themed(`text / surface pressionado sobre ${surface}`, pressed(palette.text), pressed(palette.surface), NORMAL_TEXT);
    themed(`borda decorativa de botão secundário pressionado / ${surface} (isenta)`, pressed(palette.border), canvas, 0);
    themed(`borda decorativa secundária / preenchimento pressionado sobre ${surface} (isenta)`, pressed(palette.border), pressed(palette.surface), 0);
    themed(`texto ghost pressionado / ${surface}`, pressed(palette.primary), canvas, NORMAL_TEXT);
    themed(`texto destructiveOutline pressionado / ${surface}`, pressed(palette.danger), canvas, NORMAL_TEXT);
  }

  const deleting = (color: string) => composite(rgb(color), rgb(palette.bg), tokens.opacity.deletingReading);
  themed('text / surface durante exclusão', deleting(palette.text), deleting(palette.surface), NORMAL_TEXT);
  themed('muted / surface durante exclusão', deleting(palette.muted), deleting(palette.surface), NORMAL_TEXT);
  themed('indicador danger / surface durante exclusão', deleting(palette.danger), deleting(palette.surface), NON_TEXT);
  themed('borda decorativa / surface durante exclusão (isenta)', deleting(palette.border), deleting(palette.surface), 0);
  themed('borda decorativa durante exclusão / bg (isenta)', deleting(palette.border), palette.bg, 0);
  themed('controlBorder / surface durante exclusão', deleting(palette.controlBorder), deleting(palette.surface), NON_TEXT);

  for (const [category, { fg, tint, border }] of Object.entries(categoryColors[scheme])) {
    themed(`${category}: texto / tint`, fg, tint, NORMAL_TEXT);
    themed(`${category}: ponto / tint`, fg, tint, NON_TEXT);
    themed(`${category}: borda de selo / tint (isenta)`, border, tint, 0);
    for (const surface of surfaces) {
      themed(`${category}: fg / ${surface}`, fg, palette[surface], NORMAL_TEXT);
      themed(`${category}: borda de selo / ${surface} (isenta)`, border, palette[surface], 0);
    }
    themed(`${category}: faixa / surface durante exclusão`, deleting(fg), deleting(palette.surface), NON_TEXT);
  }
}

const { fg, bg, muted, guide, shutterDisabled, cancelBorder, hintBg, guideInset } = cameraColors;
add('câmera · texto / fundo', fg, bg, NORMAL_TEXT);
add('câmera · texto secundário / fundo', muted, bg, NORMAL_TEXT);
add('câmera · ícone branco ou obturador pronto / fundo', fg, bg, NON_TEXT);
add('câmera · borda da luz de apoio / fundo', muted, bg, NON_TEXT);
add('câmera · borda de cancelar / fundo', rgbaOver(cancelBorder, bg), bg, NON_TEXT);
add('câmera · foco da luz de apoio / fundo', guide, bg, NON_TEXT);
add('câmera · obturador desabilitado / fundo', shutterDisabled, bg, NON_TEXT);
add('câmera · indicador / obturador desabilitado', fg, shutterDisabled, NON_TEXT);
// Branco é o pixel mais claro possível sob a camada escura da dica e do contorno interno da guia.
add('câmera · dica sobre o vídeo (pior caso)', fg, rgbaOver(hintBg, '#FFFFFF'), NORMAL_TEXT);
add('câmera · guia / contorno interno sobre o vídeo (pior caso)', guide, rgbaOver(guideInset, '#FFFFFF'), NON_TEXT);

test.each(cases)('$name ≥ $minimum:1', ({ ratio, minimum }) => {
  expect(ratio).toBeGreaterThanOrEqual(minimum);
});

test('documenta bordas decorativas isentas do mínimo WCAG 1.4.11', () => {
  expect(DECORATIVE_BORDER_EXEMPTIONS).toHaveLength(2);
});
