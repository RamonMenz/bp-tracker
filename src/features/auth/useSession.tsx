import { onIdTokenChanged, signOut as firebaseSignOut, type User } from 'firebase/auth';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

import { clearHistoryCopy, clearHistoryCopyExcept } from '@/features/readings/history-copy.repo';
import { clearReadingDraftsExcept } from '@/features/readings/reading-draft';
import { clearReadingOutbox, clearReadingOutboxExcept } from '@/features/readings/reading-outbox';
import { clearLocalRemindersExcept } from '@/features/reminders/localReminders';
import { clearExportedCsvFiles } from '@/lib/file';
import { logError } from '@/lib/logger';
import { auth } from '@/services/firebase';
import { announceLocalClearing, clearLocalDatabase, finishInterruptedClearing, localDatabaseReady, releaseLocalDatabase } from '@/services/firebase/local-database';

import { ensureUserProfile } from './ensureUserProfile';
import { signInWithGoogle } from './signInWithGoogle';

interface SessionEpoch {
  readonly id: number;
}

export interface UseSessionResult {
  user: User | null;
  sessionEpoch: SessionEpoch | null;
  getSessionEpoch: () => SessionEpoch | null;
  isLoading: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
}

const GENERIC_SIGN_IN_MESSAGE = 'Não foi possível entrar. Tente novamente.';
const GENERIC_SIGN_OUT_MESSAGE = 'Não foi possível sair. Tente novamente.';
const NETWORK_MESSAGE = 'Sem conexão com a internet. Verifique sua rede e tente novamente.';

/** Com sinal ruim o servidor pode demorar a responder ou a falhar, e o registro não depende do perfil. Ao
 *  abrir o app, conta também o tempo gasto para conferir a conta guardada. */
const PROFILE_WAIT_MS = 3_000;

function getErrorCode(error: unknown): string | undefined {
  if (error !== null && typeof error === 'object' && 'code' in error) {
    const code = (error as { code: unknown }).code;
    return typeof code === 'string' ? code : undefined;
  }
  return undefined;
}

function useSessionState(): UseSessionResult {
  const [identity, setIdentity] = useState<{ user: User; epoch: SessionEpoch } | null>(null);
  const currentIdentity = useRef(identity);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    let generation = 0;
    let observedUser: User | null | undefined;
    const startedAt = Date.now();
    const unsubscribe = onIdTokenChanged(auth, (nextUser) => {
      // Um novo login pode substituir o objeto User sem mudar o UID. Refresh do
      // token do mesmo objeto conserva o epoch e a revisão em andamento.
      if (!active || observedUser === nextUser) return;
      const isOpening = observedUser === undefined;
      observedUser = nextUser;
      const currentGeneration = ++generation;
      // Retirar a identidade anterior antes de aguardar qualquer sincronização.
      currentIdentity.current = null;
      setIdentity(null);
      // O Firebase também encerra a sessão após deleteUser. Limpe a agenda antes
      // de carregar o perfil seguinte, preservando os alarmes da mesma conta ao abrir offline.
      void clearLocalRemindersExcept(nextUser?.uid ?? null).catch(() => {
        logError('reminders.session', new Error('Não foi possível limpar os lembretes da sessão anterior.'));
      });
      // Ao abrir, sair ou trocar de conta, nenhum CSV exportado continua no armazenamento do app.
      void clearExportedCsvFiles();
      clearReadingDraftsExcept(nextUser?.uid ?? null);
      if (nextUser === null) {
        if (isOpening) {
          // A página pode ter fechado antes de a saída terminar de apagar a cópia.
          void finishInterruptedClearing().catch(() => {
            logError('firestore.copy.opening', new Error('Não foi possível apagar a cópia que ficou no navegador.'));
          });
        } else releaseLocalDatabase();
        setIsLoading(false);
        return;
      }
      // Sem usuário a cópia fica: uma sessão expirada não pode custar medições de quem vai entrar
      // de novo. Já a entrada de outra conta apaga o que a anterior tiver deixado.
      void clearReadingOutboxExcept(nextUser.uid).catch(() => {
        logError('readings.outbox.session', new Error('Não foi possível limpar a fila da sessão anterior.'));
      });
      void clearHistoryCopyExcept(nextUser.uid).catch(() => {
        logError('readings.copy.session', new Error('Não foi possível limpar o Histórico da sessão anterior.'));
      });
      setIsLoading(true);

      // Falha ao sincronizar o perfil não deve travar o login — o próximo
      // login (ou a próxima abertura do app) tenta de novo.
      let isReleased = false;
      const release = () => {
        clearTimeout(timeout);
        if (isReleased || !active || currentGeneration !== generation) return;
        isReleased = true;
        const nextIdentity = { user: nextUser, epoch: { id: currentGeneration } };
        currentIdentity.current = nextIdentity;
        setIdentity(nextIdentity);
        setIsLoading(false);
      };
      const timeout = setTimeout(release, isOpening ? PROFILE_WAIT_MS - (Date.now() - startedAt) : PROFILE_WAIT_MS);
      localDatabaseReady().then(() => ensureUserProfile(nextUser)).catch(() => undefined).finally(release);
    });

    return () => { active = false; currentIdentity.current = null; unsubscribe(); };
  }, []);

  // Entrar e sair não mexem em `isLoading`: ele troca o app inteiro pela roda de carregamento, e a tela
  // que fez o pedido perderia a mensagem de erro. Quem muda a sessão é só o observador acima.
  async function signIn(): Promise<void> {
    try {
      await signInWithGoogle();
    } catch (error) {
      throw error instanceof Error ? error : new Error(GENERIC_SIGN_IN_MESSAGE);
    }
  }

  async function signOut(): Promise<void> {
    const uid = auth.currentUser?.uid;
    announceLocalClearing();
    try {
      await firebaseSignOut(auth);
    } catch (error) {
      const message =
        getErrorCode(error) === 'auth/network-request-failed' ? NETWORK_MESSAGE : GENERIC_SIGN_OUT_MESSAGE;
      throw new Error(message);
    }

    if (uid === undefined) return;
    try {
      await clearReadingOutbox(uid);
    } catch {
      // A sessão já terminou; o que sobrar sai quando outra conta entrar.
      logError('readings.outbox.signOut', new Error('Não foi possível limpar a fila local ao sair.'), { uid });
    }
    try {
      await clearHistoryCopy(uid);
    } catch {
      logError('readings.copy.signOut', new Error('Não foi possível limpar o Histórico local ao sair.'), { uid });
    }
    try {
      await clearLocalDatabase();
    } catch {
      logError('firestore.copy.signOut', new Error('Não foi possível limpar a cópia do navegador ao sair.'), { uid });
    }
  }

  const getSessionEpoch = useCallback((): SessionEpoch | null => {
    const active = currentIdentity.current;
    return active && active.user === auth.currentUser ? active.epoch : null;
  }, []);

  return {
    user: identity?.user ?? null,
    sessionEpoch: identity?.epoch ?? null,
    getSessionEpoch,
    isLoading,
    signIn,
    signOut,
  };
}

const SessionContext = createContext<UseSessionResult | null>(null);

// Provider único no _layout.tsx: garante um só observador do Firebase Auth (e um só ensureUserProfile
// por transição de estado) mesmo com várias telas consumindo useSession.
export function SessionProvider({ children }: { children: ReactNode }) {
  const session = useSessionState();

  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>;
}

export function useSession(): UseSessionResult {
  const context = useContext(SessionContext);

  if (context === null) {
    throw new Error('useSession precisa estar dentro de um SessionProvider.');
  }

  return context;
}
