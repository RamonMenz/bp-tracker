import { useEffect, useState, type ReactNode } from 'react';

import { ConfirmDialog, type ConfirmDialogProps } from '@/components/ui/ConfirmDialog';

import { deleteAccount, hasPendingAccountDeletion, type AccountDeletionResult } from './deleteAccount';
import { DeleteAccountContext } from './useDeleteAccount';
import { useSession } from './useSession';

interface AccountConfirmation {
  uid: string;
  step: 'details' | 'confirm';
}

interface AccountOutcome {
  uid: string;
  result: AccountDeletionResult;
}

// O navegador pode sair de Ajustes assim que o perfil ou a sessão desaparecem. O diálogo fica
// junto do provedor da sessão para que a confirmação e a opção de retomar continuem acessíveis.
export function AccountDeletionProvider({ children }: { children: ReactNode }) {
  const { user, signOut } = useSession();
  const uid = user?.uid;
  const [confirmation, setConfirmation] = useState<AccountConfirmation | null>(null);
  const [outcome, setOutcome] = useState<AccountOutcome | null>(null);
  const [pendingUid, setPendingUid] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [signOutError, setSignOutError] = useState(false);

  useEffect(() => {
    if (uid === undefined) return;
    let active = true;
    void hasPendingAccountDeletion(uid).then((pending) => {
      if (active) setPendingUid(pending ? uid : null);
    });
    return () => { active = false; };
  }, [uid]);

  function requestDeletion(): void {
    if (uid !== undefined) setConfirmation({ uid, step: 'details' });
  }

  async function confirmDeletion(shouldReauthenticate = false): Promise<void> {
    if (uid === undefined || isDeleting) return;
    setConfirmation(null);
    setSignOutError(false);
    setIsDeleting(true);
    try {
      const result = await deleteAccount(uid, shouldReauthenticate);
      setOutcome({ uid, result });
      if (result.status === 'deleted') setPendingUid(null);
      if (result.status === 'requires-recent-login' || (result.status === 'failed' && result.canResume)) {
        setPendingUid(uid);
      }
    } finally {
      setIsDeleting(false);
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

  if (isDeleting) {
    dialog = {
      visible: true,
      title: 'Excluindo conta',
      message: 'Aguarde enquanto confirmamos a exclusão.',
      confirmLabel: 'Excluindo conta',
      isBusy: true,
      onConfirm: () => undefined,
    };
  } else if (outcome?.result.status === 'deleted' && (uid === undefined || outcome.uid === uid)) {
    dialog = {
      visible: true,
      title: 'Conta excluída',
      message: 'Suas medições, seu perfil, seus aparelhos registrados e sua conta de acesso foram apagados.',
      confirmLabel: 'OK',
      onConfirm: () => setOutcome(null),
    };
  } else if (confirmation !== null && confirmation.uid === uid) {
    const isFinal = confirmation.step === 'confirm';
    dialog = {
      visible: true,
      title: isFinal ? 'Tem certeza?' : 'Excluir minha conta?',
      message: isFinal
        ? 'Esta ação é irreversível. Seus dados não poderão ser recuperados.'
        : 'Serão apagados definitivamente seu perfil, suas medições, seus aparelhos registrados e sua conta de acesso.',
      confirmLabel: isFinal ? 'Excluir definitivamente' : 'Continuar',
      isDestructive: true,
      onConfirm: isFinal
        ? () => void confirmDeletion()
        : () => setConfirmation({ uid, step: 'confirm' }),
      onCancel: () => setConfirmation(null),
    };
  } else if (hasPendingDeletion || currentOutcome?.status === 'failed' || isReauthRequired) {
    const message = currentOutcome && 'message' in currentOutcome
      ? currentOutcome.message
      : 'Há uma exclusão pendente para esta conta. Tente novamente para concluí-la.';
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
    <DeleteAccountContext.Provider value={{ requestDeletion, isDeleting }}>
      {children}
      {dialog ? <ConfirmDialog {...dialog} /> : null}
    </DeleteAccountContext.Provider>
  );
}
