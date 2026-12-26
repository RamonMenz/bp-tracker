import { useState } from 'react';

import type { ConfirmDialogProps } from '@/components/ui/ConfirmDialog';
import { checkUnsentOnSignOut, type UnsentOnSignOut } from '@/features/readings/readings.repo';

import { useSession } from './useSession';

const UNSENT_MESSAGE: Record<Exclude<UnsentOnSignOut, 'none'>, string> = {
  lost: 'Uma ou mais medições, correções ou exclusões estão guardadas só neste aparelho. Se você sair agora, elas podem se perder. Para mantê-las, conecte-se à internet e espere a sincronização antes de sair.',
  kept: 'Uma ou mais medições, correções ou exclusões ainda não chegaram ao servidor. Se você sair agora, elas ficam guardadas neste navegador e só serão enviadas quando você entrar nele de novo com esta conta. Se os dados do navegador forem apagados antes disso, elas se perdem.',
};
const GENERIC_MESSAGE = 'Não foi possível sair. Tente novamente.';

export interface UseSignOutResult {
  requestSignOut: () => Promise<void>;
  /** Aviso a mostrar antes de sair, quando há medição que o servidor ainda não confirmou. */
  dialog: ConfirmDialogProps | null;
  isSigningOut: boolean;
  error: string | null;
}

/** Sair com algo ainda não enviado pode perdê-lo (Android) ou adiá-lo (Web): nesse caso, pergunta antes. */
export function useSignOut(): UseSignOutResult {
  const { user, signOut } = useSession();
  const [unsent, setUnsent] = useState<UnsentOnSignOut>('none');
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function performSignOut(): Promise<void> {
    setUnsent('none');
    setIsSigningOut(true);
    try {
      await signOut();
    } catch (signOutError) {
      setError(signOutError instanceof Error ? signOutError.message : GENERIC_MESSAGE);
    } finally {
      setIsSigningOut(false);
    }
  }

  async function requestSignOut(): Promise<void> {
    setError(null);
    if (user !== null) {
      setIsSigningOut(true);
      const found = await checkUnsentOnSignOut(user.uid);
      setIsSigningOut(false);
      if (found !== 'none') {
        setUnsent(found);
        return;
      }
    }
    await performSignOut();
  }

  const dialog: ConfirmDialogProps | null = unsent !== 'none'
    ? {
        visible: true,
        title: 'Há medições não enviadas',
        message: UNSENT_MESSAGE[unsent],
        confirmLabel: 'Sair mesmo assim',
        cancelLabel: 'Continuar no app',
        isDestructive: unsent === 'lost',
        onConfirm: () => void performSignOut(),
        onCancel: () => setUnsent('none'),
      }
    : null;

  return { requestSignOut, dialog, isSigningOut, error };
}
