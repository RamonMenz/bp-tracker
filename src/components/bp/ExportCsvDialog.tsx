import { useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';

import { AppModal } from '@/components/ui/AppModal';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DateTimeField } from '@/components/ui/DateTimeField';
import { DialogBackdrop } from '@/components/ui/DialogBackdrop';
import { InlineFeedback } from '@/components/ui/InlineFeedback';
import { Text } from '@/components/ui/Text';
import { CalendarDaysIcon } from '@/components/ui/icons';
import { endOfDay, formatShortDate, startOfDay } from '@/lib/datetime';
import { colors } from '@/theme/colors';
import { useColorScheme } from '@/theme/useColorScheme';

export interface ExportCsvDialogProps {
  visible: boolean;
  isExporting: boolean;
  /** Mensagem amigável já traduzida (useExportCsv.error) — nunca error.message cru (CLAUDE.md §4.3). */
  error: string | null;
  onExport: (range?: { start: Date; end: Date }) => void;
  onCancel: () => void;
}

type Shortcut = 'last7' | 'last30' | 'all' | 'custom';

interface ShortcutOption {
  value: Shortcut;
  label: string;
}

/** Dois por linha, não um segmentado de quatro numa régua só: "Personalizado" e "Últimos 30 dias"
 *  não cabem lado a lado com o texto ampliado que o app nunca desativa (CLAUDE.md §4.7). */
const SHORTCUT_ROWS: readonly ShortcutOption[][] = [
  [
    { value: 'last7', label: 'Últimos 7 dias' },
    { value: 'last30', label: 'Últimos 30 dias' },
  ],
  [
    { value: 'all', label: 'Tudo' },
    { value: 'custom', label: 'Personalizado' },
  ],
];

/** Largura de uma data com ícone na fonte padrão: com letra grande, os dois campos vão um abaixo do outro. */
const DATE_FIELD_WIDTH = 132;

const DAY_MS = 24 * 60 * 60 * 1000;

const INVALID_CUSTOM_RANGE_MESSAGE = 'A data de fim deve ser igual ou posterior à de início.';

/**
 * Pop-up de escolha do período a exportar, no molde de `ConfirmDialog` — Card dentro de um Modal
 * transparente, mesmo scrim, mesmo `onRequestClose` para o botão físico "voltar" do Android.
 *
 * Componente burro (CLAUDE.md §3.4): guarda só o rascunho da própria escolha (atalho selecionado,
 * datas do range personalizado). Não decide o que `onExport`/`onCancel` fazem depois — quem monta
 * decide se fecha o diálogo, quando chamar `exportCsv`, etc.
 */
export function ExportCsvDialog({ visible, isExporting, error, onExport, onCancel }: ExportCsvDialogProps) {
  const scheme = useColorScheme();
  const palette = colors[scheme];
  const { fontScale } = useWindowDimensions();

  const [shortcut, setShortcut] = useState<Shortcut>('all');
  // Sem escolha, "hoje" é o dia em que o pop-up está aberto: ele fica montado, fechado, por dias.
  const [chosenStart, setCustomStart] = useState<Date | null>(null);
  const [chosenEnd, setCustomEnd] = useState<Date | null>(null);
  const customStart = chosenStart ?? new Date();
  const customEnd = chosenEnd ?? new Date();
  const [isStartPickerOpen, setIsStartPickerOpen] = useState(false);
  const [isEndPickerOpen, setIsEndPickerOpen] = useState(false);

  const isCustom = shortcut === 'custom';
  const isCustomRangeInverted = isCustom && endOfDay(customEnd) < startOfDay(customStart);
  const canExport = !isCustomRangeInverted;

  function computeRange(): { start: Date; end: Date } | undefined {
    if (shortcut === 'all') {
      return undefined;
    }

    if (shortcut === 'custom') {
      // O seletor do Android devolve o dia com a hora atual; o período é de dias inteiros.
      return { start: startOfDay(customStart), end: endOfDay(customEnd) };
    }

    const days = shortcut === 'last7' ? 7 : 30;
    return { start: new Date(Date.now() - days * DAY_MS), end: new Date() };
  }

  function handleExport(): void {
    onExport(computeRange());
  }

  return (
    <AppModal
      visible={visible}
      aria-label="Período da exportação"
      transparent
      animationType="fade"
      // Botão físico "voltar" do Android: sem isto o pop-up vira uma armadilha na única
      // plataforma nativa do app.
      onRequestClose={onCancel}
    >
      <DialogBackdrop>
        <Card accessibilityViewIsModal elevation="flat" className="w-full max-w-[420px]" style={{ maxHeight: '92%' }}>
          {/* Com zoom ou fonte ampliada o conteúdo passa da altura da tela: sem rolagem, "Cancelar"
              ficaria fora de alcance (CLAUDE.md §4.7). */}
          <ScrollView contentContainerStyle={{ gap: 16 }}>
            {/* Não repete o rótulo "Exportar CSV" do botão que abre este pop-up — evitar dois nós
                de texto iguais na árvore ao mesmo tempo (um deles some ao fechar, mas os dois
                coexistem enquanto o diálogo está aberto). */}
            <Text variant="sectionHeader" accessibilityRole="header">Período da exportação</Text>

            {/* radiogroup/radio, não um grupo de botões soltos: as quatro opções são mutuamente
                exclusivas — mesmo padrão de semântica do seletor de tema em Ajustes. O visual
                (fundo/borda conforme selecionado) é o dos botões segmentados de TrendChart.tsx. */}
            <View className="gap-2" accessibilityRole="radiogroup" accessibilityLabel="Período">
              {SHORTCUT_ROWS.map((row) => (
                <View key={row.map((option) => option.value).join('-')} className="flex-row flex-wrap gap-2">
                  {row.map((option) => {
                    const isSelected = option.value === shortcut;

                    return (
                      <Pressable
                        key={option.value}
                        accessibilityRole="radio"
                        accessibilityLabel={option.label}
                        accessibilityState={{ checked: isSelected, selected: isSelected }}
                        // O react-native-web ignora accessibilityState (mesmo ajuste do diálogo de PDF).
                        aria-checked={isSelected}
                        onPress={() => setShortcut(option.value)}
                        className="min-h-[48px] min-w-[48px] max-w-full grow items-center justify-center rounded-2xl border px-2"
                        style={{
                          backgroundColor: isSelected ? palette.primaryTint : palette.bg,
                          borderColor: isSelected ? palette.primary : palette.controlBorder,
                        }}
                      >
                        <Text
                          variant="body"
                          className="max-w-full text-center"
                          color={isSelected ? palette.primary : palette.muted}
                          style={{ fontWeight: isSelected ? '700' : '500' }}
                        >
                          {option.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ))}
            </View>

            {isCustom ? (
              <View className="gap-2">
                <View className="flex-row flex-wrap items-start gap-3">
                  <View className="min-w-[48px] shrink grow gap-1.5" style={{ flexBasis: DATE_FIELD_WIDTH * fontScale }}>
                    <Text variant="label">Início</Text>
                    <View>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Início do período: ${formatShortDate(customStart)}. Toque para editar.`}
                        onPress={() => setIsStartPickerOpen(true)}
                        className="min-h-[48px] flex-row items-center justify-center gap-2 rounded-2xl border border-light-controlBorder px-3 dark:border-dark-controlBorder"
                      >
                        <CalendarDaysIcon size={16} color={palette.muted} strokeWidth={2} />
                        <Text variant="body">{formatShortDate(customStart)}</Text>
                      </Pressable>
                      {isStartPickerOpen ? (
                        <DateTimeField
                          value={customStart}
                          mode="date"
                          maximumDate={new Date()}
                          accessibilityLabel="Início do período"
                          onChange={setCustomStart}
                          onClose={() => setIsStartPickerOpen(false)}
                        />
                      ) : null}
                    </View>
                  </View>

                  <View className="min-w-[48px] shrink grow gap-1.5" style={{ flexBasis: DATE_FIELD_WIDTH * fontScale }}>
                    <Text variant="label">Fim</Text>
                    <View>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Fim do período: ${formatShortDate(customEnd)}. Toque para editar.`}
                        onPress={() => setIsEndPickerOpen(true)}
                        className="min-h-[48px] flex-row items-center justify-center gap-2 rounded-2xl border border-light-controlBorder px-3 dark:border-dark-controlBorder"
                      >
                        <CalendarDaysIcon size={16} color={palette.muted} strokeWidth={2} />
                        <Text variant="body">{formatShortDate(customEnd)}</Text>
                      </Pressable>
                      {isEndPickerOpen ? (
                        <DateTimeField
                          value={customEnd}
                          mode="date"
                          // Nunca depois de hoje — não faz sentido exportar até uma data que ainda não chegou.
                          maximumDate={new Date()}
                          accessibilityLabel="Fim do período"
                          onChange={setCustomEnd}
                          onClose={() => setIsEndPickerOpen(false)}
                        />
                      ) : null}
                    </View>
                  </View>
                </View>

                {isCustomRangeInverted ? (
                  <Text variant="caption" accessibilityRole="alert" color={palette.danger}>
                    {INVALID_CUSTOM_RANGE_MESSAGE}
                  </Text>
                ) : null}
              </View>
            ) : null}

            {error ? <InlineFeedback tone="danger" message={error} /> : null}

            {/* Empilhado e em largura cheia, mesmo motivo de ConfirmDialog: com o texto ampliado
                (§4.7) os rótulos não cabem em meia linha. */}
            <View className="gap-3">
              <Button label="Exportar" onPress={handleExport} loading={isExporting} disabled={!canExport} />
              <Button label="Cancelar" variant="ghost" onPress={onCancel} disabled={isExporting} />
            </View>
          </ScrollView>
        </Card>
      </DialogBackdrop>
    </AppModal>
  );
}
