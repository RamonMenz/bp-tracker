import { act, renderHook } from '@testing-library/react-native';
import { AppState } from 'react-native';

import type { Reading } from '@/types/models';

import { correctionDraft, newReadingDraft } from './reading-draft';
import { NOTE_MAX_LENGTH } from './reading.schema';
import { watchForReading } from './readings.repo';
import { useReadingForm, type EditableReading } from './useReadingForm';

const mockAddReading = jest.fn<Promise<string | false>, [unknown, string?]>();
const mockUpdateReading = jest.fn<Promise<boolean>, [string, unknown]>();

// useReadingForm delega a persistência a useAddReading/useUpdateReading — que, por sua vez, puxam
// useSession e todo o SDK do Firebase. Este teste é sobre o estado/validação do formulário, não
// sobre a stack de auth, então os hooks de persistência são trocados por stubs que só registram a
// chamada. Os dois precisam de stub mesmo em modo criação: o hook chama ambos (regra dos hooks),
// e é só no submit que ele escolhe qual acionar.
jest.mock('./useAddReading', () => ({
  useAddReading: () => ({ addReading: mockAddReading, isSaving: false, error: null }),
}));

jest.mock('./useUpdateReading', () => ({
  useUpdateReading: () => ({ updateReading: mockUpdateReading, isSaving: false, error: null }),
}));

jest.mock('./readings.repo', () => ({ createReadingId: jest.fn(() => 'id-novo'), watchForReading: jest.fn(() => jest.fn()) }));

jest.mock('./reading-draft', () => ({
  newReadingDraft: { load: jest.fn(() => null), save: jest.fn(), clear: jest.fn() },
  correctionDraft: { load: jest.fn(() => null), save: jest.fn(), clear: jest.fn() },
}));

function makeEditableReading(overrides: Partial<EditableReading> = {}): EditableReading {
  return {
    id: 'reading-1',
    systolic: 128,
    diastolic: 82,
    pulse: 70,
    measuredAt: new Date(2026, 7, 13, 8, 30, 0),
    createdAt: new Date(2026, 7, 13, 8, 30, 0),
    note: 'Antes do café.',
    source: 'manual',
    sessionReadings: null,
    ...overrides,
  };
}

describe('useReadingForm — campo de observação', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockAddReading.mockResolvedValue('reading-1');
    mockUpdateReading.mockResolvedValue(true);
  });

  it('começa vazio, sem erro, e não bloqueia o submit por causa dele', async () => {
    const { result } = await renderHook(() => useReadingForm());

    expect(result.current.note).toBe('');
    expect(result.current.fieldErrors.note).toBeNull();
  });

  it('repassa o texto digitado para addReading no submit', async () => {
    const { result } = await renderHook(() => useReadingForm());

    await act(async () => {
      result.current.setSystolic('120');
      result.current.setDiastolic('80');
      result.current.setNote('Medi após caminhada.');
    });

    await act(async () => {
      await result.current.submit();
    });

    expect(mockAddReading).toHaveBeenCalledTimes(1);
    expect(mockAddReading).toHaveBeenCalledWith(
      expect.objectContaining({ systolic: '120', diastolic: '80', note: 'Medi após caminhada.' }), undefined,
    );
  });

  it('limpa a observação junto com os outros campos após salvar com sucesso', async () => {
    const { result } = await renderHook(() => useReadingForm());

    await act(async () => {
      result.current.setSystolic('120');
      result.current.setDiastolic('80');
      result.current.setNote('Nota temporária');
    });

    await act(async () => {
      await result.current.submit();
    });

    expect(result.current.note).toBe('');
  });

  it('não acusa erro em observação vazia', async () => {
    const { result } = await renderHook(() => useReadingForm());

    await act(async () => {
      result.current.setNote('');
    });

    expect(result.current.fieldErrors.note).toBeNull();
  });

  it(`acusa erro amigável ao passar de ${NOTE_MAX_LENGTH} caracteres, e não a mensagem crua do Zod`, async () => {
    const { result } = await renderHook(() => useReadingForm());

    await act(async () => {
      result.current.setNote('a'.repeat(NOTE_MAX_LENGTH + 1));
    });

    expect(result.current.fieldErrors.note).toBe(`A observação deve ter no máximo ${NOTE_MAX_LENGTH} caracteres.`);
  });

  it('não acusa erro exatamente no limite de caracteres', async () => {
    const { result } = await renderHook(() => useReadingForm());

    await act(async () => {
      result.current.setNote('a'.repeat(NOTE_MAX_LENGTH));
    });

    expect(result.current.fieldErrors.note).toBeNull();
  });

  /**
   * A observação é opcional (campo vazio nunca bloqueia), mas, uma vez preenchida além do
   * limite, o erro trava o Salvar do mesmo jeito que um erro de faixa em sistólica/diastólica/
   * pulso — o texto seria rejeitado pelo schema Zod de qualquer forma, então é melhor barrar
   * aqui, com a mensagem amigável já visível no campo, do que deixar o submit falhar no
   * repositório e mostrar um erro genérico por cima do que já estava sinalizado.
   */
  it('bloqueia canSubmit quando a observação excede o limite, mesmo com sistólica/diastólica válidas', async () => {
    const { result } = await renderHook(() => useReadingForm());

    await act(async () => {
      result.current.setSystolic('120');
      result.current.setDiastolic('80');
    });

    expect(result.current.canSubmit).toBe(true);

    await act(async () => {
      result.current.setNote('a'.repeat(NOTE_MAX_LENGTH + 1));
    });

    expect(result.current.canSubmit).toBe(false);
  });
});

/**
 * O CRUD nasceu sem o "U": corrigir um 210/90 digitado no lugar de 120/80 exigia excluir e
 * recriar, perdendo o `createdAt` original. O mesmo hook atende os dois modos — o que muda é a
 * semente dos campos e para onde o submit escreve.
 */
describe('useReadingForm — modo edição', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockAddReading.mockResolvedValue('reading-1');
    mockUpdateReading.mockResolvedValue(true);
  });

  it('nasce com os campos preenchidos pela medição existente, convertendo número em texto', async () => {
    const { result } = await renderHook(() => useReadingForm(makeEditableReading()));

    expect(result.current.systolic).toBe('128');
    expect(result.current.diastolic).toBe('82');
    expect(result.current.pulse).toBe('70');
    expect(result.current.note).toBe('Antes do café.');
    expect(result.current.measuredAt).toEqual(new Date(2026, 7, 13, 8, 30, 0));
  });

  it('deixa vazios os campos opcionais que a medição não tem, em vez de escrever "null"', async () => {
    const { result } = await renderHook(() => useReadingForm(makeEditableReading({ pulse: null, note: null })));

    expect(result.current.pulse).toBe('');
    expect(result.current.note).toBe('');
  });

  it('já começa podendo salvar: a medição existente é, por definição, um par válido', async () => {
    const { result } = await renderHook(() => useReadingForm(makeEditableReading()));

    expect(result.current.canSubmit).toBe(true);
  });

  it('salva pelo updateReading, com o id da medição e os valores corrigidos', async () => {
    const { result } = await renderHook(() => useReadingForm(makeEditableReading()));

    await act(async () => {
      result.current.setSystolic('120');
      result.current.setDiastolic('80');
    });

    await act(async () => {
      await result.current.submit();
    });

    expect(mockUpdateReading).toHaveBeenCalledTimes(1);
    expect(mockUpdateReading).toHaveBeenCalledWith(
      'reading-1',
      expect.objectContaining({ systolic: '120', diastolic: '80', note: 'Antes do café.' }),
    );
    // O caminho de criação não pode ser acionado por engano: seria uma medição duplicada.
    expect(mockAddReading).not.toHaveBeenCalled();
  });

  it('mantém os campos preenchidos depois de salvar — quem navega de volta é a tela', async () => {
    const { result } = await renderHook(() => useReadingForm(makeEditableReading()));

    await act(async () => {
      result.current.setSystolic('120');
    });

    let success: boolean | undefined;
    let readingId: string | null | undefined;
    await act(async () => {
      ({ success, readingId } = await result.current.submit());
    });

    expect(success).toBe(true);
    // Modo edição nunca cria documento novo — readingId é sempre null aqui, o único id envolvido
    // (initialReading.id) já era conhecido antes do submit.
    expect(readingId).toBeNull();
    expect(result.current.systolic).toBe('120');
    expect(result.current.diastolic).toBe('82');
  });

  it('não limpa nada quando a atualização falha', async () => {
    mockUpdateReading.mockResolvedValue(false);

    const { result } = await renderHook(() => useReadingForm(makeEditableReading()));
    await act(() => result.current.setSystolic('129'));

    let success: boolean | undefined;
    await act(async () => {
      ({ success } = await result.current.submit());
    });

    expect(success).toBe(false);
    expect(result.current.systolic).toBe('129');
  });

  it('aplica a mesma validação de faixa do modo criação', async () => {
    const { result } = await renderHook(() => useReadingForm(makeEditableReading()));

    await act(async () => {
      result.current.setSystolic('80');
      result.current.setDiastolic('120');
    });

    expect(result.current.fieldErrors.diastolic).toBe('Deve ser menor que a sistólica.');
    expect(result.current.canSubmit).toBe(false);
  });
});

describe('useReadingForm — edição e sessionReadings', () => {
  const SESSION: Reading['sessionReadings'] = [
    { systolic: 126, diastolic: 80, pulse: 68 },
    { systolic: 130, diastolic: 84, pulse: 72 },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    mockUpdateReading.mockResolvedValue(true);
  });

  async function submitEdit(
    reading: EditableReading,
    change: (form: ReturnType<typeof useReadingForm>) => void,
  ): Promise<unknown> {
    const { result } = await renderHook(() => useReadingForm(reading));

    await act(async () => {
      change(result.current);
    });
    await act(async () => {
      await result.current.submit();
    });

    return mockUpdateReading.mock.calls[0]?.[1];
  }

  it('editar só a observação de uma média preserva sessionReadings', async () => {
    const values = await submitEdit(makeEditableReading({ sessionReadings: SESSION }), (form) =>
      form.setNote('Outra nota.'),
    );

    expect(values).toEqual(expect.objectContaining({ note: 'Outra nota.', sessionReadings: SESSION }));
  });

  it('editar só o horário de uma média preserva sessionReadings', async () => {
    const values = await submitEdit(makeEditableReading({ sessionReadings: SESSION }), (form) =>
      form.setMeasuredAt(new Date(2026, 7, 13, 9, 0, 0)),
    );

    expect(values).toEqual(expect.objectContaining({ sessionReadings: SESSION }));
  });

  it('mudar a sistólica de uma média envia sessionReadings null', async () => {
    const values = await submitEdit(makeEditableReading({ sessionReadings: SESSION }), (form) =>
      form.setSystolic('129'),
    );

    expect(values).toEqual(expect.objectContaining({ systolic: '129', sessionReadings: null }));
  });

  it('mudar a diastólica ou o pulso de uma média também envia null', async () => {
    const diastolicChange = await submitEdit(makeEditableReading({ sessionReadings: SESSION }), (form) =>
      form.setDiastolic('81'),
    );
    expect(diastolicChange).toEqual(expect.objectContaining({ sessionReadings: null }));

    mockUpdateReading.mockClear();

    const pulseChange = await submitEdit(makeEditableReading({ sessionReadings: SESSION }), (form) =>
      form.setPulse(''),
    );
    expect(pulseChange).toEqual(expect.objectContaining({ sessionReadings: null }));
  });

  it('digitar o mesmo valor com zero à esquerda não conta como mudança (comparação numérica)', async () => {
    await submitEdit(makeEditableReading({ sessionReadings: SESSION }), (form) => form.setSystolic('0128'));

    expect(mockUpdateReading).not.toHaveBeenCalled();
  });

  it('diz o que a pessoa mudou, para não desfazer a correção feita em outro aparelho', async () => {
    const changes: [(form: ReturnType<typeof useReadingForm>) => void, string[]][] = [
      [(form) => form.setNote(''), ['note']],
      [(form) => form.setPulse(''), ['values']],
      [(form) => form.setMeasuredAt(new Date(2026, 7, 13, 9, 0, 0)), ['measuredAt']],
      [(form) => { form.setNote('Outra.'); form.setDiastolic('81'); }, ['values', 'note']],
    ];
    for (const [change, changed] of changes) {
      mockUpdateReading.mockClear();
      expect(await submitEdit(makeEditableReading(), change)).toMatchObject({ changed });
    }
  });

  it('a correção que chega de outro aparelho com o formulário aberto não conta como mudança da pessoa', async () => {
    const { result, rerender } = await renderHook(({ reading }: { reading: EditableReading }) => useReadingForm(reading), {
      initialProps: { reading: makeEditableReading() },
    });
    await rerender({ reading: makeEditableReading({ systolic: 120 }) });
    await act(() => result.current.setNote('Outra.'));
    await act(async () => { await result.current.submit(); });

    expect(mockUpdateReading.mock.calls[0]?.[1]).toMatchObject({ changed: ['note'] });
  });

  it('o campo que a pessoa não mexeu acompanha o outro aparelho; o que ela mexeu, não', async () => {
    const { result, rerender } = await renderHook(({ reading }: { reading: EditableReading }) => useReadingForm(reading), {
      initialProps: { reading: makeEditableReading() },
    });
    await act(() => result.current.setDiastolic('80'));
    await rerender({ reading: makeEditableReading({ systolic: 120, diastolic: 81, note: null }) });

    expect(result.current).toMatchObject({ systolic: '120', diastolic: '80', note: '' });
    await act(async () => { await result.current.submit(); });
    expect(mockUpdateReading.mock.calls[0]?.[1]).toMatchObject({ systolic: '120', diastolic: '80', changed: ['values'] });
  });

  it('a gravação deste aparelho, se recusada, não leva embora o que foi digitado', async () => {
    const { result, rerender } = await renderHook(({ reading }: { reading: EditableReading }) => useReadingForm(reading), {
      initialProps: { reading: makeEditableReading() },
    });
    await act(() => result.current.setSystolic('120'));
    await rerender({ reading: makeEditableReading({ systolic: 120, hasPendingWrites: true }) });
    await rerender({ reading: makeEditableReading() });

    expect(result.current.systolic).toBe('120');
  });

  it('edição de medição comum continua enviando sessionReadings null', async () => {
    const values = await submitEdit(makeEditableReading(), (form) => form.setNote('Só a nota.'));

    expect(values).toEqual(expect.objectContaining({ sessionReadings: null }));
  });
});

/** Sem `initialReading` nada muda: é o caminho de registrar da home, que não pode ter regredido. */
describe('useReadingForm — modo criação continua intacto', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockAddReading.mockResolvedValue('reading-1');
    mockUpdateReading.mockResolvedValue(true);
  });

  it('nasce vazio e salva pelo addReading, nunca pelo updateReading', async () => {
    const { result } = await renderHook(() => useReadingForm());

    expect(result.current.systolic).toBe('');
    expect(result.current.diastolic).toBe('');

    await act(async () => {
      result.current.setSystolic('120');
      result.current.setDiastolic('80');
    });

    await act(async () => {
      await result.current.submit();
    });

    expect(mockAddReading).toHaveBeenCalledTimes(1);
    expect(mockUpdateReading).not.toHaveBeenCalled();
  });

  it('continua limpando os campos após salvar, para o próximo registro', async () => {
    const { result } = await renderHook(() => useReadingForm());

    await act(async () => {
      result.current.setSystolic('120');
      result.current.setDiastolic('80');
    });

    await act(async () => {
      await result.current.submit();
    });

    expect(result.current.systolic).toBe('');
    expect(result.current.diastolic).toBe('');
  });

  it('devolve o id do documento criado quando o salvamento dá certo', async () => {
    const { result } = await renderHook(() => useReadingForm());

    await act(async () => {
      result.current.setSystolic('120');
      result.current.setDiastolic('80');
    });

    let readingId: string | null | undefined;
    await act(async () => {
      ({ readingId } = await result.current.submit());
    });

    expect(readingId).toBe('reading-1');
  });

  it('devolve readingId null quando o salvamento falha', async () => {
    mockAddReading.mockResolvedValue(false);

    const { result } = await renderHook(() => useReadingForm());

    await act(async () => {
      result.current.setSystolic('120');
      result.current.setDiastolic('80');
    });

    let success: boolean | undefined;
    let readingId: string | null | undefined;
    await act(async () => {
      ({ success, readingId } = await result.current.submit());
    });

    expect(success).toBe(false);
    expect(readingId).toBeNull();
  });
});

describe('useReadingForm — horário da medição', () => {
  const MORNING = new Date(2026, 11, 25, 8, 0);
  const AFTERNOON = new Date(2026, 11, 25, 14, 0);

  beforeEach(() => {
    jest.clearAllMocks();
    mockAddReading.mockResolvedValue('reading-1');
    jest.useFakeTimers({ now: MORNING });
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  async function fillAndSubmit(form: { current: ReturnType<typeof useReadingForm> }) {
    await act(async () => {
      form.current.setSystolic('120');
      form.current.setDiastolic('80');
    });
    let saved: Awaited<ReturnType<typeof form.current.submit>> | undefined;
    await act(async () => { saved = await form.current.submit(); });
    return saved;
  }

  it('grava a hora em que a pessoa salva, não a em que a tela abriu', async () => {
    const { result } = await renderHook(() => useReadingForm());
    jest.setSystemTime(AFTERNOON);

    const saved = await fillAndSubmit(result);
    expect(mockAddReading).toHaveBeenCalledWith(expect.objectContaining({ measuredAt: AFTERNOON }), undefined);
    // A segunda medição atualiza o mesmo documento com este horário.
    expect(saved?.measuredAt).toEqual(AFTERNOON);
  });

  it('a medição seguinte não herda o horário da anterior', async () => {
    const { result } = await renderHook(() => useReadingForm());
    await fillAndSubmit(result);
    jest.setSystemTime(AFTERNOON);
    await fillAndSubmit(result);
    expect(mockAddReading).toHaveBeenLastCalledWith(expect.objectContaining({ measuredAt: AFTERNOON }), undefined);
  });

  it('mostra a hora atual ao começar a digitar e ao voltar para o app', async () => {
    const listeners: ((state: 'active') => void)[] = [];
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
      listeners.push(listener);
      return { remove: jest.fn() };
    });
    const { result } = await renderHook(() => useReadingForm());
    expect(result.current.measuredAt).toEqual(MORNING);

    jest.setSystemTime(AFTERNOON);
    await act(async () => { listeners.forEach((listener) => listener('active')); });
    expect(result.current.measuredAt).toEqual(AFTERNOON);

    const later = new Date(2026, 11, 25, 15, 0);
    jest.setSystemTime(later);
    await act(async () => { result.current.setSystolic('1'); });
    expect(result.current.measuredAt).toEqual(later);
  });

  it('com a tela aberta, o horário mostrado acompanha o relógio, e para enquanto se escolhe outro', async () => {
    const { result } = await renderHook(() => useReadingForm());
    await act(() => jest.advanceTimersByTime(3 * 60_000));
    expect(result.current.measuredAt).toEqual(new Date(MORNING.getTime() + 3 * 60_000));

    // O seletor recomeçaria do zero a cada valor novo.
    await act(() => result.current.setIsPickingTime(true));
    const shown = result.current.measuredAt;
    await act(() => jest.advanceTimersByTime(3 * 60_000));
    expect(result.current.measuredAt).toBe(shown);
  });

  it('respeita o horário escolhido à mão, só para aquela medição', async () => {
    const { result } = await renderHook(() => useReadingForm());
    const chosen = new Date(2026, 11, 25, 7, 15);
    await act(async () => { result.current.setMeasuredAt(chosen); });
    jest.setSystemTime(AFTERNOON);
    await fillAndSubmit(result);
    expect(mockAddReading).toHaveBeenLastCalledWith(expect.objectContaining({ measuredAt: chosen }), undefined);
    expect(result.current.measuredAt).toEqual(AFTERNOON);
  });
});

describe('useReadingForm — página recarregada no meio da digitação', () => {
  const CHOSEN = new Date(2026, 11, 29, 7, 15);
  const DRAFT = { systolic: '128', diastolic: '82', pulse: '70', note: 'sintética', chosenAt: CHOSEN.getTime() };

  beforeEach(() => {
    jest.clearAllMocks();
    mockAddReading.mockResolvedValue('reading-1');
  });

  it('volta com o que estava digitado e avisa, até a medição ser salva', async () => {
    jest.mocked(newReadingDraft.load).mockReturnValueOnce(DRAFT);
    const { result } = await renderHook(() => useReadingForm(undefined, 'ana'));
    expect(newReadingDraft.load).toHaveBeenCalledWith('ana');
    expect(result.current).toMatchObject({ systolic: '128', diastolic: '82', pulse: '70', note: 'sintética', measuredAt: CHOSEN, isRestored: true });
    expect(mockAddReading).not.toHaveBeenCalled();

    await act(async () => { await result.current.submit(); });
    expect(mockAddReading).toHaveBeenCalledWith(expect.objectContaining({ systolic: '128', measuredAt: CHOSEN }), 'id-novo');
    expect(newReadingDraft.clear).toHaveBeenCalledTimes(1);
    expect(newReadingDraft.save).toHaveBeenLastCalledWith('ana', null);
    expect(result.current).toMatchObject({ systolic: '', isRestored: false });
  });

  it('guarda a cada mudança, e mantém se a gravação falhar', async () => {
    const { result } = await renderHook(() => useReadingForm(undefined, 'ana'));
    expect(result.current.isRestored).toBe(false);
    await act(async () => { result.current.setSystolic('120'); });
    await act(async () => { result.current.setDiastolic('80'); });
    const typed = { systolic: '120', diastolic: '80' };
    expect(newReadingDraft.save).toHaveBeenLastCalledWith('ana', typed);

    mockAddReading.mockResolvedValueOnce(false);
    await act(async () => { await result.current.submit(); });
    expect(newReadingDraft.clear).not.toHaveBeenCalled();
    expect(newReadingDraft.save).toHaveBeenLastCalledWith('ana', { ...typed, savingAs: 'id-novo' });
  });

  it('anota o id antes de gravar: a página pode recarregar antes da resposta', async () => {
    const { result } = await renderHook(() => useReadingForm(undefined, 'ana'));
    await act(async () => { result.current.setSystolic('120'); });
    await act(async () => { result.current.setDiastolic('80'); });
    mockAddReading.mockImplementationOnce(async () => {
      expect(newReadingDraft.save).toHaveBeenLastCalledWith('ana', { systolic: '120', diastolic: '80', savingAs: 'id-novo' });
      return 'id-novo';
    });
    await act(async () => { await result.current.submit(); });
    expect(mockAddReading).toHaveBeenCalledWith(expect.anything(), 'id-novo');

    // A medição seguinte não herda o id.
    await act(async () => { result.current.setSystolic('121'); });
    expect(newReadingDraft.save).toHaveBeenLastCalledWith('ana', { systolic: '121' });
  });

  it('recarregada depois de gravar, abre vazia em vez de devolver uma medição já salva', async () => {
    jest.mocked(newReadingDraft.load).mockReturnValueOnce({ ...DRAFT, savingAs: 'id-1' });
    const { result } = await renderHook(() => useReadingForm(undefined, 'ana'));
    expect(watchForReading).toHaveBeenCalledWith('ana', 'id-1', expect.any(Function));
    await act(async () => { jest.mocked(watchForReading).mock.calls[0][2](); });
    expect(result.current).toMatchObject({ systolic: '', diastolic: '', pulse: '', note: '', isRestored: false });
    expect(newReadingDraft.clear).toHaveBeenCalledTimes(1);
  });

  it('um toque em Salvar com a medição já salva, antes de os campos esvaziarem na tela, não grava nada', async () => {
    jest.mocked(newReadingDraft.load).mockReturnValueOnce({ ...DRAFT, savingAs: 'id-1' });
    const { result } = await renderHook(() => useReadingForm(undefined, 'ana'));
    const shown = result.current;
    await act(async () => {
      jest.mocked(watchForReading).mock.calls[0][2]();
      expect(await shown.submit()).toMatchObject({ success: false });
    });
    expect(mockAddReading).not.toHaveBeenCalled();

    // O mesmo no toque duplo, e a medição seguinte é gravada normalmente.
    for (const systolic of ['120', '121']) {
      await act(async () => { result.current.setSystolic(systolic); });
      await act(async () => { result.current.setDiastolic('80'); });
      const typed = result.current;
      await act(async () => { await Promise.all([typed.submit(), typed.submit()]); await typed.submit(); });
      expect(result.current.systolic).toBe('');
    }
    expect(mockAddReading.mock.calls.map(([values]) => values)).toEqual([
      expect.objectContaining({ systolic: '120' }), expect.objectContaining({ systolic: '121' }),
    ]);
  });

  it('salva de novo antes de a página saber que já estava salva, só a gravação esvazia os campos', async () => {
    jest.mocked(newReadingDraft.load).mockReturnValueOnce({ ...DRAFT, savingAs: 'id-1' });
    const { result } = await renderHook(() => useReadingForm(undefined, 'ana'));
    let finish = (_id: string) => undefined as void;
    mockAddReading.mockReturnValueOnce(new Promise((resolve) => { finish = resolve; }));
    const saving = result.current.submit();
    await act(async () => { jest.mocked(watchForReading).mock.calls[0][2](); });
    // Esvaziar já deixaria digitar a seguinte, que a gravação ainda em curso levaria ao terminar.
    expect(result.current.systolic).toBe('128');
    await act(async () => { finish('id-1'); await saving; });
    expect(result.current.systolic).toBe('');
  });

  it('recarregada sem ter gravado, devolve os números e salva com o mesmo id, mesmo corrigidos', async () => {
    jest.mocked(newReadingDraft.load).mockReturnValueOnce({ ...DRAFT, savingAs: 'id-1' });
    const { result } = await renderHook(() => useReadingForm(undefined, 'ana'));
    expect(result.current).toMatchObject({ systolic: '128', isRestored: true });
    await act(async () => { result.current.setSystolic('130'); });
    expect(newReadingDraft.save).toHaveBeenLastCalledWith('ana', { ...DRAFT, systolic: '130', savingAs: 'id-1' });
    await act(async () => { await result.current.submit(); });
    expect(mockAddReading).toHaveBeenCalledWith(expect.objectContaining({ systolic: '130' }), 'id-1');
  });

  it('a correção guarda só o que mudou, sem mexer na nova medição, e apaga ao sair da tela', async () => {
    const { result, unmount } = await renderHook(() => useReadingForm(makeEditableReading(), 'ana'));
    expect(correctionDraft.save).toHaveBeenLastCalledWith('ana', null);
    await act(async () => { result.current.setSystolic('131'); });
    await act(async () => { result.current.setNote(''); });
    await act(async () => { result.current.setMeasuredAt(CHOSEN); });
    expect(correctionDraft.save).toHaveBeenLastCalledWith('ana', { readingId: 'reading-1', systolic: '131', note: '', chosenAt: CHOSEN.getTime() });
    expect(newReadingDraft.load).not.toHaveBeenCalled();
    expect(newReadingDraft.save).not.toHaveBeenCalled();

    expect(correctionDraft.clear).not.toHaveBeenCalled();
    await unmount();
    expect(correctionDraft.clear).toHaveBeenCalledTimes(1);
  });

  it('a correção volta com o que mudou e, no resto, com a medição como está agora', async () => {
    jest.mocked(correctionDraft.load).mockReturnValueOnce({ readingId: 'reading-1', systolic: '131', note: '' });
    const { result } = await renderHook(() => useReadingForm(makeEditableReading({ diastolic: 84 }), 'ana'));
    expect(result.current).toMatchObject({ systolic: '131', diastolic: '84', pulse: '70', note: '', isRestored: true });

    mockUpdateReading.mockResolvedValueOnce(true);
    await act(async () => { await result.current.submit(); });
    expect(mockUpdateReading).toHaveBeenCalledWith('reading-1', expect.objectContaining({ systolic: '131', changed: ['values', 'note'] }));
    expect(correctionDraft.clear).toHaveBeenCalledTimes(1);
  });

  it('o que se digitou na correção de uma medição não aparece em outra', async () => {
    jest.mocked(correctionDraft.load).mockReturnValueOnce({ readingId: 'outra', systolic: '199' });
    const { result } = await renderHook(() => useReadingForm(makeEditableReading(), 'ana'));
    expect(result.current).toMatchObject({ systolic: '128', isRestored: false });
  });
});
