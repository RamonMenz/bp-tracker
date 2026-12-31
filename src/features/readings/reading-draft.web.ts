import { z } from 'zod';

import { logError } from '@/lib/logger';

import { NOTE_MAX_LENGTH } from './reading.schema';

/** Contado da última mudança. */
export const DRAFT_LIFETIME_MS = 30 * 60_000;

const digits = z.string().regex(/^\d{0,3}$/);
const draftSchema = z.object({
  systolic: digits.optional(),
  diastolic: digits.optional(),
  pulse: digits.optional(),
  note: z.string().max(NOTE_MAX_LENGTH).optional(),
  /** Só o horário escolhido à mão, em milissegundos: sem escolha, a medição é da hora em que for salva. */
  chosenAt: z.number().optional(),
  /** Salvar já foi tocado: o id com que a medição foi, ou não, gravada antes de a página recarregar. */
  savingAs: z.string().optional(),
});
const secondSchema = z.object({
  acceptedAt: z.number(),
  /** A medição já salva que vai receber a média. */
  first: z.object({
    id: z.string(),
    systolic: z.number(),
    diastolic: z.number(),
    pulse: z.number().nullable(),
    note: z.string().nullable(),
    measuredAt: z.number(),
  }),
  typed: z.object({ systolic: digits, diastolic: digits, pulse: digits }),
});

/** O que está digitado e ainda não foi salvo: só os campos que mudaram. */
export type ReadingDraft = z.infer<typeof draftSchema>;
export type SecondMeasurementDraft = z.infer<typeof secondSchema>;

export interface DraftSlot<T> {
  load: (uid: string) => T | null;
  /** `null`: não há nada digitado. */
  save: (uid: string, draft: T | null, expiresAt?: number) => void;
  clear: () => void;
}

let hasLoggedFailure = false;

/** Sem o armazenamento o app funciona como antes; um aviso por abertura basta, e não um por tecla. */
function attempt<T>(action: () => T, fallback: T): T {
  try {
    return action();
  } catch {
    // Sem o erro original: ele poderia trazer um trecho do que foi digitado.
    if (!hasLoggedFailure) logError('readings.draft', new Error('Não foi possível usar o armazenamento da aba.'));
    hasLoggedFailure = true;
    return fallback;
  }
}

/**
 * O que esta conta digitou e não salvou, se a página recarregou no meio. Fica no `sessionStorage`, que é só desta
 * aba e nunca é enviado: pressão é dado de saúde, por isso o prazo curto e a limpeza ao salvar e ao sair.
 */
function createSlot<T>(key: string, schema: z.ZodType<T>): DraftSlot<T> {
  const storedSchema = z.object({ uid: z.string(), changedAt: z.number(), expiresAt: z.number(), draft: schema });
  let expiry: ReturnType<typeof setTimeout> | undefined;

  function read() {
    const text = sessionStorage.getItem(key);
    if (text === null) return null;
    const { success, data } = storedSchema.safeParse(JSON.parse(text));
    const now = Date.now();
    // Mudança no futuro: o relógio voltou, e não dá para saber quanto tempo passou.
    return success && data.changedAt <= now && now < data.expiresAt ? data : null;
  }

  function clear(): void {
    clearTimeout(expiry);
    attempt(() => sessionStorage.removeItem(key), undefined);
  }

  function scheduleExpiry(expiresAt: number): void {
    clearTimeout(expiry);
    expiry = setTimeout(clear, expiresAt - Date.now());
  }

  return {
    load(uid) {
      const stored = attempt(read, null);
      if (stored === null || stored.uid !== uid) {
        clear();
        return null;
      }
      scheduleExpiry(stored.expiresAt);
      return stored.draft;
    },
    save(uid, draft, expiresAt = Date.now() + DRAFT_LIFETIME_MS) {
      if (draft === null) {
        clear();
        return;
      }
      attempt(() => {
        const stored = read();
        // Recarregar sem mudar nada não renova o prazo.
        if (stored?.uid === uid && JSON.stringify(stored.draft) === JSON.stringify(draft)) return;
        sessionStorage.setItem(key, JSON.stringify({ uid, changedAt: Date.now(), expiresAt, draft }));
        scheduleExpiry(expiresAt);
      }, undefined);
    },
    clear,
  };
}

export const newReadingDraft = createSlot('bp-tracker:reading-draft', draftSchema);
export const correctionDraft = createSlot('bp-tracker:correction-draft', draftSchema.extend({ readingId: z.string() }));
export const secondMeasurementDraft = createSlot('bp-tracker:second-measurement-draft', secondSchema);

/** Ao abrir, sair ou trocar de conta: nada do que outra pessoa digitou continua na aba. */
export function clearReadingDraftsExcept(uid: string | null): void {
  for (const slot of [newReadingDraft, correctionDraft, secondMeasurementDraft]) {
    if (uid === null) slot.clear();
    // Ler também marca a hora de apagar, mesmo que a tela desse rascunho não seja aberta.
    else slot.load(uid);
  }
}
