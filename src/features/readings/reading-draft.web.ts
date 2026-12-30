import { z } from 'zod';

import { logError } from '@/lib/logger';

import { NOTE_MAX_LENGTH } from './reading.schema';

const DRAFT_KEY = 'bp-tracker:reading-draft';
/** Contado da última mudança. */
export const DRAFT_LIFETIME_MS = 30 * 60_000;

const digits = z.string().regex(/^\d{0,3}$/);
const draftSchema = z.object({
  systolic: digits,
  diastolic: digits,
  pulse: digits,
  note: z.string().max(NOTE_MAX_LENGTH),
  /** Só o horário escolhido à mão, em milissegundos: sem escolha, a medição é da hora em que for salva. */
  chosenAt: z.number().nullable(),
});
const storedSchema = z.object({ uid: z.string(), changedAt: z.number(), draft: draftSchema });

/** O que está digitado e ainda não foi salvo. */
export type ReadingDraft = z.infer<typeof draftSchema>;

let expiry: ReturnType<typeof setTimeout> | undefined;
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

function readStored(): z.infer<typeof storedSchema> | null {
  const text = sessionStorage.getItem(DRAFT_KEY);
  if (text === null) return null;
  const parsed = storedSchema.safeParse(JSON.parse(text));
  const age = parsed.success ? Date.now() - parsed.data.changedAt : -1;
  // Idade negativa: o relógio voltou, e não dá para saber quanto tempo passou.
  return parsed.success && age >= 0 && age < DRAFT_LIFETIME_MS ? parsed.data : null;
}

function scheduleExpiry(changedAt: number): void {
  clearTimeout(expiry);
  expiry = setTimeout(clearReadingDraft, changedAt + DRAFT_LIFETIME_MS - Date.now());
}

/**
 * O que esta conta digitou e não salvou, se a página recarregou no meio. Fica no `sessionStorage`, que é só desta
 * aba e nunca é enviado: pressão é dado de saúde, por isso o prazo curto e a limpeza ao salvar e ao sair.
 */
export function loadReadingDraft(uid: string): ReadingDraft | null {
  const stored = attempt(readStored, null);
  if (stored === null || stored.uid !== uid) {
    clearReadingDraft();
    return null;
  }
  scheduleExpiry(stored.changedAt);
  return stored.draft;
}

export function saveReadingDraft(uid: string, draft: ReadingDraft): void {
  if (Object.values(draft).every((value) => value === '' || value === null)) {
    clearReadingDraft();
    return;
  }
  attempt(() => {
    const stored = readStored();
    // Recarregar sem mudar nada não renova o prazo.
    if (stored?.uid === uid && JSON.stringify(stored.draft) === JSON.stringify(draft)) return;
    const changedAt = Date.now();
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ uid, changedAt, draft }));
    scheduleExpiry(changedAt);
  }, undefined);
}

export function clearReadingDraft(): void {
  clearTimeout(expiry);
  attempt(() => sessionStorage.removeItem(DRAFT_KEY), undefined);
}

/** Ao abrir, sair ou trocar de conta: nada do que outra pessoa digitou continua na aba. */
export function clearReadingDraftExcept(uid: string | null): void {
  if (attempt(readStored, null)?.uid !== uid) clearReadingDraft();
}
