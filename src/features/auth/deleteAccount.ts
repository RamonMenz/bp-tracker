import AsyncStorage from '@react-native-async-storage/async-storage';
import { deleteUser } from 'firebase/auth';

import { logError } from '@/lib/logger';
import { auth } from '@/services/firebase';

import { deleteAccountCollections, deleteAccountProfile } from './delete-account.repo';
import { reauthenticateWithGoogle } from './reauthenticateWithGoogle';

const NOT_SIGNED_IN_MESSAGE = 'Sessão expirada. Faça login novamente.';
const NETWORK_MESSAGE = 'Sem conexão com a internet. Verifique sua rede e tente novamente.';
const DATA_FAILURE_MESSAGE = 'Não foi possível concluir a exclusão dos seus dados. Sua conta de acesso permanece ativa. Tente novamente.';
const AUTH_FAILURE_MESSAGE = 'Seus dados foram apagados, mas sua conta de acesso não foi excluída. Tente novamente.';
const REAUTH_MESSAGE = 'Seus dados foram apagados. Confirme sua identidade com o Google para excluir sua conta de acesso.';
// No Firestore Lite, uma falha de fetch sem resposta HTTP chega como `unknown`.
const NETWORK_ERROR_CODES = new Set(['unavailable', 'unknown', 'deadline-exceeded', 'auth/network-request-failed']);

export type AccountDeletionResult =
  | { status: 'deleted' }
  | { status: 'failed'; message: string; canResume: boolean }
  | { status: 'requires-recent-login'; message: string };

const activeDeletions = new Map<string, Promise<AccountDeletionResult>>();

function getErrorCode(error: unknown): unknown {
  return error !== null && typeof error === 'object' && 'code' in error ? error.code : undefined;
}

function pendingDeletionKey(uid: string): string {
  return `@aferi/pending-account-deletion/${uid}`;
}

export async function hasPendingAccountDeletion(uid: string): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(pendingDeletionKey(uid))) === 'true';
  } catch {
    logError('auth.deleteAccount.resume', new Error('Falha ao ler estado da exclusão'), { uid });
    return false;
  }
}

async function rememberPendingDeletion(uid: string): Promise<void> {
  try {
    await AsyncStorage.setItem(pendingDeletionKey(uid), 'true');
  } catch {
    logError('auth.deleteAccount.remember', new Error('Falha ao gravar estado da exclusão'), { uid });
  }
}

/** Só chamar depois da confirmação explícita. Uma nova tentativa lista novamente o servidor. */
export function deleteAccount(uid: string, shouldReauthenticate = false): Promise<AccountDeletionResult> {
  const active = activeDeletions.get(uid);
  if (active) return active;

  const deletion = performDeletion(uid, shouldReauthenticate).finally(() => activeDeletions.delete(uid));
  activeDeletions.set(uid, deletion);
  return deletion;
}

async function performDeletion(uid: string, shouldReauthenticate: boolean): Promise<AccountDeletionResult> {
  const user = auth.currentUser;
  if (user?.uid !== uid) {
    return { status: 'failed', message: NOT_SIGNED_IN_MESSAGE, canResume: false };
  }

  if (shouldReauthenticate) {
    try {
      // Chamado pelo botão do diálogo para que o navegador permita abrir o popup do Google.
      await reauthenticateWithGoogle(user);
    } catch {
      logError('auth.deleteAccount.reauthenticate', new Error('Reautenticação não concluída'), { uid });
      return { status: 'requires-recent-login', message: AUTH_FAILURE_MESSAGE };
    }
  }

  let canResume = false;
  try {
    await deleteAccountCollections(uid);
    // O perfil contém o consentimento. Guarde a intenção localmente antes de apagá-lo para
    // permitir tentar de novo mesmo se o app fechar e reabrir no fluxo de consentimento.
    await rememberPendingDeletion(uid);
    canResume = true;
    await deleteAccountProfile(uid);
  } catch (error) {
    logError('auth.deleteAccount.data', new Error('Exclusão dos dados não concluída'), { uid });
    const code = getErrorCode(error);
    const message = typeof code === 'string' && NETWORK_ERROR_CODES.has(code) ? NETWORK_MESSAGE : DATA_FAILURE_MESSAGE;
    return { status: 'failed', message, canResume };
  }

  try {
    if (auth.currentUser !== user) {
      return { status: 'failed', message: AUTH_FAILURE_MESSAGE, canResume: true };
    }
    await deleteUser(user);
  } catch (error) {
    if (getErrorCode(error) === 'auth/requires-recent-login') {
      return { status: 'requires-recent-login', message: REAUTH_MESSAGE };
    }
    logError('auth.deleteAccount.access', new Error('Exclusão da conta de acesso não concluída'), { uid });
    return { status: 'failed', message: AUTH_FAILURE_MESSAGE, canResume: true };
  }

  try {
    await AsyncStorage.removeItem(pendingDeletionKey(uid));
  } catch {
    logError('auth.deleteAccount.complete', new Error('Falha ao limpar estado da exclusão'), { uid });
  }
  return { status: 'deleted' };
}
