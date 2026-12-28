import type { User } from 'firebase/auth';
import { useEffect, useState, type ReactNode } from 'react';

import { ConfirmDialog, type ConfirmDialogProps } from '@/components/ui/ConfirmDialog';

import { deleteAccount, finishDeletionDoneElsewhere, watchPendingAccountDeletion, type AccountDeletionResult } from './deleteAccount';
import { DeleteAccountContext } from './useDeleteAccount';
import { useIsSlow } from './useIsSlow';
import { useSession } from './useSession';

/** Outro aparelho pode estar terminando a exclusão neste momento. */
const ELSEWHERE_CHECK_MS = 3_000;

interface AccountConfirmation {
  user: User;
  step: 'details' | 'confirm';
}

interface AccountOutcome {
  uid: string;
  result: AccountDeletionResult;
}

// O navegador pode sair de Ajustes assim que o perfil ou a sessão desaparecem. O diálogo fica
// junto do provedor da sessão para que a confirmação e a opção de retomar continuem acessíveis.
export function AccountDeletionProvider({ children }: { children: ReactNode }) {
  const { user, signOut, sessionEpoch, getSessionEpoch } = useSession();
  const uid = user?.uid;
  const [confirmation, setConfirmation] = useState<AccountConfirmation | null>(null);
  const [outcome, setOutcome] = useState<AccountOutcome | null>(null);
  const [pendingUid, setPendingUid] = useState<string | null>(null);
  const [deletingUid, setDeletingUid] = useState<string | null>(null);
  const [signOutError, setSignOutError] = useState(false);
  const isSlow = useIsSlow(deletingUid !== null);

  useEffect(() => {
    if (uid === undefined) return;
    return watchPendingAccountDeletion(uid, () => setPendingUid(uid));
  }, [uid]);

  const isWaitingElsewhere = uid !== undefined && pendingUid === uid && deletingUid === null;
  useEffect(() => {
    if (!isWaitingElsewhere) return undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let isActive = true;
    const check = async () => {
      // A sessão termina no meio desta espera, e o resultado precisa aparecer mesmo assim.
      if (await finishDeletionDoneElsewhere(uid)) setOutcome({ uid, result: { status: 'deleted' } });
      else if (isActive) timer = setTimeout(() => void check(), ELSEWHERE_CHECK_MS);
    };
    void check();
    return () => { isActive = false; clearTimeout(timer); };
  }, [isWaitingElsewhere, uid]);

  function requestDeletion(): void {
    if (user !== null) setConfirmation({ user, step: 'details' });
  }

  async function confirmDeletion(shouldReauthenticate = false): Promise<void> {
    if (uid === undefined || deletingUid !== null || getSessionEpoch() !== sessionEpoch) return;
    setConfirmation(null);
    setSignOutError(false);
    setDeletingUid(uid);
    try {
      const result = await deleteAccount(uid, shouldReauthenticate);
      setOutcome({ uid, result });
      if (result.status === 'deleted') setPendingUid(null);
      if (result.status === 'requires-recent-login' || (result.status === 'failed' && result.canResume)) {
        setPendingUid(uid);
      }
    } finally {
      setDeletingUid(null);
    }
  }

  async function leavePendingDeletion(): Promise<void> {
    try {
      await signOut();
      setOutcome(null);
      setSignOutError(false);
    } catch {
      setSignOutError(true);
    }
  }

  const result = outcome?.result;
  const needsRecovery = result?.status === 'requires-recent-login' || (result?.status === 'failed' && result.canResume);
  const currentOutcome = outcome?.uid === uid || (uid === undefined && needsRecovery) ? result : undefined;
  const hasPendingDeletion = uid !== undefined && (pendingUid === uid || (outcome?.uid === uid && needsRecovery));
  const isReauthRequired = currentOutcome?.status === 'requires-recent-login';
  let dialog: ConfirmDialogProps | undefined;

  if (deletingUid !== null && (uid === undefined || deletingUid === uid)) {
    dialog = {
      visible: true,
      title: 'Excluindo conta',
      message: isSlow
        ? 'Está demorando mais que o normal. Verifique sua conexão e mantenha o app aberto até a confirmação.'
        : 'Aguarde enquanto confirmamos a exclusão.',
      confirmLabel: 'Excluindo conta',
      isBusy: true,
      onConfirm: () => undefined,
    };
  } else if (outcome?.result.status === 'deleted' && (uid === undefined || outcome.uid === uid)) {
    dialog = {
      visible: true,
      title: 'Conta excluída',
      message: 'Suas medições, seu perfil e seus aparelhos registrados foram apagados do servidor. Sua conta de acesso foi excluída.',
      confirmLabel: 'OK',
      onConfirm: () => setOutcome(null),
    };
  } else if (confirmation !== null && confirmation.user === user) {
    const isFinal = confirmation.step === 'confirm';
    dialog = {
      visible: true,
      title: isFinal ? 'Tem certeza?' : 'Excluir minha conta?',
      message: isFinal
        ? 'Esta ação é irreversível. Os dados apagados do servidor não poderão ser recuperados pelo app.'
        : 'Seu perfil, suas medições e seus aparelhos registrados serão apagados do servidor. Sua conta de acesso será excluída.',
      confirmLabel: isFinal ? 'Excluir definitivamente' : 'Continuar',
      isDestructive: true,
      onConfirm: isFinal
        ? () => void confirmDeletion()
        : () => setConfirmation({ user, step: 'confirm' }),
      onCancel: () => setConfirmation(null),
    };
  } else if (hasPendingDeletion || currentOutcome?.status === 'failed' || isReauthRequired) {
    const message = currentOutcome && 'message' in currentOutcome
      ? currentOutcome.message
      : 'A exclusão desta conta foi iniciada e ainda não terminou. Se ela não terminar em instantes, tente novamente para concluí-la.';
    dialog = {
      visible: true,
      title: 'Exclusão pendente',
      message: signOutError ? `${message} Não foi possível sair. Tente novamente.` : message,
      confirmLabel: isReauthRequired && uid !== undefined ? 'Confirmar com Google' : hasPendingDeletion ? 'Tentar novamente' : 'OK',
      onConfirm: isReauthRequired && uid !== undefined
        ? () => void confirmDeletion(true)
        : hasPendingDeletion ? requestDeletion : () => setOutcome(null),
      cancelLabel: 'Sair',
      onCancel: hasPendingDeletion ? () => void leavePendingDeletion() : undefined,
    };
  }

  return (
    <DeleteAccountContext.Provider value={{ requestDeletion, isDeleting: deletingUid !== null }}>
      {children}
      {dialog ? <ConfirmDialog {...dialog} /> : null}
    </DeleteAccountContext.Provider>
  );
}
