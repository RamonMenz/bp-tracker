import type { User } from 'firebase/auth';

import { logError } from '@/lib/logger';

import { userProfileExists, writeUserProfile } from './auth.repo';
import { hasPendingAccountDeletion } from './deleteAccount';

const GENERIC_MESSAGE = 'Não foi possível salvar seu perfil. Tente novamente.';

export async function ensureUserProfile(user: User): Promise<void> {
  try {
    if (await hasPendingAccountDeletion(user.uid)) return;
    const isFirstLogin = !(await userProfileExists(user.uid));
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

    const write = writeUserProfile(
      user.uid,
      {
        displayName: user.displayName,
        email: user.email,
        photoURL: user.photoURL,
        timezone,
      },
      isFirstLogin,
    );
    // Sem rede, a escrita só termina quando a conexão volta. Só o primeiro login precisa esperar:
    // sem o perfil no servidor, as rules recusam o aceite da política de privacidade.
    if (isFirstLogin) await write;
    else void write.catch(() => logError('auth.updateProfile', new Error('Falha ao atualizar o perfil'), { uid: user.uid }));
  } catch {
    throw new Error(GENERIC_MESSAGE);
  }
}
