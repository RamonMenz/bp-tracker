import { useEffect, useRef, useState } from 'react';

import { computeSessionAverage, type SessionReading } from '@/domain/session-average';

import { secondMeasurementDraft } from './reading-draft';
import { watchForAverage } from './readings.repo';
import { useUpdateReading } from './useUpdateReading';

/**
 * Sugestão de intervalo entre as duas medições — piso da faixa "1-2 minutos" do protocolo AHA,
 * para não testar a paciência de quem só queria uma segunda leitura rápida. NUNCA bloqueia
 * (ver cabeçalho de prompts_segunda_medicao_e_onboarding_tecnica.md) — é só o texto do contador.
 */
const SUGGESTED_INTERVAL_SECONDS = 60;

/**
 * Tempo parado em cada etapa até a sessão ser encerrada. Sem ele, o convite da manhã ainda cobriria a
 * tela no lembrete seguinte, e a medição nova viraria média dentro da antiga em vez de um registro.
 */
const STEP_LIMIT_MS = 10 * 60_000;

/** Os campos da segunda medição, como estão digitados. */
export type SecondMeasurementFields = Record<'systolic' | 'diastolic' | 'pulse', string>;

const NO_FIELDS: SecondMeasurementFields = { systolic: '', diastolic: '', pulse: '' };

export type SecondMeasurementState = 'idle' | 'offer' | 'measuring' | 'summary';

/**
 * A primeira medição da sessão, com o que é preciso para depois ATUALIZAR o mesmo documento com
 * a média (em vez de criar uma segunda leitura separada — ver decisão de escopo no topo deste
 * arquivo). `note`/`measuredAt` são os valores que a atualização preserva; só o par sistólica/
 * diastólica (e o pulso, quando os dois lados o têm) muda para a média — e os valores desta
 * primeira medição entram em `sessionReadings`, junto com os da segunda.
 */
export interface FirstMeasurement extends SessionReading {
  /** Id do documento aceito pelo Firestore local, mesmo enquanto aguarda sincronização. */
  id: string;
  note: string | null;
  measuredAt: Date;
}

export interface UseSecondMeasurementFlowResult {
  state: SecondMeasurementState;
  /**
   * Segundos restantes da sugestão de espera, nunca negativo. Só é relevante em 'offer' e
   * 'measuring' — é 0 nos outros dois estados. NUNCA usado para desabilitar nada; é só o texto
   * do contador.
   */
  secondsRemaining: number;
  /**
   * Preenchido a partir de 'summary' em diante (computeSessionAverage do domínio); null nos
   * outros estados.
   */
  average: SessionReading | null;
  /**
   * Chame depois da PRIMEIRA medição salva com sucesso, com os valores JÁ CONVERTIDOS para
   * número, o id do documento e note/measuredAt (a tela deve fazer o snapshot dos campos do
   * formulário ANTES do submit assíncrono, porque useReadingForm limpa os campos para '' assim
   * que salva com sucesso). Só trata o caso 'idle' (vira a primeira medição da sessão,
   * idle→'offer', dispara o contador); em qualquer outro estado (a UI não deveria chamar nesses
   * casos, mas não lança) é NO-OP. A segunda medição não passa mais por aqui — ver
   * `submitSecondMeasurement`.
   */
  handleReadingSaved: (reading: FirstMeasurement) => void;
  /**
   * offer→'measuring'. Não reinicia o contador — ele já está rodando desde a primeira medição, o
   * tempo "sugerido" é entre as duas medições, não entre o toque no botão e a segunda.
   */
  acceptSecondMeasurement: () => void;
  /**
   * Chame com a segunda medição (só os 3 campos numéricos — sem passar pelo Firestore como
   * documento próprio). Fora de 'measuring' (ou sem uma primeira medição guardada) é NO-OP e
   * devolve `false` sem chamar updateReading. Em 'measuring', ATUALIZA o documento da primeira
   * medição (`firstReading.id`): a média das duas fica nos campos principais e as duas leituras
   * individuais ficam preservadas em `sessionReadings` (primeira → segunda), com note/measuredAt
   * originais — não cria um segundo documento. Sucesso leva measuring→'summary' com a média calculada; falha
   * mantém o estado em 'measuring', com `saveError` preenchido, para o usuário tentar de novo.
   */
  submitSecondMeasurement: (second: SessionReading) => Promise<boolean>;
  fields: SecondMeasurementFields;
  setFields: (fields: SecondMeasurementFields) => void;
  /** A página recarregou com algo digitado na segunda medição, e os campos voltaram como estavam. Só na Web. */
  isRestored: boolean;
  /**
   * Reflete o `isSaving` de useUpdateReading — só é relevante durante 'measuring', enquanto
   * `submitSecondMeasurement` está em voo.
   */
  isSaving: boolean;
  /**
   * Mensagem amigável já traduzida por useUpdateReading (nunca error.message cru — CLAUDE.md
   * §4.3) — só é relevante durante 'measuring', depois de um `submitSecondMeasurement` que falhou.
   */
  saveError: string | null;
  /**
   * De 'offer' OU 'measuring' de volta para 'idle', descartando tudo (a primeira medição já está
   * salva no Firestore de qualquer forma — só o ESTADO DA SESSÃO no cliente é descartado).
   * Disponível nos dois estados: o usuário pode desistir depois de já ter aceito.
   */
  decline: () => void;
  /** 'summary'→'idle'. Fecha o card de resumo depois que o usuário já viu a média. */
  dismissSummary: () => void;
}

/**
 * Máquina de estados da sugestão de segunda medição (protocolo AHA — Sugestão de Produto #5 do
 * roadmap): idle → offer (primeira medição salva, aguardando decisão) → measuring (usuário
 * aceitou, aguardando a segunda) → summary (média calculada) → idle. Sem UI aqui — a tela
 * consome este hook.
 *
 * A média fica no documento da primeira medição, nos campos de sempre; as duas leituras
 * individuais ficam preservadas em `sessionReadings`.
 *
 * Uma etapa parada por 10 minutos encerra a sessão: a próxima medição é um registro novo.
 *
 * Com `draftUid`, a segunda medição já aceita resiste a um recarregamento da página (ver reading-draft).
 *
 * Não bloqueia nada: `secondsRemaining` é só o texto do contador, nunca uma condição de
 * habilitar/desabilitar botão.
 */
export function useSecondMeasurementFlow(draftUid?: string): UseSecondMeasurementFlowResult {
  const update = useUpdateReading();

  const [draft, setDraft] = useState(() => (draftUid === undefined ? null : secondMeasurementDraft.load(draftUid)));
  const [state, setState] = useState<SecondMeasurementState>(draft === null ? 'idle' : 'measuring');
  const [fields, setFields] = useState(draft?.typed ?? NO_FIELDS);
  const [secondsRemaining, setSecondsRemaining] = useState(0);
  const [average, setAverage] = useState<SessionReading | null>(null);

  // Guardada para poder calcular a média quando a segunda medição chegar E para saber QUAL
  // documento atualizar (firstReading.id) — não faz parte do resultado exposto pelo hook.
  const [firstReading, setFirstReading] = useState<FirstMeasurement | null>(
    draft === null ? null : { ...draft.first, measuredAt: new Date(draft.first.measuredAt) },
  );

  const savedAt = useRef(0);
  const acceptedAt = useRef(draft?.acceptedAt ?? 0);
  const isSubmitting = useRef(false);

  // Conta pelo relógio, e não pelos disparos: com o app em segundo plano o interval fica parado, e o
  // primeiro disparo na volta precisa saber quanto tempo passou.
  useEffect(() => {
    if (state === 'idle') {
      return;
    }

    const enteredAt = state === 'measuring' ? acceptedAt.current : Date.now();
    const interval = setInterval(() => {
      const now = Date.now();
      if (now - enteredAt >= STEP_LIMIT_MS) {
        reset();
      } else if (state !== 'summary') {
        setSecondsRemaining(Math.max(0, SUGGESTED_INTERVAL_SECONDS - Math.floor((now - savedAt.current) / 1000)));
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [state]);

  useEffect(() => {
    if (draftUid === undefined || state !== 'measuring' || firstReading === null) return;
    const { id, systolic, diastolic, pulse, note, measuredAt } = firstReading;
    secondMeasurementDraft.save(draftUid, {
      acceptedAt: acceptedAt.current,
      first: { id, systolic, diastolic, pulse, note, measuredAt: measuredAt.getTime() },
      typed: fields,
    }, acceptedAt.current + STEP_LIMIT_MS);
  }, [draftUid, state, firstReading, fields]);

  // A página recarregou depois do toque em Salvar e antes da resposta. Se deu tempo de gravar, pedir a segunda
  // medição de novo faria a pessoa repetir o que já está salvo.
  const restoredId = draft?.first.id;
  useEffect(() => {
    if (draftUid === undefined || restoredId === undefined) return;
    return watchForAverage(draftUid, restoredId, (saved) => {
      // Se a pessoa já salvou de novo, quem mostra o resultado é aquela gravação.
      if (!isSubmitting.current) showSummary(saved);
    });
  }, [draftUid, restoredId]);

  function showSummary(saved: SessionReading): void {
    // Já, e não quando o resumo fechar: recarregar neste intervalo traria de volta uma medição salva.
    secondMeasurementDraft.clear();
    setDraft(null);
    setAverage(saved);
    setState('summary');
  }

  function reset(): void {
    secondMeasurementDraft.clear();
    setFields(NO_FIELDS);
    setDraft(null);
    setState('idle');
    setFirstReading(null);
    setAverage(null);
    setSecondsRemaining(0);
  }

  function handleReadingSaved(reading: FirstMeasurement): void {
    if (state === 'idle') {
      savedAt.current = Date.now();
      setFirstReading(reading);
      setSecondsRemaining(SUGGESTED_INTERVAL_SECONDS);
      setState('offer');
      return;
    }

    // Qualquer outro estado ('offer', 'measuring', 'summary'): a segunda medição não passa mais
    // por aqui (ver submitSecondMeasurement) — a UI não deveria chamar handleReadingSaved nesses
    // casos, e a função é NO-OP em vez de lançar.
  }

  /**
   * Segunda medição: ATUALIZA o documento da primeira (firstReading.id) com a média das duas nos
   * campos de sempre e as duas leituras em `sessionReadings`, em vez de criar um segundo
   * documento — note/measuredAt da primeira medição são preservados.
   */
  async function submitSecondMeasurement(second: SessionReading): Promise<boolean> {
    if (state !== 'measuring' || firstReading === null) {
      return false;
    }

    const nextAverage = computeSessionAverage(firstReading, second);

    isSubmitting.current = true;
    const success = await update.updateReading(firstReading.id, {
      systolic: String(nextAverage.systolic),
      diastolic: String(nextAverage.diastolic),
      pulse: nextAverage.pulse === null ? '' : String(nextAverage.pulse),
      note: firstReading.note ?? '',
      measuredAt: firstReading.measuredAt,
      sessionReadings: [
        { systolic: firstReading.systolic, diastolic: firstReading.diastolic, pulse: firstReading.pulse },
        { systolic: second.systolic, diastolic: second.diastolic, pulse: second.pulse },
      ],
      changed: ['values'],
    });

    isSubmitting.current = false;

    if (success) showSummary(nextAverage);

    return success;
  }

  function acceptSecondMeasurement(): void {
    if (state !== 'offer') {
      return;
    }

    acceptedAt.current = Date.now();
    setState('measuring');
  }

  function decline(): void {
    if (state !== 'offer' && state !== 'measuring') {
      return;
    }

    reset();
  }

  function dismissSummary(): void {
    if (state !== 'summary') {
      return;
    }

    reset();
  }

  return {
    state,
    secondsRemaining,
    average,
    handleReadingSaved,
    acceptSecondMeasurement,
    submitSecondMeasurement,
    fields,
    setFields,
    isRestored: draft !== null && Object.values(draft.typed).some((value) => value !== ''),
    isSaving: update.isSaving,
    saveError: update.error,
    decline,
    dismissSummary,
  };
}
