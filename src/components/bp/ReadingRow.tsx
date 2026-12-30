import { useState } from 'react';
import { ActivityIndicator, Pressable, useWindowDimensions, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { ClockIcon, TrashIcon } from '@/components/ui/icons';
import { classifyBloodPressure } from '@/domain/bp-classification';
import { formatTime } from '@/lib/datetime';
import { formatSessionReadings, formatSessionReadingsForSpeech } from '@/lib/session-readings-format';
import { categoryColors, colors } from '@/theme/colors';
import { tokens } from '@/theme/tokens';
import { useColorScheme } from '@/theme/useColorScheme';
import type { Reading } from '@/types/models';

import { BpCategoryBadge, CATEGORY_LABEL } from './BpCategoryBadge';

/** Posição da linha dentro do grupo do dia — define quais cantos do "card" ela arredonda. */
export type ReadingRowPosition = 'first' | 'middle' | 'last' | 'only';

export interface ReadingRowProps {
  id: string;
  reading: Reading;
  hasPendingWrites: boolean;
  position?: ReadingRowPosition;
  /** Exclusão desta linha em voo — troca o badge por um indicador e desabilita o botão de
   *  excluir, para não dar para pedir uma segunda exclusão da mesma linha enquanto a primeira
   *  ainda não terminou. */
  isDeleting?: boolean;
  onRequestDelete: (id: string) => void;
  /** Toque no corpo da linha. Quem navega é a tela — este componente continua sem saber de rotas. */
  onRequestEdit: (id: string) => void;
}

const POSITION_CLASSNAME: Record<ReadingRowPosition, string> = {
  first: 'rounded-t-2xl border-t border-b',
  middle: 'border-b',
  last: 'rounded-b-2xl border-b',
  only: 'rounded-2xl border-y',
};

/** Recuo lateral do grupo, para a linha alinhar com o padding horizontal do resto da tela. */
const GROUP_HORIZONTAL_MARGIN = 16;

/** Cabe "200/130" na fonte padrão do sistema. */
const VALUE_MIN_WIDTH = 90;

/** Abaixo desta largura, em dp por tamanho de letra, o selo desce para baixo do valor, e o aviso ocupa uma linha a mais. */
const NARROW_WIDTH = 260;

export function ReadingRow({
  id,
  reading,
  hasPendingWrites,
  position = 'middle',
  isDeleting = false,
  onRequestDelete,
  onRequestEdit,
}: ReadingRowProps) {
  const scheme = useColorScheme();
  const palette = colors[scheme];
  const { width, fontScale } = useWindowDimensions();
  // Guarda a medição, e não um "sim": a lista reaproveita esta linha para outra.
  const [lastPendingId, setLastPendingId] = useState<string | null>(null);
  if (hasPendingWrites && lastPendingId !== id) setLastPendingId(id);
  const keepsPendingLine = lastPendingId === id && width / fontScale < NARROW_WIDTH;
  const category = classifyBloodPressure(reading.systolic, reading.diastolic);
  const categoryPalette = categoryColors[scheme][category];

  // "por", não "/" — leitor de tela deve anunciar "120 por 80", não "120 barra 80" (CLAUDE.md §4.7).
  const pulsePhrase = reading.pulse !== null ? `, pulso ${reading.pulse}` : '';
  const notePhrase = reading.note !== null && reading.note !== '' ? `, observação: ${reading.note}` : '';
  const sessionPhrase =
    reading.sessionReadings !== null
      ? `, média de 2 medições, ${formatSessionReadingsForSpeech(reading.sessionReadings)}`
      : '';
  const pendingPhrase = hasPendingWrites ? ', pendente de sincronização' : '';
  const deletingPhrase = isDeleting ? ', excluindo' : '';
  const accessibilityLabel = `${reading.systolic} por ${reading.diastolic}${pulsePhrase}, ${CATEGORY_LABEL[category].toLowerCase()}, medido às ${formatTime(reading.measuredAt)}${sessionPhrase}${notePhrase}${pendingPhrase}${deletingPhrase}`;

  function handleDeletePress(): void {
    onRequestDelete(id);
  }

  function handleEditPress(): void {
    onRequestEdit(id);
  }

  return (
    <View
      style={[isDeleting ? { opacity: tokens.opacity.deletingReading } : undefined, { marginHorizontal: GROUP_HORIZONTAL_MARGIN }]}
      className={[
        // overflow-hidden é o que faz a faixa lateral colorida acompanhar o canto arredondado
        // em vez de vazar para fora dele.
        'flex-row items-stretch overflow-hidden border-x border-light-border bg-light-surface dark:border-dark-border dark:bg-dark-surface',
        POSITION_CLASSNAME[position],
      ].join(' ')}
    >
      {/* Faixa lateral na cor da categoria: dá leitura de gravidade ao correr o olho pela
          lista, sem que a cor carregue sozinha a informação — o badge nomeia a categoria. */}
      <View style={{ width: 4, backgroundColor: categoryPalette.fg }} />

      <View className="flex-1 flex-row items-center gap-1 py-3.5 pl-4 pr-1">
        {/* `accessible` funde este bloco (e só ele) num nó só de acessibilidade — o botão de
            excluir abaixo fica DE FORA de propósito. Um View `accessible` "engole" os filhos:
            qualquer coisa tocável lá dentro deixaria de ser alcançável por TalkBack/VoiceOver
            como controle próprio, exatamente o problema que este componente está corrigindo.
            É também o alvo do toque para editar — e só ele: o botão de excluir, por estar fora,
            continua com o toque próprio, sem que um capture o do outro. O rótulo segue sendo a
            leitura da medição; o que ele passou a ser tocável vai na `accessibilityHint`, não
            grudado no rótulo, que já é longo. */}
        <Pressable
          accessible
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
          accessibilityHint="Toque para editar esta medição."
          accessibilityState={{ busy: isDeleting, disabled: isDeleting }}
          // Enquanto a exclusão desta linha está em voo, abrir a edição do documento que está
          // sendo apagado só levaria a uma tela de "medição não disponível".
          disabled={isDeleting}
          onPress={handleEditPress}
          // Caminho alternativo para quem prefere a rotor de ações do leitor de tela a navegar
          // até o botão persistente — mesma ação, mesmo handleDeletePress.
          accessibilityActions={[{ name: 'delete', label: 'Excluir medição' }]}
          onAccessibilityAction={(event) => {
            if (event.nativeEvent.actionName === 'delete') {
              handleDeletePress();
            }
          }}
          className="min-h-[50px] flex-1 flex-row flex-wrap items-center justify-between gap-x-3 gap-y-1"
        >
          {/* Largura mínima do valor: sem espaço ao lado dele, o selo desce em vez de cobri-lo. */}
          <View className="flex-1 gap-1" style={{ minWidth: VALUE_MIN_WIDTH * fontScale }}>
            <View className="flex-row flex-wrap items-baseline gap-x-1.5">
              <Text variant="sectionHeader" style={{ fontVariant: ['tabular-nums'] }}>
                {reading.systolic}/{reading.diastolic}
              </Text>
              <Text variant="caption">mmHg</Text>
            </View>

            {/* O pulso vai na linha do horário: ao lado de "mmHg", o selo da categoria o espremia. */}
            <View className="flex-row flex-wrap items-center gap-x-1.5">
              <ClockIcon size={13} color={palette.muted} strokeWidth={2} />
              <Text variant="caption">{formatTime(reading.measuredAt)}</Text>
              {reading.pulse !== null ? <Text variant="caption">· {reading.pulse} bpm</Text> : null}
            </View>
          </View>

          {isDeleting ? (
            <ActivityIndicator accessibilityLabel="Excluindo medição" color={palette.danger} />
          ) : (
            // O aviso cabe sob o selo, na altura do valor ao lado: quando some, logo depois de salvar, a lista não pula.
            // Sem o recuo de -2, no Android esta coluna passava da outra por 1 px.
            // Com pouca largura ele não cabe, e a linha dele continua ocupada.
            <View className="items-end">
              <BpCategoryBadge category={category} size="sm" />
              {hasPendingWrites || keepsPendingLine ? <Text variant="caption" className="-mt-0.5">{hasPendingWrites ? 'Pendente' : '\u00A0'}</Text> : null}
            </View>
          )}

          {/* Largura toda da linha, abaixo do selo: ao lado dele, a observação era cortada em poucas palavras. */}
          {reading.sessionReadings !== null ? (
            <Text variant="caption" className="w-full">
              Média de 2 medições: {formatSessionReadings(reading.sessionReadings)}
            </Text>
          ) : null}

          {reading.note !== null && reading.note !== '' ? (
            <Text variant="caption" className="w-full">
              {reading.note}
            </Text>
          ) : null}
        </Pressable>

        {/* Botão de excluir, sempre visível (CLAUDE.md §4.7). 48×48dp mínimo. */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Excluir medição de ${reading.systolic} por ${reading.diastolic}, às ${formatTime(reading.measuredAt)}`}
          accessibilityState={{ disabled: isDeleting }}
          disabled={isDeleting}
          onPress={handleDeletePress}
          className="h-12 w-12 items-center justify-center rounded-full"
        >
          <TrashIcon size={18} color={palette.muted} strokeWidth={2} />
        </Pressable>
      </View>
    </View>
  );
}
