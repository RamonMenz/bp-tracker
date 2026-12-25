import { useRef, useState } from 'react';

import { useSession } from '@/features/auth/useSession';

import { deleteReading as persistDelete } from './readings.repo';

export interface UseDeleteReadingResult {
  deleteReading: (readingId: string) => Promise<boolean>;
  /** Exclusões que o servidor ainda não confirmou; sem rede, podem ser várias. */
  deletingIds: ReadonlySet<string>;
  error: string | null;
}

const NOT_SIGNED_IN_MESSAGE = 'Sessão expirada. Faça login novamente.';
const GENERIC_MESSAGE = 'Não foi possível excluir a medição. Tente novamente.';

export function useDeleteReading(): UseDeleteReadingResult {
  const { user } = useSession();
  const [deletingIds, setDeletingIds] = useState<ReadonlySet<string>>(new Set());
  const inFlight = useRef(new Set<string>());
  const [error, setError] = useState<string | null>(null);

  async function deleteReading(readingId: string): Promise<boolean> {
    if (user === null) {
      setError(NOT_SIGNED_IN_MESSAGE);
      return false;
    }

    if (inFlight.current.has(readingId)) return false;

    setError(null);
    inFlight.current.add(readingId);
    setDeletingIds(new Set(inFlight.current));

    try {
      await persistDelete(user.uid, readingId);
      return true;
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : GENERIC_MESSAGE);
      return false;
    } finally {
      inFlight.current.delete(readingId);
      setDeletingIds(new Set(inFlight.current));
    }
  }

  return { deleteReading, deletingIds, error };
}
