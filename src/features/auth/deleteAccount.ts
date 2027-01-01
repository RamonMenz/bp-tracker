import AsyncStorage from '@react-native-async-storage/async-storage';
import { deleteUser } from 'firebase/auth';

import { clearHistoryCopy } from '@/features/readings/history-copy.repo';
import { clearReadingOutbox } from '@/features/readings/reading-outbox';
import { syncLocalReminders } from '@/features/reminders/localReminders';
import { clearStoredReminderSettings } from '@/features/reminders/reminder-settings.storage';
import { logError } from '@/lib/logger';
import { auth } from '@/services/firebase';
import { announceLocalClearing, clearLocalDatabase } from '@/services/firebase/local-database';

import { accountDeletionExists, subscribeAccountDeletion } from './auth.repo';
import { loadAccountDeletionRepository } from './loadAccountDeletionRepository';
import { reauthenticateWithGoogle } from './reauthenticateWithGoogle';

const NOT_SIGNED_IN_MESSAGE = 'Sessão expirada. Faça login novamente.';
const NETWORK_MESSAGE = 'Sem conexão com a internet. Verifique sua rede e tente novamente.';
const DATA_FAILURE_MESSAGE = 'Não foi possível confirmar a exclusão de todos os seus dados. Tente novamente.';
const AUTH_FAILURE_MESSAGE = 'Seus dados foram apagados do servidor. Não foi possível confirmar a exclusão da conta de acesso. Tente novamente.';
const REAUTH_MESSAGE = 'Seus dados foram apagados do servidor. Confirme sua identidade com o Google para excluir sua conta de acesso.';
const REAUTH_FAILURE_MESSAGE = 'A confirmação com o Google não foi concluída. Tente novamente.';
const REMINDERS_FAILURE_MESSAGE = 'Seus dados foram apagados do servidor. Não foi possível cancelar os lembretes deste aparelho. Tente novamente.';
const OUTBOX_FAILURE_MESSAGE = 'Seus dados foram apagados do servidor. Não foi possível apagar as medições guardadas neste aparelho. Tente novamente.';
// No Firestore Lite, uma falha de fetch sem resposta HTTP chega como `unknown`.
const NETWORK_ERROR_CODES = new Set(['unavailable', 'unknown', 'deadline-exceeded', 'auth/network-request-failed']);
const SESSION_ERROR_CODES = new Set(['unauthenticated', 'auth/user-token-expired', 'auth/invalid-user-token']);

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

async function hasLegacyPendingDeletion(uid: string): Promise<boolean> {
  // Recupera exclusões iniciadas na versão que guardava a intenção só no aparelho.
  try {
    return (await AsyncStorage.getItem(pendingDeletionKey(uid))) === 'true';
  } catch {
    logError('auth.deleteAccount.resume', new Error('Falha ao ler estado da exclusão'), { uid });
    return false;
  }
}

export async function hasPendingAccountDeletion(uid: string): Promise<boolean> {
  try {
    if (await accountDeletionExists(uid)) return true;
  } catch {
    logError('auth.deleteAccount.readMarker', new Error('Falha ao consultar estado da exclusão'), { uid });
  }
  return hasLegacyPendingDeletion(uid);
}

export function watchPendingAccountDeletion(uid: string, onPending: () => void): () => void {
  let active = true;
  function notify(): void {
    if (active) onPending();
  }
  const unsubscribe = subscribeAccountDeletion(uid, notify);
  void hasLegacyPendingDeletion(uid).then((pending) => { if (pending) notify(); });
  return () => { active = false; unsubscribe(); };
}

export function isAccountDeletionInProgress(uid: string): boolean {
  return activeDeletions.has(uid);
}

/**
 * Com o marcador de exclusão no servidor, diz se outro aparelho já terminou: a conta de acesso é a última a
 * sair. Nesse caso apaga o que ficou neste. Sem resposta, ou com a exclusão ainda em curso, é `false`.
 */
export async function finishDeletionDoneElsewhere(uid: string): Promise<boolean> {
  const user = auth.currentUser;
  if (user?.uid !== uid || activeDeletions.has(uid)) return false;
  try {
    await user.reload();
    return false;
  } catch (error) {
    // O SDK dá este código também a uma conta que não existe mais, e encerra a sessão.
    if (getErrorCode(error) !== 'auth/user-token-expired') return false;
  }

  const cleanups = [
    clearReadingOutbox(uid),
    clearHistoryCopy(uid),
    clearStoredReminderSettings(),
    clearLocalDatabase(uid),
    AsyncStorage.removeItem(pendingDeletionKey(uid)),
  ];
  for (const cleanup of await Promise.allSettled(cleanups)) {
    if (cleanup.status === 'rejected') {
      logError('auth.deleteAccount.elsewhere', new Error('Limpeza local não concluída'), { uid });
    }
  }
  return true;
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

  function assertCurrentSession(): void {
    if (auth.currentUser !== user) {
      throw Object.assign(new Error(NOT_SIGNED_IN_MESSAGE), { code: 'unauthenticated' });
    }
  }

  if (shouldReauthenticate) {
    try {
      // Chamado pelo botão do diálogo para que o navegador permita abrir o popup do Google.
      await reauthenticateWithGoogle(user);
    } catch {
      logError('auth.deleteAccount.reauthenticate', new Error('Reautenticação não concluída'), { uid });
      return { status: 'requires-recent-login', message: REAUTH_FAILURE_MESSAGE };
    }
  }

  let canResume = false;
  try {
    const { deleteAccountCollections, deleteAccountProfile, markAccountForDeletion } = await loadAccountDeletionRepository();
    assertCurrentSession();
    await markAccountForDeletion(uid);
    canResume = true;
    await deleteAccountCollections(uid, assertCurrentSession);
    assertCurrentSession();
    await deleteAccountProfile(uid);
  } catch (error) {
    logError('auth.deleteAccount.data', new Error('Exclusão dos dados não concluída'), { uid });
    const code = getErrorCode(error);
    if (auth.currentUser !== user || (typeof code === 'string' && SESSION_ERROR_CODES.has(code))) {
      return { status: 'failed', message: NOT_SIGNED_IN_MESSAGE, canResume };
    }
    if (typeof code === 'string' && NETWORK_ERROR_CODES.has(code)) {
      return { status: 'failed', message: NETWORK_MESSAGE, canResume };
    }
    return { status: 'failed', message: DATA_FAILURE_MESSAGE, canResume };
  }

  if (auth.currentUser !== user) {
    return { status: 'failed', message: NOT_SIGNED_IN_MESSAGE, canResume: true };
  }
  try {
    await syncLocalReminders(uid, []);
  } catch {
    logError('auth.deleteAccount.reminders', new Error('Cancelamento de lembretes não concluído'), { uid });
    return { status: 'failed', message: REMINDERS_FAILURE_MESSAGE, canResume: true };
  }
  try {
    await clearReadingOutbox(uid);
    await clearHistoryCopy(uid);
    await clearStoredReminderSettings();
  } catch {
    logError('auth.deleteAccount.outbox', new Error('Limpeza da fila local não concluída'), { uid });
    return { status: 'failed', message: OUTBOX_FAILURE_MESSAGE, canResume: true };
  }

  try {
    assertCurrentSession();
    announceLocalClearing();
    await deleteUser(user);
  } catch (error) {
    const code = getErrorCode(error);
    if (code === 'auth/requires-recent-login') {
      return { status: 'requires-recent-login', message: REAUTH_MESSAGE };
    }
    logError('auth.deleteAccount.access', new Error('Exclusão da conta de acesso não concluída'), { uid });
    if (typeof code === 'string' && SESSION_ERROR_CODES.has(code)) {
      return { status: 'failed', message: NOT_SIGNED_IN_MESSAGE, canResume: true };
    }
    return { status: 'failed', message: AUTH_FAILURE_MESSAGE, canResume: true };
  }

  try {
    await clearLocalDatabase(uid);
  } catch {
    // A conta já não existe, então não há o que refazer: sobra a cópia deste navegador.
    logError('auth.deleteAccount.browserCopy', new Error('Falha ao limpar a cópia do navegador'), { uid });
  }

  try {
    await AsyncStorage.removeItem(pendingDeletionKey(uid));
  } catch {
    logError('auth.deleteAccount.complete', new Error('Falha ao limpar estado da exclusão'), { uid });
  }
  return { status: 'deleted' };
}
