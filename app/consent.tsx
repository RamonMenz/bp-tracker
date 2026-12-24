import { useState } from 'react';
import { Linking } from 'react-native';

import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useSignOut } from '@/features/auth/useSignOut';
import { useAcceptPrivacyConsent } from '@/features/privacy/useAcceptPrivacyConsent';
import { PRIVACY_POLICY_URL } from '@/lib/legal';
import { ConsentScreen } from '@/screens/ConsentScreen';

const PRIVACY_POLICY_FAILED_MESSAGE = 'Não foi possível abrir a política de privacidade. Tente novamente mais tarde.';

/**
 * Rota de composição (CLAUDE.md §3.2): liga `ConsentScreen` aos hooks. Não navega — chegar e sair
 * daqui é trabalho do `useConsentGate` (app/_layout.tsx), inclusive depois do aceite.
 */
export default function ConsentRoute() {
  const { requestSignOut, dialog: signOutDialog, isSigningOut, error: signOutError } = useSignOut();
  const { accept, isSaving, error: acceptError } = useAcceptPrivacyConsent();
  const [actionError, setActionError] = useState<string | null>(null);

  function handleAccept(): void {
    setActionError(null);
    void accept();
  }

  function handleSignOut(): void {
    setActionError(null);
    void requestSignOut();
  }

  async function handleOpenPrivacyPolicy(): Promise<void> {
    setActionError(null);
    try {
      await Linking.openURL(PRIVACY_POLICY_URL);
    } catch {
      setActionError(PRIVACY_POLICY_FAILED_MESSAGE);
    }
  }

  return (
    <>
      <ConsentScreen
        onAccept={handleAccept}
        onSignOut={handleSignOut}
        onOpenPrivacyPolicy={() => void handleOpenPrivacyPolicy()}
        isSaving={isSaving}
        isSigningOut={isSigningOut}
        error={actionError ?? signOutError ?? acceptError}
      />
      {signOutDialog ? <ConfirmDialog {...signOutDialog} /> : null}
    </>
  );
}
