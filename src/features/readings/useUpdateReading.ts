import { useRef, useState } from 'react';
import { ZodError } from 'zod';

import { useSession } from '@/features/auth/useSession';
import type { ReadingInput } from '@/types/models';

import { trackReadingSync } from './reading-sync-status';
import { parseReadingInput } from './reading.schema';
import { updateReading as persistUpdate } from './readings.repo';
import type { ReadingFormValues } from './useAddReading';

export interface UseUpdateReadingResult {
  updateReading: (readingId: string, values: ReadingFormValues) => Promise<boolean>;
  isSaving: boolean;
  error: string | null;
}

const INVALID_MESSAGE = 'Confira os valores da medição.';
const NOT_SIGNED_IN_MESSAGE = 'Sessão expirada. Faça login novamente.';
const GENERIC_MESSAGE = 'Não foi possível salvar sua medição. Tente novamente.';

export function useUpdateReading(completeLocally = false): UseUpdateReadingResult {
  const { user, sessionEpoch, getSessionEpoch } = useSession();
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const saving = useRef(false);

  async function updateReading(readingId: string, values: ReadingFormValues): Promise<boolean> {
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

      if (completeLocally && sessionEpoch) {
        await persistUpdate(user.uid, readingId, input, write => trackReadingSync(sessionEpoch, write));
      } else {
        await persistUpdate(user.uid, readingId, input);
      }
      return !sessionEpoch || getSessionEpoch() === sessionEpoch;
    } catch (persistError) {
      setError(persistError instanceof Error ? persistError.message : GENERIC_MESSAGE);
      return false;
    } finally {
      saving.current = false;
      setIsSaving(false);
    }
  }

  return { updateReading, isSaving, error };
}
