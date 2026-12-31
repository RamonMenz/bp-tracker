import { useRef, useState } from 'react';
import { ZodError } from 'zod';

import { useSession } from '@/features/auth/useSession';
import type { ReadingInput, SessionReadings } from '@/types/models';

import { trackReadingSync } from './reading-sync-status';
import { parseReadingInput } from './reading.schema';
import { addReading as persistReading } from './readings.repo';

export interface ReadingFormValues {
  systolic: string;
  diastolic: string;
  pulse: string;
  note: string;
  measuredAt: Date;
  /** Ausente = medição única (null). Só o fluxo da segunda medição e a edição de uma média preenchem. */
  sessionReadings?: SessionReadings | null;
}

export interface UseAddReadingResult {
  /** Repetir com o mesmo `readingId` não cria outra medição. */
  addReading: (values: ReadingFormValues, readingId?: string) => Promise<string | false>;
  isSaving: boolean;
  error: string | null;
}

const INVALID_MESSAGE = 'Confira os valores da medição.';
const NOT_SIGNED_IN_MESSAGE = 'Sessão expirada. Faça login novamente.';
const GENERIC_MESSAGE = 'Não foi possível salvar sua medição. Tente novamente.';

export function useAddReading(): UseAddReadingResult {
  const { user, sessionEpoch, getSessionEpoch } = useSession();
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const saving = useRef(false);

  async function addReading(values: ReadingFormValues, readingId?: string): Promise<string | false> {
    if (saving.current) return false;
    if (user === null) {
      setError(NOT_SIGNED_IN_MESSAGE);
      return false;
    }

    setError(null);
    saving.current = true;
    setIsSaving(true);

    try {
      const candidate = {
        systolic: values.systolic === '' ? undefined : Number(values.systolic),
        diastolic: values.diastolic === '' ? undefined : Number(values.diastolic),
        pulse: values.pulse === '' ? null : Number(values.pulse),
        note: values.note === '' ? null : values.note,
        measuredAt: values.measuredAt,
        source: 'manual' as const,
        sessionReadings: values.sessionReadings ?? null,
      };

      let input: ReadingInput;

      try {
        input = parseReadingInput(candidate);
      } catch (validationError) {
        const message =
          validationError instanceof ZodError
            ? (validationError.issues[0]?.message ?? INVALID_MESSAGE)
            : INVALID_MESSAGE;
        setError(message);
        return false;
      }

      const write = await persistReading(user.uid, input, readingId);
      if (sessionEpoch) {
        trackReadingSync(sessionEpoch, write);
        if (getSessionEpoch() !== sessionEpoch) return false;
      }
      return write.readingId;
    } catch (persistError) {
      if (!sessionEpoch || getSessionEpoch() === sessionEpoch) {
        setError(persistError instanceof Error ? persistError.message : GENERIC_MESSAGE);
      }
      return false;
    } finally {
      saving.current = false;
      setIsSaving(false);
    }
  }

  return { addReading, isSaving, error };
}
