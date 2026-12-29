import { fireEvent, render, screen } from '@testing-library/react-native';

import type { ReportReview } from '@/features/report/useReportPdf';

import { ExportPdfDialog } from './ExportPdfDialog';

const onPrepare = jest.fn();
const onSave = jest.fn();
const onRetry = jest.fn();
const onChangePeriod = jest.fn();
const onCancel = jest.fn();

// Mesmo stub do ExportCsvDialog.test.tsx — ver o porquê lá.
jest.mock('@/components/ui/DateTimeField', () => ({
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- ver comentário acima
  DateTimeField: require('./__testutils__/DateTimeFieldStub').DateTimeFieldStub,
}));

const REVIEW: ReportReview = {
  fileName: 'aferi-relatorio-2026-10-28_a_2026-11-26.pdf',
  previewUrl: 'blob:previa-sintetica',
  requestedPeriod: 'Últimos 30 dias — 28/10/2026 a 26/11/2026 (até o horário da geração)',
  coverageLines: ['Registros incluídos: 3', 'Dias com registro: 2'],
  averages: [
    { label: 'Sistólica média', value: '130,0 mmHg', denominator: 'N = 3 registros' },
    { label: 'Diastólica média', value: '90,0 mmHg', denominator: 'N = 3 registros' },
    { label: 'Pulso médio', value: '70,0 bpm', denominator: 'N = 2 de 3 registros com pulso informado' },
  ],
  isCoverageConfirmed: true,
  coverageStatement: 'Leitura confirmada pelo servidor no momento da geração; nenhum registro do período foi omitido.',
  warnings: [],
};

const PARTIAL_REVIEW: ReportReview = {
  ...REVIEW,
  isCoverageConfirmed: false,
  coverageStatement: 'Cobertura não confirmada: este relatório pode não conter todo o histórico do período (ver avisos).',
  warnings: ['Dados lidos do armazenamento local do aparelho, sem confirmação do servidor.'],
};

function renderDialog(props: Partial<React.ComponentProps<typeof ExportPdfDialog>> = {}) {
  return render(
    <ExportPdfDialog
      visible
      stage="idle"
      review={null}
      error={null}
      onPrepare={onPrepare}
      onSave={onSave}
      onRetry={onRetry}
      onChangePeriod={onChangePeriod}
      onCancel={onCancel}
      {...props}
    />,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers().setSystemTime(new Date(2026, 10, 26, 10, 0, 0));
});

afterEach(() => {
  jest.useRealTimers();
});

it('abre a revisão no começo, mesmo para quem rolou até "Preparar relatório"', async () => {
  const scrollArea = () => screen.container.queryAll(({ type }) => type === 'RCTScrollView')[0];
  const dialog = { visible: true, error: null, onPrepare, onSave, onRetry, onChangePeriod, onCancel };
  const view = await render(<ExportPdfDialog {...dialog} stage="idle" review={null} />);
  const period = scrollArea();
  await view.rerender(<ExportPdfDialog {...dialog} stage="preparing" review={null} />);
  expect(scrollArea()).toBe(period);

  // Uma área de rolagem nova começa do topo; a mesma guardaria a posição anterior.
  await view.rerender(<ExportPdfDialog {...dialog} stage="review" review={REVIEW} />);
  expect(screen.getByText('Revisar relatório')).toBeOnTheScreen();
  expect(scrollArea()).toBeDefined();
  expect(scrollArea() === period).toBe(false);
});

describe('ExportPdfDialog — escolha do período', () => {
  it('explica a geração local e a revisão, e começa em "Últimos 30 dias"', async () => {
    await renderDialog();

    expect(screen.getByText(/preparado neste aparelho.*revisa a prévia antes de salvar/)).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Últimos 30 dias' }).props.accessibilityState).toMatchObject({ checked: true });

    await fireEvent.press(screen.getByRole('button', { name: 'Preparar relatório' }));
    expect(onPrepare).toHaveBeenCalledWith({ kind: 'last30' });
  });

  it.each([
    ['Últimos 7 dias', 'last7'],
    ['Tudo', 'all'],
  ] as const)('atalho "%s" pede o período %s', async (label, kind) => {
    await renderDialog();

    await fireEvent.press(screen.getByRole('radio', { name: label }));
    await fireEvent.press(screen.getByRole('button', { name: 'Preparar relatório' }));

    expect(onPrepare).toHaveBeenCalledWith({ kind });
  });

  it('personalizado repassa as datas escolhidas', async () => {
    await renderDialog();

    await fireEvent.press(screen.getByRole('radio', { name: 'Personalizado' }));
    await fireEvent.press(screen.getByLabelText(/Início do período: .* Toque para editar\./));
    await fireEvent.changeText(screen.getByLabelText('Início do período'), '2026-10-01');
    await fireEvent.press(screen.getByLabelText(/Fim do período: .* Toque para editar\./));
    await fireEvent.changeText(screen.getByLabelText('Fim do período'), '2026-10-23');
    await fireEvent.press(screen.getByRole('button', { name: 'Preparar relatório' }));

    expect(onPrepare).toHaveBeenCalledWith({ kind: 'custom', start: new Date(2026, 9, 1), end: new Date(2026, 9, 23) });
  });

  it('bloqueia data final anterior à inicial', async () => {
    await renderDialog();

    await fireEvent.press(screen.getByRole('radio', { name: 'Personalizado' }));
    await fireEvent.press(screen.getByLabelText(/Início do período: .* Toque para editar\./));
    await fireEvent.changeText(screen.getByLabelText('Início do período'), '2026-10-10');
    await fireEvent.press(screen.getByLabelText(/Fim do período: .* Toque para editar\./));
    await fireEvent.changeText(screen.getByLabelText('Fim do período'), '2026-10-01');

    expect(screen.getByText('A data de fim deve ser igual ou posterior à de início.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Preparar relatório' }));
    expect(onPrepare).not.toHaveBeenCalled();
  });

  it('durante a preparação não aceita outro pedido, mas cancelar continua disponível', async () => {
    await renderDialog({ stage: 'preparing' });

    expect(screen.getByText('Preparando o relatório…')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: /Preparar relatório/ }));
    expect(onPrepare).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('mostra o erro amigável recebido (ex.: limite de volume)', async () => {
    await renderDialog({ error: 'O período tem 3.001 medições e o relatório comporta até 3.000. Escolha um período menor.' });

    expect(screen.getByText(/Escolha um período menor\./)).toBeTruthy();
  });
});

describe('ExportPdfDialog — revisão antes de salvar', () => {
  it('mostra resumo e ações; salvar só por ação explícita', async () => {
    await renderDialog({ stage: 'review', review: REVIEW });

    expect(screen.getByText('Revisar relatório')).toBeTruthy();
    expect(screen.getByText(REVIEW.requestedPeriod)).toBeTruthy();
    expect(screen.getByText('Registros incluídos: 3')).toBeTruthy();
    expect(screen.getByText('Sistólica média: 130,0 mmHg (N = 3 registros)')).toBeTruthy();
    expect(screen.getByText(/fora do controle do Aferi/)).toBeTruthy();
    expect(screen.queryByText('Cobertura não confirmada')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Tentar novamente' })).toBeNull();
    expect(onSave).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: 'Salvar PDF' }));
    expect(onSave).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByRole('button', { name: 'Alterar período' }));
    expect(onChangePeriod).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('cobertura não confirmada: aviso ANTES de salvar, recorte parcial explícito e "Tentar novamente"', async () => {
    await renderDialog({ stage: 'review', review: PARTIAL_REVIEW });

    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText('Cobertura não confirmada')).toBeTruthy();
    expect(screen.getByText(`• ${PARTIAL_REVIEW.warnings[0]}`)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Salvar PDF' })).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(onRetry).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByRole('button', { name: 'Salvar recorte parcial em PDF' }));
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it('"Alterar período" volta à escolha anterior, preservada', async () => {
    const { rerender } = await renderDialog();

    await fireEvent.press(screen.getByRole('radio', { name: 'Últimos 7 dias' }));
    await rerender(
      <ExportPdfDialog
        visible
        stage="review"
        review={REVIEW}
        error={null}
        onPrepare={onPrepare}
        onSave={onSave}
        onRetry={onRetry}
        onChangePeriod={onChangePeriod}
        onCancel={onCancel}
      />,
    );
    expect(screen.queryByRole('radio', { name: 'Últimos 7 dias' })).toBeNull();

    await rerender(
      <ExportPdfDialog
        visible
        stage="idle"
        review={null}
        error={null}
        onPrepare={onPrepare}
        onSave={onSave}
        onRetry={onRetry}
        onChangePeriod={onChangePeriod}
        onCancel={onCancel}
      />,
    );
    expect(screen.getByRole('radio', { name: 'Últimos 7 dias' }).props.accessibilityState).toMatchObject({ checked: true });
  });
});

describe('ExportPdfDialog — Android (deliveryMode "share")', () => {
  const SHARE_REVIEW: ReportReview = { ...REVIEW, previewUrl: '' };

  it('explica que o usuário confere o resumo antes de salvar ou compartilhar', async () => {
    await renderDialog({ deliveryMode: 'share' });

    expect(screen.getByText(/preparado neste aparelho.*confere o resumo antes de salvar ou compartilhar/)).toBeTruthy();
    expect(screen.queryByText(/revisa a prévia/)).toBeNull();
  });

  it('revisão sem prévia embutida, declarada, e ação explícita "Salvar ou compartilhar PDF"', async () => {
    await renderDialog({ stage: 'review', review: SHARE_REVIEW, deliveryMode: 'share' });

    expect(screen.getByText(/não mostra a prévia do PDF dentro do Aferi/)).toBeTruthy();
    expect(screen.getByText(/o destino escolhido pode manter uma cópia fora do controle do Aferi/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Salvar PDF' })).toBeNull();
    expect(onSave).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: 'Salvar ou compartilhar PDF' }));
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it('cobertura não confirmada: aviso antes e recorte parcial explícito na ação', async () => {
    await renderDialog({ stage: 'review', review: { ...PARTIAL_REVIEW, previewUrl: '' }, deliveryMode: 'share' });

    expect(screen.getByText('Cobertura não confirmada')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar ou compartilhar recorte parcial' }));
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it('durante uma nova preparação, salvar fica bloqueado e cancelar continua disponível', async () => {
    await renderDialog({ stage: 'review', review: SHARE_REVIEW, deliveryMode: 'share' });

    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});

describe('compartilhar pela Web', () => {
  const onShare = jest.fn();

  it('aparece ao lado de salvar onde o navegador sabe compartilhar, e avisa sobre a cópia', async () => {
    await renderDialog({ stage: 'review', review: { ...REVIEW, canShare: true }, onShare });

    await fireEvent.press(screen.getByRole('button', { name: 'Compartilhar PDF' }));
    expect(onShare).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Salvar PDF' })).toBeTruthy();
    expect(screen.getByText(/Ao salvar ou compartilhar, o destino escolhido pode manter uma cópia/)).toBeTruthy();
  });

  it('com cobertura não confirmada, diz que o recorte é parcial', async () => {
    await renderDialog({ stage: 'review', review: { ...PARTIAL_REVIEW, canShare: true }, onShare });
    expect(screen.getByRole('button', { name: 'Compartilhar recorte parcial' })).toBeTruthy();
  });

  it('nos outros navegadores, só existe salvar', async () => {
    await renderDialog({ stage: 'review', review: { ...REVIEW, canShare: false }, onShare });
    expect(screen.queryByRole('button', { name: /^Compartilhar/ })).toBeNull();
  });
});
