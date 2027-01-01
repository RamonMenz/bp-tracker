import * as Haptics from 'expo-haptics';
import { useEffect, useMemo, useRef, useState } from 'react';

import { classifyBloodPressure, type BpCategory } from '@/domain/bp-classification';
import type { Reading } from '@/types/models';

import { correctionDraft, newReadingDraft, type ReadingDraft } from './reading-draft';
import { computeBpFieldErrors, isBpPairValid } from './reading-field-errors';
import { NOTE_MAX_LENGTH, type ReadingChange } from './reading.schema';
import { createReadingId, watchForReading } from './readings.repo';
import { useAddReading } from './useAddReading';
import { useMinuteTick } from './useMinuteTick';
import { useUpdateReading } from './useUpdateReading';

/**
 * Medição já salva, com o id do documento junto. O `Reading` do domínio não carrega o id (ele é a
 * chave do documento, não um campo dele), mas o modo edição precisa saber QUAL documento
 * atualizar — daí o par. `ReadingListItem` (de useReadings) é atribuível a este tipo.
 */
export interface EditableReading extends Reading {
  id: string;
  hasPendingWrites?: boolean;
}

export interface ReadingFieldErrors {
  systolic: string | null;
  diastolic: string | null;
  pulse: string | null;
  note: string | null;
}

export interface UseReadingFormResult {
  systolic: string;
  diastolic: string;
  pulse: string;
  note: string;
  measuredAt: Date;
  setSystolic: (value: string) => void;
  setDiastolic: (value: string) => void;
  setPulse: (value: string) => void;
  setNote: (value: string) => void;
  setMeasuredAt: (value: Date) => void;
  /** O seletor de data e hora está aberto. Enquanto isso, `measuredAt` não acompanha o relógio. */
  isPickingTime: boolean;
  setIsPickingTime: (isPicking: boolean) => void;
  fieldErrors: ReadingFieldErrors;
  /**
   * Categoria do par já digitado, ou null enquanto ele não for classificável. Sempre recalculada,
   * nunca persistida — é função pura de (systolic, diastolic), como manda o domínio.
   */
  previewCategory: BpCategory | null;
  /** false enquanto faltar campo obrigatório ou houver erro de faixa — o botão Salvar espelha isto. */
  canSubmit: boolean;
  /**
   * Cria ou atualiza, conforme o modo. `success` = gravou; é o gancho para a tela navegar depois.
   * `readingId` só é preenchido em modo CRIAÇÃO com sucesso; é `null` em modo edição ou em
   * qualquer falha. `measuredAt` é o horário gravado, que pode ser mais novo que o da tela.
   */
  submit: () => Promise<{ success: boolean; readingId: string | null; measuredAt: Date }>;
  isSaving: boolean;
  submitError: string | null;
  /** A página recarregou no meio da digitação, e os campos voltaram como estavam. Só na Web, até salvar. */
  isRestored: boolean;
}

// Mesma regra dos campos numéricos: só acusa erro quando o conteúdo já ultrapassa o limite, nunca
// num campo vazio (a observação é opcional).
function noteError(value: string, maxLength: number): string | null {
  if (value.length <= maxLength) {
    return null;
  }

  return `A observação deve ter no máximo ${maxLength} caracteres.`;
}

/** Campo numérico do formulário é string; `null`/ausente (pulso não informado) vira campo vazio. */
function numberToField(value: number | null | undefined): string {
  return value === null || value === undefined ? '' : String(value);
}

/** Compara como número (o campo é string): '082' e '82' são o mesmo valor; pulso vazio = null. */
function hasSameBpValues(
  reading: Reading,
  values: { systolic: string; diastolic: string; pulse: string },
): boolean {
  return (
    Number(values.systolic) === reading.systolic &&
    Number(values.diastolic) === reading.diastolic &&
    (values.pulse === '' ? null : Number(values.pulse)) === reading.pulse
  );
}

/** Só o que a pessoa mudou: o resto volta da medição, que pode ter sido corrigida em outro aparelho. */
function changedFields(current: Required<Omit<ReadingDraft, 'chosenAt' | 'savingAs'>> & { chosenAt: Date | null }, original?: Reading): ReadingDraft | null {
  const draft: ReadingDraft = {
    ...(current.systolic !== numberToField(original?.systolic) && { systolic: current.systolic }),
    ...(current.diastolic !== numberToField(original?.diastolic) && { diastolic: current.diastolic }),
    ...(current.pulse !== numberToField(original?.pulse) && { pulse: current.pulse }),
    ...(current.note !== (original?.note ?? '') && { note: current.note }),
    ...(current.chosenAt && current.chosenAt.getTime() !== original?.measuredAt.getTime() && { chosenAt: current.chosenAt.getTime() }),
  };
  return Object.keys(draft).length === 0 ? null : draft;
}

function loadDraft(uid: string, readingId?: string): ReadingDraft | null {
  if (readingId === undefined) return newReadingDraft.load(uid);
  const draft = correctionDraft.load(uid);
  return draft?.readingId === readingId ? draft : null;
}

function isSameReading(a: Reading, b: Reading): boolean {
  return a.systolic === b.systolic && a.diastolic === b.diastolic && a.pulse === b.pulse && a.note === b.note
    && a.measuredAt.getTime() === b.measuredAt.getTime()
    && JSON.stringify(a.sessionReadings) === JSON.stringify(b.sessionReadings);
}

/**
 * Estado e validação do formulário de medição, em dois modos.
 *
 * Sem `initialReading` é o modo criação: campos vazios, `measuredAt` = agora, salva via
 * `useAddReading`. Com `initialReading` é o modo edição: campos pré-preenchidos com a medição
 * existente, salva via `useUpdateReading` no documento daquele id.
 *
 * A validação daqui é de FEEDBACK — mensagens curtas por campo, calculadas a cada tecla, para o
 * usuário corrigir antes de tentar salvar. Ela não substitui o schema Zod: os hooks de escrita
 * continuam sendo o portão único de entrada no repositório (o MESMO schema nos dois modos), e as
 * faixas usadas aqui são importadas de `reading.schema` justamente para as duas camadas não
 * divergirem.
 *
 * Só reporta erro em campo preenchido: acusar "valor inválido" num campo vazio que o usuário
 * ainda nem tocou é ruído, não ajuda.
 *
 * O modo é decidido na montagem: quem abre o formulário em modo edição deve montá-lo apenas depois
 * de ter a medição em mãos — senão os campos nasceriam vazios e continuariam vazios. É o que a rota
 * de edição faz.
 *
 * Com `draftUid`, o que está digitado resiste a um recarregamento da página (ver reading-draft). Sair da correção,
 * salvando ou não, descarta o que havia nela.
 */
export function useReadingForm(initialReading?: EditableReading, draftUid?: string): UseReadingFormResult {
  const add = useAddReading();
  const update = useUpdateReading();

  // Os dois hooks são sempre chamados (regra dos hooks), mas só um deles é acionado no submit.
  const isEditing = initialReading !== undefined;

  // A medição como veio do servidor: é em relação a ela que se sabe o que a pessoa mudou.
  const [original, setOriginal] = useState(initialReading);
  const [draft, setDraft] = useState(() => (draftUid === undefined ? null : loadDraft(draftUid, initialReading?.id)));
  const [systolic, setSystolic] = useState(() => draft?.systolic ?? numberToField(initialReading?.systolic));
  const [diastolic, setDiastolic] = useState(() => draft?.diastolic ?? numberToField(initialReading?.diastolic));
  const [pulse, setPulse] = useState(() => draft?.pulse ?? numberToField(initialReading?.pulse));
  const [note, setNote] = useState(() => draft?.note ?? initialReading?.note ?? '');
  // Sem escolha manual, a medição é de "agora", e agora é quando ela é salva: a tela fica montada com o
  // app em segundo plano, e o horário em que abriu pode ser o da medição anterior, horas antes.
  const [chosenAt, setChosenAt] = useState<Date | null>(() =>
    draft?.chosenAt !== undefined ? new Date(draft.chosenAt) : (initialReading?.measuredAt ?? null),
  );
  const [shownNow, setShownNow] = useState(() => new Date());
  const measuredAt = chosenAt ?? shownNow;
  const [isPickingTime, setIsPickingTime] = useState(false);
  /**
   * A medição nova que está nestes campos: o id com que é gravada e em que ponto está. Depois de salva, vale até os
   * campos esvaziarem na tela. Antes disso, outro toque em Salvar ainda leva estes números, e ao terminar esvaziaria
   * o que já fosse da medição seguinte.
   */
  const attempt = useRef<{ id?: string; status: 'open' | 'saving' | 'saved' }>({ id: draft?.savingAs, status: 'open' });

  // Corrigida em outro aparelho com o formulário aberto: o que ninguém mexeu aqui passa a mostrar o valor novo.
  // A gravação deste aparelho não conta: se for recusada, a medição volta atrás, e o que foi digitado tem de ficar.
  if (original && initialReading && !initialReading.hasPendingWrites && !isSameReading(original, initialReading)) {
    setOriginal(initialReading);
    if (systolic === numberToField(original.systolic)) setSystolic(numberToField(initialReading.systolic));
    if (diastolic === numberToField(original.diastolic)) setDiastolic(numberToField(initialReading.diastolic));
    if (pulse === numberToField(original.pulse)) setPulse(numberToField(initialReading.pulse));
    if (note === (original.note ?? '')) setNote(initialReading.note ?? '');
    if (chosenAt?.getTime() === original.measuredAt.getTime()) setChosenAt(initialReading.measuredAt);
  }

  // Com o seletor aberto, um valor novo o faria recomeçar.
  useMinuteTick(() => setShownNow(new Date()), chosenAt === null && !isPickingTime);

  useEffect(() => {
    const changed = changedFields({ systolic, diastolic, pulse, note, chosenAt }, original);
    if (changed === null && attempt.current.status !== 'saving') attempt.current = { status: 'open' };
    if (draftUid === undefined) return;
    if (original === undefined) newReadingDraft.save(draftUid, changed && { ...changed, savingAs: attempt.current.id });
    else correctionDraft.save(draftUid, changed && { ...changed, readingId: original.id });
  }, [draftUid, original, systolic, diastolic, pulse, note, chosenAt]);

  // Recarregar a página não passa por aqui: só cancelar, salvar ou trocar de tela.
  useEffect(() => (isEditing ? () => correctionDraft.clear() : undefined), [isEditing]);

  // A página recarregou depois do toque em Salvar e antes da resposta. Se deu tempo de gravar, devolver os números
  // faria a pessoa salvar a mesma medição de novo.
  useEffect(() => {
    const readingId = attempt.current.id;
    if (draftUid === undefined || readingId === undefined) return;
    return watchForReading(draftUid, readingId, () => {
      // Se a pessoa já salvou de novo, com o mesmo id, quem esvazia os campos é aquela gravação.
      if (attempt.current.id !== readingId || attempt.current.status !== 'open') return;
      attempt.current.status = 'saved';
      newReadingDraft.clear();
      startOver();
    });
  }, [draftUid]);

  function startOver(): void {
    setSystolic('');
    setDiastolic('');
    setPulse('');
    setNote('');
    setChosenAt(null);
    setShownNow(new Date());
    setDraft(null);
  }

  function handleSystolicChange(value: string): void {
    // Também cobre o app que ficou aberto na tela, sem sair do primeiro plano.
    if (systolic === '' && value !== '') setShownNow(new Date());
    setSystolic(value);
  }

  // As regras dos três campos numéricos moram em reading-field-errors.ts — as MESMAS que o pop-up
  // da segunda medição usa, para "sistólica maior que a diastólica" não existir em duas cópias.
  const fieldErrors = useMemo<ReadingFieldErrors>(
    () => ({
      ...computeBpFieldErrors({ systolic, diastolic, pulse }),
      note: noteError(note, NOTE_MAX_LENGTH),
    }),
    [systolic, diastolic, pulse, note],
  );

  const isPairValid = isBpPairValid({ systolic, diastolic, pulse }, fieldErrors);

  const previewCategory = isPairValid ? classifyBloodPressure(Number(systolic), Number(diastolic)) : null;

  // O pulso e a observação são opcionais, mas, uma vez preenchidos, um erro neles trava o Salvar
  // do mesmo jeito que um erro de faixa nos campos obrigatórios — o texto além do limite seria
  // rejeitado pelo schema Zod de qualquer forma, e é melhor barrar aqui, com a mensagem amigável
  // já visível no campo, do que deixar o submit falhar e mostrar o erro genérico do repositório.
  const canSubmit = isPairValid && fieldErrors.pulse === null && fieldErrors.note === null;

  async function submit(): Promise<{ success: boolean; readingId: string | null; measuredAt: Date }> {
    const savedAt = chosenAt ?? new Date();
    const values = { systolic, diastolic, pulse, note, measuredAt: savedAt };

    if (original !== undefined) {
      // Se sistólica/diastólica/pulso mudaram, o valor deixou de ser a média daquelas leituras e
      // vira correção manual — as leituras da sessão saem (null); observação/horário preservam.
      const hasSameValues = hasSameBpValues(original, values);
      const changed: ReadingChange[] = [];
      if (!hasSameValues) changed.push('values');
      if (note !== (original.note ?? '')) changed.push('note');
      if (savedAt.getTime() !== original.measuredAt.getTime()) changed.push('measuredAt');
      if (changed.length === 0) return { success: true, readingId: null, measuredAt: savedAt };

      const sessionReadings = hasSameValues ? original.sessionReadings : null;
      const success = await update.updateReading(original.id, { ...values, sessionReadings, changed });
      if (success) correctionDraft.clear();
      return { success, readingId: null, measuredAt: savedAt };
    }

    if (attempt.current.status !== 'open') return { success: false, readingId: null, measuredAt: savedAt };
    attempt.current.status = 'saving';
    if (draftUid !== undefined) {
      attempt.current.id ??= createReadingId(draftUid);
      newReadingDraft.save(draftUid, { ...changedFields({ systolic, diastolic, pulse, note, chosenAt }), savingAs: attempt.current.id });
    }
    const result = await add.addReading(values, attempt.current.id);
    const success = result !== false;
    attempt.current.status = success ? 'saved' : 'open';

    if (success) {
      // Já, e não quando os campos esvaziarem: recarregar neste intervalo traria de volta uma medição salva.
      newReadingDraft.clear();
      // Falha de háptico (aparelho sem motor, web) não pode derrubar um salvamento que deu certo.
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);

      // Só o modo criação chega até aqui (edição retorna antes, acima) — limpa os campos para o
      // próximo registro começar do zero na mesma tela. Na edição isso faria o formulário piscar
      // em branco antes da tela sair de cena; quem chamou decide o que fazer com o `success`
      // devolvido aqui (a rota de edição volta para o histórico).
      startOver();
    }

    return { success, readingId: success ? result : null, measuredAt: savedAt };
  }

  return {
    systolic,
    diastolic,
    pulse,
    note,
    measuredAt,
    setSystolic: handleSystolicChange,
    setDiastolic,
    setPulse,
    setNote,
    setMeasuredAt: setChosenAt,
    isPickingTime,
    setIsPickingTime,
    fieldErrors,
    previewCategory,
    canSubmit,
    submit,
    isSaving: isEditing ? update.isSaving : add.isSaving,
    submitError: isEditing ? update.error : add.error,
    isRestored: draft !== null,
  };
}
