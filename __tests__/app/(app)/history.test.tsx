import { act, fireEvent, render, screen } from '@testing-library/react-native';

import type { ReadingListItem } from '@/features/readings/useReadings';

// Nenhum dos dois é elegível para o alias @/ (fora de src/) — aponta para o arquivo de rota real
// em app/(app)/history.tsx. Este teste vive em __tests__/ (fora da árvore que o Expo Router
// varre) porque um .test.tsx dentro de app/(app)/ vira rota de verdade e aparece como item extra
// na barra de abas — ver commit que moveu este arquivo para cá. O stub, por sua vez, mora em
// test-mocks/ (não em __tests__/__mocks__/): qualquer arquivo dentro de uma pasta __tests__/ é
// tratado pelo Jest como sua própria suíte — sem isso o build falha com "must contain at least
// one test".
import { FlashListStub as mockFlashListStub } from '../../../test-mocks/flash-list-stub';
import HistoryScreen from '../../../app/(app)/history';

const deleteReadingMock = jest.fn<Promise<boolean>, [string]>();
const mockPush = jest.fn();

// A espera contra o toque duplo é testada em ConfirmDialog.test.tsx.
jest.mock('@/components/ui/useIsSettled', () => ({ useIsSettled: () => true }));
jest.mock('@/features/auth/useSession', () => ({ useSession: () => ({ sessionEpoch: null }) }));

let mockIsFocused = true;
jest.mock('expo-router', () => ({
  useIsFocused: () => mockIsFocused,
  useRouter: () => ({ push: mockPush }),
}));

// FlashList real depende de import ESM que o transformIgnorePatterns do projeto não cobre (só
// firebase/lucide-react-native têm exceção — ver jest.config.js). Não é o alvo deste teste, então
// troca por uma lista simples que respeita o mesmo contrato (data/renderItem/ListHeaderComponent).
// Implementação em arquivo à parte: ver test-mocks/flash-list-stub.tsx.
jest.mock('@shopify/flash-list', () => ({
  FlashList: mockFlashListStub,
}));

jest.mock('@/features/readings/useReadings', () => ({
  useReadings: jest.fn(),
}));

jest.mock('@/features/readings/useReadingsTrend', () => ({
  useReadingsTrend: jest.fn(),
}));

jest.mock('@/features/export/useExportCsv', () => ({
  useExportCsv: jest.fn(),
}));

jest.mock('@/features/readings/useDeleteReading', () => ({
  useDeleteReading: jest.fn(),
}));

jest.mock('@/features/report/useReportPdf', () => ({
  useReportPdf: jest.fn(),
}));

// TrendChart puxa react-native-gifted-charts, que publica ESM cru (mesmo problema do FlashList)
// e não tem exceção no transformIgnorePatterns do projeto. O gráfico não é o alvo deste teste.
jest.mock('@/components/bp/TrendChart', () => ({
  TrendChart: () => null,
}));

const { useReadings } = jest.requireMock('@/features/readings/useReadings') as {
  useReadings: jest.Mock;
};
const { useReadingsTrend } = jest.requireMock('@/features/readings/useReadingsTrend') as {
  useReadingsTrend: jest.Mock;
};
const { useExportCsv } = jest.requireMock('@/features/export/useExportCsv') as {
  useExportCsv: jest.Mock;
};
const { useDeleteReading } = jest.requireMock('@/features/readings/useDeleteReading') as {
  useDeleteReading: jest.Mock;
};
const { useReportPdf } = jest.requireMock('@/features/report/useReportPdf') as {
  useReportPdf: jest.Mock;
};
const prepareReportMock = jest.fn<Promise<boolean>, [unknown]>();
const saveReportMock = jest.fn<boolean, []>();
const cancelReportMock = jest.fn();

const REVIEW = {
  fileName: 'aferi-relatorio-2026-10-28_a_2026-11-26.pdf',
  previewUrl: 'blob:previa-sintetica',
  requestedPeriod: 'Últimos 30 dias — 28/10/2026 a 26/11/2026',
  coverageLines: ['Registros incluídos: 1'],
  averages: [],
  isCoverageConfirmed: true,
  coverageStatement: 'Leitura confirmada pelo servidor no momento da geração; nenhum registro do período foi omitido.',
  warnings: [],
};

function reportPdfAvailable(isAvailable: boolean, overrides: Record<string, unknown> = {}): void {
  useReportPdf.mockReturnValue({
    isAvailable,
    stage: 'idle',
    review: null,
    error: null,
    prepareReport: prepareReportMock,
    retry: jest.fn(),
    saveReport: saveReportMock,
    changePeriod: jest.fn(),
    cancel: cancelReportMock,
    ...overrides,
  });
}

const READING: ReadingListItem = {
  id: 'reading-1',
  systolic: 128,
  diastolic: 82,
  pulse: 70,
  measuredAt: new Date(2026, 7, 13, 8, 30, 0),
  createdAt: new Date(2026, 7, 13, 8, 30, 0),
  note: null,
  source: 'manual',
  sessionReadings: null,
  hasPendingWrites: false,
};

beforeEach(() => {
  jest.clearAllMocks();
  mockIsFocused = true;

  useReadings.mockReturnValue({ readings: [READING], isLoading: false, error: null, isServerConfirmed: true });
  useReadingsTrend.mockReturnValue({ trend7d: [], trend30d: [], average7d: null, average30d: null, isLoading: false, error: null });
  useExportCsv.mockReturnValue({ exportCsv: jest.fn(), isExporting: false, error: null, incompleteWarning: null });
  useDeleteReading.mockReturnValue({ deleteReading: deleteReadingMock, deletingIds: new Set(), error: null });
  prepareReportMock.mockResolvedValue(true);
  saveReportMock.mockReturnValue(true);
  reportPdfAvailable(true);
});

it('mostra o selo só enquanto a linha está pendente e mantém uma única medição ao sincronizar', async () => {
  useReadings.mockReturnValue({ readings: [{ ...READING, hasPendingWrites: true }], isLoading: false, error: null, isServerConfirmed: true });
  const { rerender } = await render(<HistoryScreen />);
  expect(screen.getByText('Pendente')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: /^\d+ por \d+.*pendente de sincronização/ })).toBeOnTheScreen();
  expect(screen.getAllByLabelText(/^Excluir medição de/)).toHaveLength(1);

  useReadings.mockReturnValue({ readings: [READING], isLoading: false, error: null, isServerConfirmed: true });
  await rerender(<HistoryScreen />);
  expect(screen.queryByText('Pendente')).toBeNull();
  expect(screen.queryByRole('button', { name: /pendente de sincronização/ })).toBeNull();
  expect(screen.getAllByLabelText(/^Excluir medição de/)).toHaveLength(1);
});

/**
 * Regressão do bug em que a exclusão não funcionava na web: a confirmação usava `Alert.alert`,
 * que o react-native-web define como método vazio (`static alert() {}`) — o diálogo nunca
 * aparecia e o array de botões, que carregava o onPress real, era descartado em silêncio.
 * Hoje quem confirma é o ConfirmDialog (sobre o Modal), que renderiza nas duas plataformas.
 *
 * `getByLabelText(/^Excluir medição de/)` resolve para o botão PERSISTENTE de ReadingRow — o botão
 * revelado pelo swipe tem o mesmo rótulo, mas fica escondido da árvore de acessibilidade de
 * propósito (só um dos dois pode ser alcançável, senão o rótulo vira ambíguo). A cobertura dos
 * dois caminhos (botão persistente e a accessibilityAction "delete") mora em ReadingRow.test.tsx,
 * mais perto do componente que decide qual deles fica exposto.
 */
describe('HistoryScreen — exclusão de medição', () => {
  it('exclui a medição ao confirmar no diálogo aberto pela linha do histórico', async () => {
    await render(<HistoryScreen />);

    fireEvent.press(screen.getByLabelText(/^Excluir medição de/));

    // O diálogo precisa existir de fato — é exatamente o que faltava na web.
    expect(await screen.findByText('Excluir medição?')).toBeTruthy();
    // E dizer qual medição será apagada: com a lista atrás do fundo escuro, não dá para conferir.
    expect(screen.getByText(new RegExp(`^${READING.systolic} por ${READING.diastolic} mmHg, .+ Essa ação não pode ser desfeita\\.$`))).toBeTruthy();

    // Abrir o diálogo não pode, sozinho, apagar nada.
    expect(deleteReadingMock).not.toHaveBeenCalled();

    fireEvent.press(screen.getByRole('button', { name: 'Excluir' }));

    expect(deleteReadingMock).toHaveBeenCalledTimes(1);
    expect(deleteReadingMock).toHaveBeenCalledWith(READING.id);
  });

  it('não exclui nada ao cancelar a confirmação', async () => {
    await render(<HistoryScreen />);

    fireEvent.press(screen.getByLabelText(/^Excluir medição de/));
    // Confirma que o diálogo abriu de fato — sem isto o teste passaria mesmo se o "Cancelar"
    // nunca tivesse chegado a existir.
    expect(await screen.findByText('Excluir medição?')).toBeTruthy();

    fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));

    // A asserção é sobre o efeito, não sobre a saída do diálogo da árvore: o Modal do RN mantém
    // o conteúdo montado depois de exibido uma vez no iOS (`_shouldShowModal`), então procurar
    // pelo título aqui testaria o interno do RN, não o nosso comportamento.
    expect(deleteReadingMock).not.toHaveBeenCalled();
  });
});

/**
 * A linha do histórico é o único caminho até a edição — não há botão "editar" em lugar nenhum
 * além dela. Quem monta a rota é esta tela; ReadingRow só avisa que a linha foi tocada.
 */
describe('HistoryScreen — edição de medição', () => {
  it('abre a tela de edição da medição tocada, com o id dela na rota', async () => {
    await render(<HistoryScreen />);

    fireEvent.press(screen.getByLabelText(/^128 por 82/));

    expect(mockPush).toHaveBeenCalledTimes(1);
    expect(mockPush).toHaveBeenCalledWith('/(app)/edit-reading/reading-1');
  });

  it('tocar na linha não abre o diálogo de exclusão', async () => {
    await render(<HistoryScreen />);

    fireEvent.press(screen.getByLabelText(/^128 por 82/));

    expect(screen.queryByText('Excluir medição?')).toBeNull();
    expect(deleteReadingMock).not.toHaveBeenCalled();
  });

  it('tocar em excluir não navega para a edição', async () => {
    await render(<HistoryScreen />);

    fireEvent.press(screen.getByLabelText(/^Excluir medição de/));

    expect(await screen.findByText('Excluir medição?')).toBeTruthy();
    expect(mockPush).not.toHaveBeenCalled();
  });
});

/**
 * BUG-06: useDeleteReading é um hook só, compartilhado pela lista inteira — sem identificar QUAL
 * linha está em exclusão, ou o indicador acende na lista toda, ou não acende em lugar nenhum.
 */
describe('HistoryScreen — progresso da exclusão', () => {
  it('mostra o indicador e trava um novo pedido só na linha em exclusão', async () => {
    const other = { ...READING, id: 'reading-2', systolic: 118, measuredAt: new Date(2026, 7, 13, 7, 0, 0) };
    useReadings.mockReturnValue({ readings: [READING, other], isLoading: false, error: null, isServerConfirmed: true });
    useDeleteReading.mockReturnValue({ deleteReading: deleteReadingMock, deletingIds: new Set(['reading-1']), error: null });
    await render(<HistoryScreen />);

    expect(screen.getAllByLabelText('Excluindo medição')).toHaveLength(1);
    const [deletingButton, otherButton] = screen.getAllByLabelText(/^Excluir medição de/);
    await fireEvent.press(deletingButton);
    expect(screen.queryByText('Excluir medição?')).toBeNull();

    // Sem rede, a primeira exclusão pode esperar muito: a outra linha não pode ficar presa a ela.
    await fireEvent.press(otherButton);
    expect(await screen.findByText('Excluir medição?')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Excluir' }));
    expect(deleteReadingMock).toHaveBeenCalledWith('reading-2');
  });
});

/**
 * BUG-07: deleteError/exportError nasciam dentro do ListHeaderComponent da FlashList — o topo
 * absoluto da lista. Excluir uma linha várias rolagens abaixo deixava o erro fora da área visível.
 * Aqui eles vivem fora da lista (irmãos da FlashList na árvore), então aparecem qualquer que seja
 * a posição da rolagem.
 */
describe('HistoryScreen — feedback ancorado fora da lista', () => {
  it('exibe o erro de exclusão', async () => {
    const message = 'Não foi possível excluir a medição. Tente novamente.';
    useDeleteReading.mockReturnValue({ deleteReading: deleteReadingMock, deletingIds: new Set(), error: message });

    await render(<HistoryScreen />);

    expect(screen.getByText(message)).toBeTruthy();
  });

  it('exibe o erro de exportação', async () => {
    const message = 'Não foi possível exportar o arquivo. Tente novamente.';
    useExportCsv.mockReturnValue({ exportCsv: jest.fn(), isExporting: false, error: message, incompleteWarning: null });

    await render(<HistoryScreen />);

    expect(screen.getByText(message)).toBeTruthy();
  });
});

/**
 * "Exportar CSV" deixou de chamar exportCsv() direto — agora abre um pop-up de período
 * (ExportCsvDialog) primeiro. Quem efetivamente chama exportCsv é o botão "Exportar" DENTRO do
 * diálogo, com o range (ou undefined, para "Tudo") que o usuário escolheu ali.
 */
describe('HistoryScreen — exportar CSV', () => {
  it('não chama exportCsv só de tocar em "Exportar CSV" — antes abre o pop-up de período', async () => {
    const exportCsvMock = jest.fn();
    useExportCsv.mockReturnValue({ exportCsv: exportCsvMock, isExporting: false, error: null, incompleteWarning: null });

    await render(<HistoryScreen />);

    fireEvent.press(screen.getByRole('button', { name: 'Exportar CSV' }));

    expect(await screen.findByText('Período da exportação')).toBeTruthy();
    expect(exportCsvMock).not.toHaveBeenCalled();
  });

  it('chama exportCsv(undefined) ao exportar "Tudo" (o padrão do pop-up) e fecha o diálogo', async () => {
    const exportCsvMock = jest.fn();
    useExportCsv.mockReturnValue({ exportCsv: exportCsvMock, isExporting: false, error: null, incompleteWarning: null });

    await render(<HistoryScreen />);

    fireEvent.press(screen.getByRole('button', { name: 'Exportar CSV' }));
    expect(await screen.findByText('Período da exportação')).toBeTruthy();

    fireEvent.press(screen.getByRole('button', { name: 'Exportar' }));

    expect(exportCsvMock).toHaveBeenCalledTimes(1);
    expect(exportCsvMock).toHaveBeenCalledWith(undefined);
  });

  it('cancelar o pop-up fecha sem chamar exportCsv', async () => {
    const exportCsvMock = jest.fn();
    useExportCsv.mockReturnValue({ exportCsv: exportCsvMock, isExporting: false, error: null, incompleteWarning: null });

    await render(<HistoryScreen />);

    fireEvent.press(screen.getByRole('button', { name: 'Exportar CSV' }));
    expect(await screen.findByText('Período da exportação')).toBeTruthy();

    fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));

    expect(exportCsvMock).not.toHaveBeenCalled();
  });
});

/**
 * Relatório PDF (Web e Android): o botão é independente do CSV e só aparece onde o adaptador da
 * plataforma está disponível. A geração em si é coberta em useReportPdf.test.ts e
 * useReportPdf.share.test.ts.
 */
describe('HistoryScreen — relatório PDF', () => {
  it('mostra "Gerar relatório PDF" ao lado do CSV e abre o diálogo de período sem gerar nada', async () => {
    await render(<HistoryScreen />);

    expect(screen.getByRole('button', { name: 'Exportar CSV' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Gerar relatório PDF' }));

    expect(await screen.findByText('Período do relatório')).toBeTruthy();
    expect(prepareReportMock).not.toHaveBeenCalled();
  });

  it('prepara com o período escolhido e cancelar descarta a preparação', async () => {
    await render(<HistoryScreen />);

    await fireEvent.press(screen.getByRole('button', { name: 'Gerar relatório PDF' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Preparar relatório' }));
    expect(prepareReportMock).toHaveBeenCalledWith({ kind: 'last30' });

    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
    expect(cancelReportMock).toHaveBeenCalledTimes(1);
  });

  it('na revisão, só "Salvar PDF" entrega o arquivo', async () => {
    reportPdfAvailable(true, { stage: 'review', review: REVIEW });
    await render(<HistoryScreen />);

    await fireEvent.press(screen.getByRole('button', { name: 'Gerar relatório PDF' }));
    expect(screen.getByText('Revisar relatório')).toBeTruthy();
    expect(saveReportMock).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: 'Salvar PDF' }));
    expect(saveReportMock).toHaveBeenCalledTimes(1);
  });

  it('não mostra o botão onde não há adaptador de PDF', async () => {
    reportPdfAvailable(false);

    await render(<HistoryScreen />);

    expect(screen.getByRole('button', { name: 'Exportar CSV' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Gerar relatório PDF' })).toBeNull();
  });

  it('Android: a revisão oferece "Salvar ou compartilhar PDF" e o diálogo fecha ao entregar', async () => {
    reportPdfAvailable(true, { stage: 'review', review: { ...REVIEW, previewUrl: '' }, deliveryMode: 'share' });
    await render(<HistoryScreen />);

    await fireEvent.press(screen.getByRole('button', { name: 'Gerar relatório PDF' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar ou compartilhar PDF' }));

    expect(saveReportMock).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Revisar relatório')).toBeNull();
  });

  it('erro do relatório com o diálogo fechado (compartilhamento que falhou) aparece no Histórico', async () => {
    const message = 'Não foi possível abrir o compartilhamento do relatório. Gere o relatório novamente.';
    reportPdfAvailable(true, { error: message, deliveryMode: 'share' });

    await render(<HistoryScreen />);

    expect(screen.getByText(message)).toBeTruthy();
  });
});

it('à meia-noite, "Hoje" vira "Ontem" sem precisar de outra medição', async () => {
  jest.useFakeTimers({ now: new Date(2026, 7, 13, 23, 59) });
  try {
    useReadings.mockReturnValue({ readings: [READING], isLoading: false, error: null, isServerConfirmed: true });
    await render(<HistoryScreen />);
    expect(screen.getByText('Hoje')).toBeTruthy();
    await act(() => jest.advanceTimersByTime(60_000));
    expect(screen.getByText('Ontem')).toBeTruthy();
    expect(screen.queryByText('Hoje')).toBeNull();
  } finally {
    jest.useRealTimers();
  }
});

it.each([true, false])('com a aba aberta (%s), o Histórico só pausa quando está atrás de outra', async (isFocused) => {
  mockIsFocused = isFocused;
  await render(<HistoryScreen />);
  expect(useReadings).toHaveBeenCalledWith({ isPaused: !isFocused });
  expect(useReadingsTrend).toHaveBeenCalledWith({ isPaused: !isFocused });
});

describe('HistoryScreen — sem resposta do servidor', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('lista vazia não diz que a conta não tem medições', async () => {
    useReadings.mockReturnValue({ readings: [], isLoading: false, error: null, isServerConfirmed: false });
    await render(<HistoryScreen />);
    expect(screen.getByLabelText('Carregando histórico')).toBeOnTheScreen();

    await act(() => jest.advanceTimersByTime(3000));
    expect(screen.getByText('Suas medições não carregaram')).toBeOnTheScreen();
    expect(screen.queryByText('Nenhuma medição ainda')).toBeNull();
    expect(screen.getByRole('button', { name: 'Registrar agora' })).toBeOnTheScreen();
  });

  it('avisa no mesmo prazo quando nem a primeira resposta do aparelho chegou', async () => {
    useReadings.mockReturnValue({ readings: [], isLoading: true, error: null, isServerConfirmed: false });
    await render(<HistoryScreen />);
    expect(screen.getByLabelText('Carregando histórico')).toBeOnTheScreen();

    await act(() => jest.advanceTimersByTime(3000));
    expect(screen.getByText('Suas medições não carregaram')).toBeOnTheScreen();
  });

  it('avisa que a lista pode estar incompleta e retira o aviso quando o servidor confirma', async () => {
    useReadings.mockReturnValue({ readings: [READING], isLoading: false, error: null, isServerConfirmed: false });
    const { rerender } = await render(<HistoryScreen />);
    expect(screen.queryByText(/só o que está neste aparelho/)).toBeNull();

    await act(() => jest.advanceTimersByTime(3000));
    expect(screen.getByText(/só o que está neste aparelho/)).toBeOnTheScreen();

    useReadings.mockReturnValue({ readings: [READING], isLoading: false, error: null, isServerConfirmed: true });
    await rerender(<HistoryScreen />);
    expect(screen.queryByText(/só o que está neste aparelho/)).toBeNull();
  });

  it('perto do fim da lista, traz as mais antigas, e o rodapé diz o que falta', async () => {
    const loadOlder = jest.fn();
    const history = { readings: [READING], isLoading: false, error: null, isServerConfirmed: true, loadOlder };
    useReadings.mockReturnValue({ ...history, older: 'more' });
    const { rerender } = await render(<HistoryScreen />);
    expect(screen.getByText('Carregando medições mais antigas…')).toBeOnTheScreen();
    await fireEvent(screen.getByTestId('lista'), 'touchEnd');
    expect(loadOlder).toHaveBeenCalled();

    useReadings.mockReturnValue({ ...history, older: 'stalled' });
    await rerender(<HistoryScreen />);
    expect(screen.getByText(/aparecem aqui quando a conexão voltar/)).toBeOnTheScreen();

    useReadings.mockReturnValue({ ...history, older: 'none' });
    await rerender(<HistoryScreen />);
    expect(screen.queryByText(/mais antigas/)).toBeNull();
  });

  it('pede confirmação antes de exportar um CSV que pode ficar incompleto', async () => {
    const confirmExport = jest.fn().mockResolvedValue(undefined);
    useExportCsv.mockReturnValue({ exportCsv: jest.fn(), isExporting: false, error: null, incompleteWarning: 'aviso-sintetico', confirmExport, cancelExport: jest.fn() });
    await render(<HistoryScreen />);

    expect(screen.getByText('aviso-sintetico')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Exportar mesmo assim' }));
    expect(confirmExport).toHaveBeenCalledTimes(1);
  });
});
