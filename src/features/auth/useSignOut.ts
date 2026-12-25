import { useState } from 'react';

import type { ConfirmDialogProps } from '@/components/ui/ConfirmDialog';
import { hasUnsyncedReadings } from '@/features/readings/reading-outbox';

import { useSession } from './useSession';

const GENERIC_MESSAGE = 'Não foi possível sair. Tente novamente.';

export interface UseSignOutResult {
  requestSignOut: () => Promise<void>;
  /** Aviso a mostrar antes de sair, quando há medição que o servidor ainda não confirmou. */
  dialog: ConfirmDialogProps | null;
  isSigningOut: boolean;
  error: string | null;
}

/** Sair apaga deste aparelho o que ainda não foi enviado: nesse caso, pergunta antes. */
export function useSignOut(): UseSignOutResult {
  const { user, signOut, isLoading } = useSession();
  const [isConfirming, setIsConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function performSignOut(): Promise<void> {
    setIsConfirming(false);
    try {
      await signOut();
    } catch (signOutError) {
      setError(signOutError instanceof Error ? signOutError.message : GENERIC_MESSAGE);
    }
  }

  async function requestSignOut(): Promise<void> {
    setError(null);
    if (user !== null && (await hasUnsyncedReadings(user.uid))) {
      setIsConfirming(true);
      return;
    }
    await performSignOut();
  }

  const dialog: ConfirmDialogProps | null = isConfirming
    ? {
        visible: true,
        title: 'Há medições não enviadas',
        message:
          'Uma ou mais medições, correções ou exclusões estão guardadas só neste aparelho. Se você sair agora, elas podem se perder. Para mantê-las, conecte-se à internet e espere a sincronização antes de sair.',
        confirmLabel: 'Sair mesmo assim',
        cancelLabel: 'Continuar no app',
        isDestructive: true,
        onConfirm: () => void performSignOut(),
        onCancel: () => setIsConfirming(false),
      }
    : null;

  return { requestSignOut, dialog, isSigningOut: isLoading, error };
}
