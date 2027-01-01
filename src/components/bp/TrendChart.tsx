import { useState } from 'react';
import { ActivityIndicator, Pressable, Text as ChartLabel, useWindowDimensions, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Text } from '@/components/ui/Text';
import { TrendingUpIcon } from '@/components/ui/icons';
import { spokenAsLabel } from '@/components/ui/web-semantics';
import type { PeriodAverage, TrendDay, TrendWindow } from '@/features/readings/useReadingsTrend';
// react-native-gifted-charts, não victory-native: para uma linha dupla simples (sistólica +
// diastólica) ela pede só SVG + gradiente (ambos padrão em projeto Expo, via expo-linear-gradient
// + react-native-svg). victory-native (XL) exige @shopify/react-native-skia como peer — um runtime
// gráfico nativo bem mais pesado para o que este gráfico precisa fazer.
import { useTrendLineChart } from '@/features/readings/useTrendLineChart';
import { colors } from '@/theme/colors';
import { useColorScheme } from '@/theme/useColorScheme';

export interface TrendChartProps {
  /** Um item por dia do período, também os sem medição; vazio se não houver nenhuma. */
  trend7d: TrendDay[];
  trend30d: TrendDay[];
  average7d: PeriodAverage | null;
  average30d: PeriodAverage | null;
  isLoading: boolean;
}

const WINDOW_OPTIONS: readonly { value: TrendWindow; label: string }[] = [
  { value: 7, label: '7 dias' },
  { value: 30, label: '30 dias' },
];

const CHART_HEIGHT = 170;

/** Largura reservada aos rótulos do eixo Y, na fonte padrão: estreita demais, 220 aparece como 22. */
const Y_AXIS_LABEL_WIDTH = 38;

/** Folga nas pontas da série, para o primeiro e o último ponto não colarem nos eixos. */
const EDGE_SPACING = 20;

/** Espaço que um rótulo "25/12" precisa no eixo X, com folga, na fonte padrão do sistema. */
const X_LABEL_WIDTH = 36;

const X_LABEL_FONT_SIZE = 12;

/** Altura de um rótulo do eixo X, na fonte padrão (a do gifted-charts). */
const X_LABEL_HEIGHT = 18;

/** O que o gifted-charts soma à altura pedida, na fonte padrão: folga no topo e rótulos do eixo X. */
const CHART_EXTRA_HEIGHT = 32;

const SECTION_COUNT = 4;
/** Comprimento do traço e do espaço, na linha e na legenda. */
const DIASTOLIC_DASH = [6, 3];

/**
 * Faixa do eixo Y colada nos dados, com uma folga de 10 mmHg de cada lado arredondada na dezena.
 *
 * Sem isto o eixo começa em 0 e uma série que vive entre 76 e 160 fica espremida na metade de
 * cima do gráfico, com a metade de baixo vazia — a variação, que é a única coisa que o gráfico
 * existe para mostrar, vira uma linha quase reta.
 */
function computeAxisRange(points: TrendDay[]): { yAxisOffset: number; maxValue: number } {
  const values = points
    .flatMap((point) => [point.averageSystolic, point.averageDiastolic])
    .filter((value) => value !== null);

  if (values.length === 0) {
    return { yAxisOffset: 0, maxValue: 200 };
  }

  const yAxisOffset = Math.max(0, Math.floor((Math.min(...values) - 10) / 10) * 10);
  const top = Math.ceil((Math.max(...values) + 10) / 10) * 10;

  // A faixa é esticada até um múltiplo de (10 × nº de seções) para que cada divisão caia numa
  // dezena inteira. Sem isso o eixo sai com rótulos como 87 e 142, que num app clínico parecem
  // valor de medição e não marcação de escala.
  const step = Math.max(10, Math.ceil((top - yAxisOffset) / SECTION_COUNT / 10) * 10);

  return { yAxisOffset, maxValue: yAxisOffset + step * SECTION_COUNT };
}

export function TrendChart({ trend7d, trend30d, average7d, average30d, isLoading }: TrendChartProps) {
  const [window, setWindow] = useState<TrendWindow>(7);
  const [plotWidth, setPlotWidth] = useState(0);
  const [sampleLabelWidth, setSampleLabelWidth] = useState(0);
  const { LineChart, hasFailed, retry } = useTrendLineChart();
  const scheme = useColorScheme();
  const palette = colors[scheme];
  // O gráfico reserva espaço fixo para os rótulos, que crescem com a fonte do sistema.
  const labelScale = Math.max(1, useWindowDimensions().fontScale);
  // Com o espaçamento entre letras aumentado, uma data passa do reservado, e o gráfico a cortaria.
  const xLabelWidth = Math.max(X_LABEL_WIDTH * labelScale, Math.ceil(sampleLabelWidth) + 1);
  const yLabelWidth = Y_AXIS_LABEL_WIDTH * labelScale;
  const labelsExtraHeight = X_LABEL_HEIGHT * (labelScale - 1);
  // Reservada desde o começo: senão a lista abaixo pula quando o gráfico aparece, e o toque cai em outro lugar.
  const reservedHeight = CHART_HEIGHT + CHART_EXTRA_HEIGHT + labelsExtraHeight;
  const edgeSpacing = Math.max(EDGE_SPACING, xLabelWidth / 2);

  const points = window === 7 ? trend7d : trend30d;
  const periodAverage = window === 7 ? average7d : average30d;
  const accessibilityLabel = `Tendência de pressão dos últimos ${window} dias`;
  const { yAxisOffset, maxValue } = computeAxisRange(points);

  // A largura total que o gifted-charts desenha é
  // `yAxisLabelWidth + initialSpacing + spacing × (n-1) + endSpacing`. Não existe prop de largura
  // que ele respeite — passar `width` faz ele recalcular o spacing sozinho e vazar do card. O
  // controle real é resolver essa conta para `spacing`.
  const pointSpacing =
    points.length > 1
      ? Math.max(1, (plotWidth - yLabelWidth - edgeSpacing * 2) / (points.length - 1))
      : 0;

  // Só cabem todos os dias em tela larga. Pula rótulos em passo fixo, a partir do dia mais recente,
  // que assim aparece sempre; o gráfico daria a cada um a largura de um ponto, cortando "25/12" em "2.".
  const xLabelStep = pointSpacing > 0 ? Math.ceil(xLabelWidth / pointSpacing) : 1;
  const xLabelFor = (index: number) => ((points.length - 1 - index) % xLabelStep === 0 ? points[index].label : '');

  return (
    <Card className="gap-3">
      <SectionHeader title="Tendência" icon={TrendingUpIcon} />

      {/* Segmentado em linha própria, e não ao lado do título: os 48dp de alvo mínimo
          (CLAUDE.md §4.7) não cabem na régua do cabeçalho sem espremer o texto. */}
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel="Período do gráfico"
        className="flex-row gap-1 rounded-2xl bg-light-bg p-1 dark:bg-dark-bg"
      >
        {WINDOW_OPTIONS.map((option) => {
          const isSelected = option.value === window;

          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityState={{ checked: isSelected }}
              // O react-native-web ignora accessibilityState: sem o aria-*, a Web não anuncia o estado.
              aria-checked={isSelected}
              accessibilityLabel={`Ver tendência dos últimos ${option.label}`}
              onPress={() => setWindow(option.value)}
              className={[
                'min-h-[48px] flex-1 items-center justify-center rounded-xl',
                isSelected ? 'bg-light-surface dark:bg-dark-surface' : 'bg-transparent',
              ].join(' ')}
              style={isSelected ? { borderWidth: 1, borderColor: palette.controlBorder } : undefined}
            >
              <Text
                variant="body"
                color={isSelected ? palette.primary : palette.muted}
                style={{ fontWeight: isSelected ? '700' : '500' }}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {!isLoading && periodAverage !== null ? <PeriodAverageLine average={periodAverage} days={window} /> : null}

      {isLoading || (points.length > 0 && LineChart === null && !hasFailed) ? (
        <View style={{ height: reservedHeight }} className="items-center justify-center">
          <ActivityIndicator accessibilityLabel="Carregando tendência" color={palette.primary} />
        </View>
      ) : points.length === 0 ? (
        <View style={{ height: CHART_HEIGHT }} className="items-center justify-center px-4">
          <Text variant="body" className="text-center">
            Sem medições suficientes nesse período para mostrar a tendência.
          </Text>
        </View>
      ) : LineChart === null ? (
        <View style={{ minHeight: CHART_HEIGHT }} className="items-center justify-center gap-3 px-4">
          <Text variant="body" className="text-center" accessibilityLiveRegion="polite">
            O gráfico não carregou. Suas medições continuam na lista abaixo.
          </Text>
          <Button label="Tentar novamente" variant="secondary" onPress={retry} />
        </View>
      ) : (
        <View
          // Sem chave própria, o React reaproveita a View de "carregando", e o react-native-web só mede a
          // largura de quem já nasce com onLayout: o gráfico ficava em branco.
          key="grafico"
          accessible
          accessibilityLabel={accessibilityLabel}
          accessibilityRole="image"
          // `width: '100%'` + `overflow: hidden` são o que tornam esta medição confiável: sem
          // eles a View é dimensionada PELO gráfico, e como o spacing é calculado a partir da
          // medição, cada render realimentava uma largura maior até estabilizar vazando do card.
          // Com a largura presa à do pai, o onLayout devolve sempre a área útil real.
          style={{ width: '100%', overflow: 'hidden' }}
          onLayout={(event) => setPlotWidth(event.nativeEvent.layout.width)}
        >
          {/* Uma data invisível, só para saber a largura que as do eixo X ocupam neste aparelho. */}
          <ChartLabel
            aria-hidden
            style={{ position: 'absolute', opacity: 0, fontSize: X_LABEL_FONT_SIZE }}
            onLayout={(event) => setSampleLabelWidth(event.nativeEvent.layout.width)}
          >
            28/08
          </ChartLabel>
          {plotWidth > 0 ? (
            <LineChart
              data={points.map((point, index) => ({ value: point.averageSystolic ?? undefined, label: xLabelFor(index) }))}
              data2={points.map((point) => ({ value: point.averageDiastolic ?? undefined }))}
              // Liga os dias medidos por cima dos sem medição, mas não passa do primeiro nem do último.
              extrapolateMissingValues={false}
              spacing={pointSpacing}
              yAxisOffset={yAxisOffset}
              maxValue={maxValue - yAxisOffset}
              noOfSections={SECTION_COUNT}
              yAxisLabelWidth={yLabelWidth}
              formatYLabel={(label) => String(Math.round(Number(label)))}
              xAxisLabelsHeight={X_LABEL_HEIGHT * labelScale}
              labelsExtraHeight={labelsExtraHeight}
              color={palette.primary}
              color2={palette.muted}
              thickness={2.5}
              thickness2={2.5}
              dataPointsRadius={3.5}
              dataPointsColor={palette.primary}
              dataPointsColor2={palette.muted}
              // Traço diferente, além da cor, como no PDF. As linhas são retas porque a curva passava dos
              // pontos e mostrava pressões que ninguém mediu.
              strokeDashArray2={DIASTOLIC_DASH}
              rulesColor={palette.border}
              rulesType="dashed"
              xAxisColor={palette.border}
              yAxisColor={palette.border}
              yAxisTextStyle={{ color: palette.muted, fontSize: 12 }}
              xAxisLabelTextStyle={{
                color: palette.muted, fontSize: X_LABEL_FONT_SIZE,
                // `maxWidth` também: na Web, o Text se limita por padrão à largura do pai (a de um ponto).
                width: xLabelWidth, maxWidth: xLabelWidth, marginLeft: (pointSpacing - xLabelWidth) / 2,
              }}
              height={CHART_HEIGHT}
              initialSpacing={edgeSpacing}
              endSpacing={edgeSpacing}
            />
          ) : (
            <View style={{ height: reservedHeight }} />
          )}
        </View>
      )}

      <View className="flex-row flex-wrap gap-x-5">
        <LegendItem color={palette.primary} label="Sistólica" />
        <LegendItem color={palette.muted} label="Diastólica" isDashed />
      </View>
    </Card>
  );
}

interface PeriodAverageLineProps {
  average: PeriodAverage;
  days: TrendWindow;
}

/** O gráfico é uma imagem: para quem usa leitor de tela, estes são os números do período. */
function PeriodAverageLine({ average, days }: PeriodAverageLineProps) {
  const count = `${average.readingCount} ${average.readingCount === 1 ? 'medição' : 'medições'}`;

  return (
    <View
      accessible
      {...spokenAsLabel()}
      accessibilityLabel={`Média dos últimos ${days} dias: ${average.systolic} por ${average.diastolic} milímetros de mercúrio, ${count}`}
    >
      <Text variant="body">
        Média do período:{' '}
        <Text variant="body" style={{ fontWeight: '700', fontVariant: ['tabular-nums'] }}>
          {average.systolic}/{average.diastolic} mmHg
        </Text>
      </Text>
      <Text variant="caption">{count}</Text>
    </View>
  );
}

interface LegendItemProps {
  color: string;
  label: string;
  isDashed?: boolean;
}

function LegendItem({ color, label, isDashed = false }: LegendItemProps) {
  const [dash, gap] = DIASTOLIC_DASH;
  return (
    // As cores do gráfico não mudam no alto contraste do sistema; as da legenda precisam acompanhá-las.
    <View className="flex-row items-center gap-2">
      {isDashed ? (
        <View className="flex-row web:forced-color-adjust-none" style={{ gap }}>
          <View style={{ width: dash, height: 3, backgroundColor: color }} />
          <View style={{ width: dash, height: 3, backgroundColor: color }} />
        </View>
      ) : (
        <View className="web:forced-color-adjust-none" style={{ width: 15, height: 3, borderRadius: 2, backgroundColor: color }} />
      )}
      <Text variant="caption">{label}</Text>
    </View>
  );
}
