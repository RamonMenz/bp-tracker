import { FlashList } from '@shopify/flash-list';
import { useIsFocused, useRouter } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ExportCsvDialog } from '@/components/bp/ExportCsvDialog';
import { ExportPdfDialog } from '@/components/bp/ExportPdfDialog';
import { ReadingRow, type ReadingRowPosition } from '@/components/bp/ReadingRow';
import { TrendChart } from '@/components/bp/TrendChart';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { InlineFeedback } from '@/components/ui/InlineFeedback';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { useFocusAfterDialog } from '@/components/ui/useFocusAfterDialog';
import { useFocusOnArrival } from '@/components/ui/useFocusOnArrival';
import { mainLandmark, namedFocusTarget } from '@/components/ui/web-semantics';
import { ClipboardListIcon, DownloadIcon, FileTextIcon, HeartPulseIcon, TriangleAlertIcon } from '@/components/ui/icons';
import { useSession } from '@/features/auth/useSession';
import { useExportCsv } from '@/features/export/useExportCsv';
import { useReadingSyncError } from '@/features/readings/reading-sync-status';
import { useDeleteReading } from '@/features/readings/useDeleteReading';
import type { ReadingListItem } from '@/features/readings/useReadings';
import { useIsHistoryUnconfirmed } from '@/features/readings/useIsHistoryUnconfirmed';
import { useReadings } from '@/features/readings/useReadings';
import { useReadingsTrend } from '@/features/readings/useReadingsTrend';
import { useToday } from '@/features/readings/useToday';
import { useReportPdf } from '@/features/report/useReportPdf';
import { dayKey, dayLabel, formatDayAndTime } from '@/lib/datetime';
import { focusWithoutScrolling } from '@/lib/focus';
import { colors } from '@/theme/colors';
import { useColorScheme } from '@/theme/useColorScheme';
import { tokens } from '@/theme/tokens';

export { ErrorScreen as ErrorBoundary } from '@/screens/ErrorScreen';

interface HeaderItem {
  type: 'header';
  key: string;
  label: string;
  averageSystolic: number;
  averageDiastolic: number;
}

interface RowItem {
  type: 'reading';
  key: string;
  reading: ReadingListItem;
  position: ReadingRowPosition;
}

type ListItem = HeaderItem | RowItem;

function average(values: number[]): number {
  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
}

function positionInGroup(index: number, groupSize: number): ReadingRowPosition {
  if (groupSize === 1) {
    return 'only';
  }

  if (index === 0) {
    return 'first';
  }

  return index === groupSize - 1 ? 'last' : 'middle';
}

/** Assume readings já ordenado por measuredAt desc (vem assim de useReadings). */
function buildListItems(readings: ReadingListItem[], today: Date): { items: ListItem[]; stickyHeaderIndices: number[] } {
  const items: ListItem[] = [];
  const stickyHeaderIndices: number[] = [];

  let index = 0;

  while (index < readings.length) {
    const key = dayKey(readings[index].measuredAt);
    const group: ReadingListItem[] = [];

    while (index < readings.length && dayKey(readings[index].measuredAt) === key) {
      group.push(readings[index]);
      index += 1;
    }

    stickyHeaderIndices.push(items.length);
    items.push({
      type: 'header',
      key: `header-${key}`,
      label: dayLabel(group[0].measuredAt, today),
      averageSystolic: average(group.map((reading) => reading.systolic)),
      averageDiastolic: average(group.map((reading) => reading.diastolic)),
    });

    group.forEach((reading, indexInGroup) => {
      items.push({
        type: 'reading',
        key: reading.id,
        reading,
        position: positionInGroup(indexInGroup, group.length),
      });
    });
  }

  return { items, stickyHeaderIndices };
}

export default function HistoryScreen() {
  const isPaused = !useIsFocused();
  const { readings, error, isServerConfirmed, older, loadOlder } = useReadings({ isPaused });
  const isUnconfirmed = useIsHistoryUnconfirmed(isServerConfirmed);
  const today = useToday();
  const { sessionEpoch } = useSession();
  const syncError = useReadingSyncError(sessionEpoch);
  const { trend7d, trend30d, average7d, average30d, isLoading: isTrendLoading } = useReadingsTrend({ isPaused });
  const { deleteReading, deletingIds, error: deleteError } = useDeleteReading();
  const { exportCsv, isExporting, error: exportError, incompleteWarning, confirmExport, cancelExport } = useExportCsv();
  const {
    isAvailable: isReportPdfAvailable,
    deliveryMode: reportDeliveryMode,
    stage: reportStage,
    review: reportReview,
    error: reportError,
    prepareReport,
    retry: retryReport,
    saveReport,
    shareReport,
    changePeriod: changeReportPeriod,
    cancel: cancelReport,
  } = useReportPdf();
  const router = useRouter();
  const scheme = useColorScheme();
  const palette = colors[scheme];

  const { items, stickyHeaderIndices } = useMemo(() => buildListItems(readings, today), [readings, today]);

  /** id da medição aguardando confirmação — null enquanto não há diálogo aberto. */
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  /** Qual medição será excluída. Fica como está ao fechar: o diálogo ainda aparece enquanto some. */
  const [deleteMessage, setDeleteMessage] = useState('');
  const [isExportDialogOpen, setIsExportDialogOpen] = useState(false);
  const [isReportDialogOpen, setIsReportDialogOpen] = useState(false);
  /** Erro do relatório que chega com o diálogo fechado — no Android, a folha de compartilhamento
   *  só falha depois de "Salvar ou compartilhar" já ter fechado o diálogo. Derivado no render. */
  const pendingReportError = isReportDialogOpen ? null : reportError;

  /** Ponto de pouso do foco enquanto o diálogo de exclusão está aberto — ver
   *  `handleRequestDelete`. Fica FORA da FlashList de propósito (é irmão dela, não filho). */
  const deleteFocusAnchorRef = useRef<View>(null);
  const { leaveFromHere } = useFocusOnArrival(deleteFocusAnchorRef, !isPaused);
  // Enquanto exporta, o botão fica desativado, e o navegador larga o foco dele.
  const exportButtonRef = useFocusAfterDialog(isExporting);

  function handleRequestEdit(readingId: string): void {
    leaveFromHere();
    router.push(`/(app)/edit-reading/${readingId}`);
  }

  function handleRequestDelete(readingId: string): void {
    // Trava de duplo toque, só para a mesma medição: sem rede, a exclusão espera o servidor, e as
    // outras linhas precisam continuar respondendo.
    if (deletingIds.has(readingId)) {
      return;
    }

    // BUG: na web, excluir uma medição deslocava a rolagem da lista. A causa não é a FlashList
    // nem o navegador limitando o scroll ao conteúdo menor — é o FOCO. Medido num navegador de
    // verdade: o salto acontece ~250ms DEPOIS da exclusão (a duração do fade-out do Modal), com
    // milhares de pixels de conteúdo ainda abaixo da posição atual, e some por completo quando a
    // mesma exclusão roda sem passar pelo diálogo.
    //
    // A cadeia é esta: tocar no botão de excluir da linha deixa esse nó como
    // `document.activeElement`; ao abrir, o `ModalFocusTrap` do react-native-web guarda esse nó
    // para devolver o foco a ele ao fechar (WCAG 2.4.3) e, no fim da animação, chama `.focus()`
    // nele. Só que a FlashList RECICLA células: com a linha excluída, aquele mesmo nó do DOM já
    // está renderizando OUTRA medição, em outra posição — e o navegador rola a lista para
    // centralizar o nó focado. Daí o deslocamento ser grande e aparentemente aleatório.
    //
    // A correção é impedir que o foco esteja numa célula reciclada quando o diálogo abre: o
    // trap passa a guardar esta âncora (fora da lista, imóvel, sem contribuir para o layout), e
    // devolver o foco a ela ao fechar não rola nada. Precisa acontecer AQUI, no handler, e não
    // num efeito: o trap lê o `document.activeElement` ao montar, no mesmo commit que abre o
    // diálogo — qualquer efeito nosso rodaria tarde demais.
    focusWithoutScrolling(deleteFocusAnchorRef.current);

    const reading = readings.find((candidate) => candidate.id === readingId);
    setDeleteMessage(
      reading
        ? `${reading.systolic} por ${reading.diastolic} mmHg, ${formatDayAndTime(reading.measuredAt).toLowerCase()}. Essa ação não pode ser desfeita.`
        : 'Essa ação não pode ser desfeita.',
    );
    setPendingDeleteId(readingId);
  }

  function handleConfirmDelete(): void {
    if (pendingDeleteId === null) {
      return;
    }

    setPendingDeleteId(null);
    void deleteReading(pendingDeleteId);
  }

  // Lista vazia sem resposta do servidor não quer dizer conta sem medições.
  if (error === null && readings.length === 0 && !isServerConfirmed && !isUnconfirmed) {
    return (
      <Screen contentContainerStyle={{ alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator accessibilityLabel="Carregando histórico" color={palette.primary} />
      </Screen>
    );
  }

  if (error) {
    return (
      <Screen contentContainerStyle={{ justifyContent: 'center' }}>
        <Card className="items-center gap-3">
          <TriangleAlertIcon size={28} color={palette.danger} strokeWidth={2} />
          <Text variant="body" accessibilityRole="alert" color={palette.danger} className="text-center">
            {error}
          </Text>
        </Card>
      </Screen>
    );
  }

  if (readings.length === 0) {
    return (
      <Screen contentContainerStyle={{ justifyContent: 'center' }}>
        {syncError ? <InlineFeedback tone="danger" message={syncError} /> : null}
        <Card className="items-center gap-3 py-8">
          <View className="h-14 w-14 items-center justify-center rounded-2xl bg-light-primaryTint dark:bg-dark-primaryTint">
            <ClipboardListIcon size={26} color={palette.primary} strokeWidth={2} />
          </View>
          <Text variant="sectionHeader" className="text-center">
            {isUnconfirmed ? 'Suas medições não carregaram' : 'Nenhuma medição ainda'}
          </Text>
          <Text variant="body" className="text-center">
            {isUnconfirmed
              ? 'O servidor não respondeu. O que já foi enviado continua salvo na sua conta e aparece aqui quando a conexão voltar.'
              : 'Registre sua primeira pressão para começar seu histórico.'}
          </Text>
          <Button
            label="Registrar agora"
            icon={HeartPulseIcon}
            size="lg"
            className="mt-1 self-stretch"
            onPress={() => router.push('/(app)')}
          />
        </Card>
      </Screen>
    );
  }

  return (
    <SafeAreaView {...mainLandmark()} edges={['top', 'left', 'right']} className="flex-1 bg-light-bg dark:bg-dark-bg">
      {/* Âncora de foco do diálogo de exclusão (ver handleRequestDelete). Vazia, sem tamanho e
          absoluta: não desenha nada nem ocupa espaço. Vem ANTES da lista para que o próximo Tab,
          depois de o diálogo fechar, entre no histórico em vez de sair da tela. */}
      <View ref={deleteFocusAnchorRef} {...namedFocusTarget('Histórico')} className="absolute h-0 w-0" />

      <View className="flex-1">
        <FlashList
          data={items}
          keyExtractor={(item) => item.key}
          getItemType={(item) => item.type}
          stickyHeaderIndices={stickyHeaderIndices}
          contentContainerStyle={{ paddingBottom: 24 }}
          ListHeaderComponent={
            <View style={tokens.page} className="gap-4 px-4 pb-1 pt-4">
              <Text variant="title">Histórico</Text>

              <TrendChart trend7d={trend7d} trend30d={trend30d} average7d={average7d} average30d={average30d} isLoading={isTrendLoading} />

              <Button
                ref={exportButtonRef}
                label="Exportar CSV"
                variant="secondary"
                icon={DownloadIcon}
                onPress={() => setIsExportDialogOpen(true)}
                loading={isExporting}
              />

              {/* Web (download) e Android (compartilhamento): independente do CSV, que continua igual. */}
              {isReportPdfAvailable ? (
                <Button
                  label="Gerar relatório PDF"
                  variant="secondary"
                  icon={FileTextIcon}
                  onPress={() => setIsReportDialogOpen(true)}
                  loading={reportStage === 'preparing'}
                />
              ) : null}
            </View>
          }
          ListFooterComponent={
            older === 'more' || older === 'stalled' ? (
              <Text variant="caption" className="px-4 pt-5 text-center">
                {older === 'more'
                  ? 'Carregando medições mais antigas…'
                  : 'Se houver medições mais antigas, elas aparecem aqui quando a conexão voltar.'}
              </Text>
            ) : null
          }
          // Pede o trecho seguinte antes de a lista acabar na tela.
          onEndReached={loadOlder}
          onEndReachedThreshold={1.5}
          renderItem={({ item }) =>
            item.type === 'header' ? (
              <View
                style={tokens.page}
                className="flex-row flex-wrap items-baseline justify-between gap-x-3 gap-y-1 bg-light-bg px-4 pb-2 pt-5 dark:bg-dark-bg"
              >
                <Text variant="label">{item.label}</Text>
                <Text variant="caption">
                  Média {item.averageSystolic} por {item.averageDiastolic}
                </Text>
              </View>
            ) : (
              <View style={tokens.page}>
                <ReadingRow
                  id={item.reading.id}
                  reading={item.reading}
                  hasPendingWrites={item.reading.hasPendingWrites}
                  position={item.position}
                  isDeleting={deletingIds.has(item.reading.id)}
                  onRequestDelete={handleRequestDelete}
                  onRequestEdit={handleRequestEdit}
                />
              </View>
            )
          }
        />

        {/* Fora da FlashList de propósito (BUG-07): dentro do ListHeaderComponent, o erro nascia no
            topo absoluto da lista — quem excluía uma linha várias rolagens abaixo nunca via a
            mensagem. Ancorado aqui, ela fica visível não importa até onde a lista tenha rolado. */}
        {exportError || deleteError || pendingReportError || syncError ? (
          <View pointerEvents="box-none" className="absolute inset-x-4 bottom-4 gap-2">
            {syncError ? <InlineFeedback tone="danger" message={syncError} style={tokens.shadow.raised} /> : null}
            {exportError ? <InlineFeedback tone="danger" message={exportError} style={tokens.shadow.raised} /> : null}
            {deleteError ? <InlineFeedback tone="danger" message={deleteError} style={tokens.shadow.raised} /> : null}
            {pendingReportError ? (
              <InlineFeedback tone="danger" message={pendingReportError} style={tokens.shadow.raised} />
            ) : null}
          </View>
        ) : null}
      </View>

      {/* Fora da lista: chega com a tela já em uso, e dentro dela empurraria as medições para baixo de um toque. */}
      <View accessibilityLiveRegion="polite">
        {isUnconfirmed ? (
          <View className="border-t border-light-border bg-light-surface dark:border-dark-border dark:bg-dark-surface">
            <Text variant="caption" style={tokens.page} className="px-4 py-2.5">
              Sem resposta do servidor. A lista mostra só o que está neste aparelho.
            </Text>
          </View>
        ) : null}
      </View>

      <ConfirmDialog
        visible={pendingDeleteId !== null}
        title="Excluir medição?"
        message={deleteMessage}
        confirmLabel="Excluir"
        isDestructive
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDeleteId(null)}
      />

      <ExportCsvDialog
        visible={isExportDialogOpen}
        isExporting={isExporting}
        error={exportError}
        onExport={(range) => {
          // Fecha ao iniciar a exportação — o feedback de erro/sucesso continua no InlineFeedback
          // já ancorado fora da FlashList (ver acima), não duplicado aqui dentro do diálogo.
          setIsExportDialogOpen(false);
          void exportCsv(range);
        }}
        onCancel={() => setIsExportDialogOpen(false)}
      />

      <ConfirmDialog
        visible={incompleteWarning !== null}
        title="O arquivo pode ficar incompleto"
        message={incompleteWarning ?? ''}
        confirmLabel="Exportar mesmo assim"
        onConfirm={() => void confirmExport()}
        onCancel={cancelExport}
      />

      <ExportPdfDialog
        visible={isReportDialogOpen}
        stage={reportStage}
        review={reportReview}
        error={reportError}
        deliveryMode={reportDeliveryMode}
        // Fica aberto durante a preparação e a revisão; erros (período vazio, sem conexão, limite)
        // aparecem dentro do diálogo para o usuário trocar o período.
        onPrepare={(request) => void prepareReport(request)}
        onRetry={() => void retryReport()}
        onChangePeriod={changeReportPeriod}
        onShare={() => void shareReport()}
        onSave={() => {
          if (saveReport()) {
            setIsReportDialogOpen(false);
          }
        }}
        onCancel={() => {
          cancelReport();
          setIsReportDialogOpen(false);
        }}
      />
    </SafeAreaView>
  );
}
