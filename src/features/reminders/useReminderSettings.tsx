import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';

import { isAccountDeletionInProgress } from '@/features/auth/deleteAccount';
import { useSession } from '@/features/auth/useSession';
import { logError } from '@/lib/logger';
import { planReminders } from '@/lib/reminder-plan';

import { readFollowUpPreference, writeFollowUpPreference } from './follow-up-preference.storage';
import {
  allowLocalReminders,
  dismissAnsweredReminders,
  requestLocalReminderPermission,
  syncLocalReminders,
} from './localReminders';
import { readStoredReminderSettings, storeReminderSettings } from './reminder-settings.storage';
import {
  mapReminderSubscribeError,
  subscribeReminderSettings,
  writeReminderSettings,
  type ReminderSettings,
} from './reminders.repo';
import { RemindersBlockedError } from './reminders-blocked';

interface UseReminderSettingsResult {
  settings: ReminderSettings | null;
  /** Vale na hora neste aparelho e segue para o servidor. `false` se a escolha foi recusada. */
  updateReminderTimes: (reminderTimes: string[]) => boolean;
  /** Ao ligar, salva junto os horários que estão na tela: são eles que a pessoa espera receber. */
  toggleNotifications: (enabled: boolean, reminderTimes: string[]) => Promise<boolean>;
  /** Um segundo aviso, neste aparelho, para quem não mediu depois do primeiro. */
  hasFollowUp: boolean;
  toggleFollowUp: (enabled: boolean) => Promise<void>;
  /** Medições da conta aberta; a mais recente pode dispensar o próximo aviso. */
  reportMeasurements: (measuredAt: readonly Date[]) => void;
  isSaving: boolean;
  /** O servidor não respondeu, em geral por falta de rede: a mudança já vale neste aparelho e falta enviar. */
  isAwaitingServer: boolean;
  error: string | null;
  /** Os lembretes estão ligados, mas o Android não deixa o app avisar: nenhum vai tocar. */
  areRemindersBlocked: boolean;
  /** Pede a permissão ou abre a tela do Android em que ela é dada. */
  allowReminders: () => Promise<void>;
}

const ReminderSettingsContext = createContext<UseReminderSettingsResult | null>(null);
/** Com rede, salvar leva menos que isto. Passado o prazo, a tela diz que falta enviar. */
const SLOW_SAVE_MS = 4000;
const GENERIC_MESSAGE = 'Não foi possível salvar suas preferências. Tente novamente.';

/** Impede salvar uma escolha em que a tela promete avisos que não tocam. */
function describeTimesProblem(reminderTimes: string[], emptyMessage: string): string | null {
  if (reminderTimes.length === 0) return emptyMessage;
  if (new Set(reminderTimes).size < reminderTimes.length) return 'Há dois horários iguais. Escolha horários diferentes.';
  return null;
}

export function ReminderSettingsProvider({ children }: { children: ReactNode }) {
  const { user, sessionEpoch, getSessionEpoch } = useSession();
  const uid = user?.uid;
  const [snapshot, setSnapshot] = useState<{ epoch: object; settings: ReminderSettings }>();
  const [syncError, setSyncError] = useState<{ epoch: object; message: string | null; isBlocked?: boolean }>();
  const [saveError, setSaveError] = useState<{ epoch: object; message: string | null }>();
  const [savingEpoch, setSavingEpoch] = useState<object | null>(null);
  const [unsentEpoch, setUnsentEpoch] = useState<object | null>(null);
  const pendingSave = useRef<object | null>(null);
  /** Mudança a caminho do servidor. Enquanto existe, o que vem de lá não a desfaz. */
  const unsent = useRef<ReminderSettings | null>(null);
  /** O que o servidor tem, para voltar a isso se ele recusar a mudança. */
  const confirmed = useRef<ReminderSettings | null>(null);
  const measurements = useRef<{ epoch: object | null; dates: readonly Date[] }>({ epoch: null, dates: [] });
  const [hasFollowUp, setHasFollowUp] = useState(false);
  const followUp = useRef(false);
  const resync = useRef<() => void>(() => undefined);
  const apply = useRef<(next: ReminderSettings) => void>(() => undefined);
  const settings = snapshot?.epoch === sessionEpoch ? snapshot.settings : null;

  const reportSaveError = useCallback((epoch: object, error: unknown) => {
    if (getSessionEpoch() !== epoch) return;
    setSaveError({ epoch, message: error instanceof Error ? error.message : GENERIC_MESSAGE });
  }, [getSessionEpoch]);

  /** Valor que o servidor já tem: vale na tela, na agenda e na cópia do aparelho. */
  const accept = useCallback((owner: string, next: ReminderSettings) => {
    // O perfil some durante a exclusão da conta: isso não é uma preferência a guardar.
    if (isAccountDeletionInProgress(owner)) return;
    confirmed.current = next;
    apply.current(next);
    void storeReminderSettings(owner, next, false);
  }, []);

  /** Guarda a mudança no aparelho e a envia. Sem rede, só termina quando a conexão voltar. */
  const send = useCallback(async (owner: string, epoch: object, next: ReminderSettings) => {
    unsent.current = next;
    try {
      await Promise.all([writeReminderSettings(owner, next), storeReminderSettings(owner, next, true)]);
      if (unsent.current !== next || getSessionEpoch() !== epoch) return;
      unsent.current = null;
      setUnsentEpoch(null);
      accept(owner, next);
    } catch (error) {
      // Uma mudança mais nova já tomou o lugar desta.
      if (unsent.current !== next || getSessionEpoch() !== epoch) return;
      unsent.current = null;
      setUnsentEpoch(null);
      if (confirmed.current) accept(owner, confirmed.current);
      throw error;
    }
  }, [accept, getSessionEpoch]);

  useEffect(() => {
    if (Platform.OS === 'web' || uid === undefined || !sessionEpoch) return;

    let isActive = true;
    let lastSnapshot: ReminderSettings | undefined;
    let pendingSchedule: string | undefined;
    let syncVersion = 0;
    const isCurrent = () => isActive && getSessionEpoch() === sessionEpoch;

    function sync(next: ReminderSettings, force = false): void {
      if (!isCurrent() || uid === undefined || !sessionEpoch || isAccountDeletionInProgress(uid)) return;
      const times = next.notificationsEnabled ? next.reminderTimes : [];
      const dates = measurements.current.epoch === sessionEpoch ? measurements.current.dates : [];
      const alarms = planReminders(times, dates, new Date(), { hasFollowUp: followUp.current });
      const key = alarms.map((alarm) => alarm.key).join(',');
      if (!force && key === pendingSchedule) return;
      pendingSchedule = key;
      const version = ++syncVersion;
      void syncLocalReminders(uid, alarms).then(
        () => {
          if (isCurrent() && version === syncVersion) setSyncError({ epoch: sessionEpoch, message: null });
        },
        (error: unknown) => {
          if (!isCurrent() || version !== syncVersion) return;
          pendingSchedule = undefined;
          const message = error instanceof Error ? error.message : GENERIC_MESSAGE;
          logError('reminders.schedule', new Error(message));
          setSyncError({ epoch: sessionEpoch, message, isBlocked: error instanceof RemindersBlockedError });
        },
      );
    }

    apply.current = (next) => {
      if (!isCurrent()) return;
      lastSnapshot = next;
      setSnapshot({ epoch: sessionEpoch, settings: next });
      sync(next);
    };

    let unsubscribe = () => undefined as void;
    void readStoredReminderSettings(uid).then((stored) => {
      if (!isCurrent()) return;
      if (stored) {
        apply.current(stored.settings);
        if (stored.isPending) {
          setUnsentEpoch(sessionEpoch);
          send(uid, sessionEpoch, stored.settings).catch((error: unknown) => reportSaveError(sessionEpoch, error));
        } else {
          confirmed.current = stored.settings;
        }
      }
      // Só depois do reenvio: assim o valor antigo do servidor não passa na frente da mudança.
      unsubscribe = subscribeReminderSettings(
        uid,
        (next) => {
          if (!isCurrent()) return;
          if (unsent.current === null) accept(uid, next);
          else confirmed.current = next;
        },
        (error) => {
          if (isCurrent()) setSyncError({ epoch: sessionEpoch, message: mapReminderSubscribeError(error) });
        },
      );
    });
    resync.current = () => {
      if (lastSnapshot) sync(lastSnapshot);
    };
    // Revalida quando o usuário volta dos ajustes de notificações ou alarmes do Android.
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active' && lastSnapshot) sync(lastSnapshot, true);
    });
    return () => {
      isActive = false;
      resync.current = () => undefined;
      apply.current = () => undefined;
      unsent.current = null;
      confirmed.current = null;
      unsubscribe();
      appState.remove();
    };
  }, [uid, sessionEpoch, getSessionEpoch, accept, send, reportSaveError]);

  const applyFollowUp = useCallback((isEnabled: boolean) => {
    followUp.current = isEnabled;
    setHasFollowUp(isEnabled);
    resync.current();
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    let isActive = true;
    void readFollowUpPreference().then((isEnabled) => {
      if (isActive && isEnabled) applyFollowUp(true);
    });
    return () => { isActive = false; };
  }, [applyFollowUp]);

  async function toggleFollowUp(enabled: boolean): Promise<void> {
    if (sessionEpoch === null) return;
    setSaveError({ epoch: sessionEpoch, message: null });
    try {
      await writeFollowUpPreference(enabled);
      applyFollowUp(enabled);
    } catch (error) {
      setSaveError({ epoch: sessionEpoch, message: error instanceof Error ? error.message : GENERIC_MESSAGE });
    }
  }

  const reportMeasurements = useCallback((dates: readonly Date[]) => {
    measurements.current = { epoch: sessionEpoch, dates };
    resync.current();
    if (dates.length > 0) {
      void dismissAnsweredReminders(new Date(Math.max(...dates.map((date) => date.getTime()))));
    }
  }, [sessionEpoch]);

  async function persist(next: ReminderSettings, shouldRequestPermission = false): Promise<boolean> {
    if (Platform.OS === 'web' || uid === undefined || !sessionEpoch || getSessionEpoch() !== sessionEpoch) return false;
    if (pendingSave.current === sessionEpoch) return false;
    pendingSave.current = sessionEpoch;
    setSaveError({ epoch: sessionEpoch, message: null });
    setSavingEpoch(sessionEpoch);
    let deadline: ReturnType<typeof setTimeout> | undefined;

    try {
      if (shouldRequestPermission) {
        await requestLocalReminderPermission();
        if (getSessionEpoch() !== sessionEpoch) return false;
      }
      // Já se sabe que o servidor não responde: não vale esperar de novo.
      const patience = unsent.current === null ? SLOW_SAVE_MS : 0;
      const sending = send(uid, sessionEpoch, next);
      const hasAnswer = await Promise.race([
        sending.then(() => true),
        new Promise<false>((resolve) => { deadline = setTimeout(() => resolve(false), patience); }),
      ]);
      if (getSessionEpoch() !== sessionEpoch) return false;
      if (!hasAnswer) {
        apply.current(next);
        setUnsentEpoch(sessionEpoch);
        sending.catch((error: unknown) => reportSaveError(sessionEpoch, error));
      }
      return true;
    } catch (error) {
      reportSaveError(sessionEpoch, error);
      return false;
    } finally {
      clearTimeout(deadline);
      if (pendingSave.current === sessionEpoch) {
        pendingSave.current = null;
        setSavingEpoch(null);
      }
    }
  }

  function updateReminderTimes(reminderTimes: string[]): boolean {
    if (Platform.OS === 'web' || settings === null || uid === undefined || !sessionEpoch || getSessionEpoch() !== sessionEpoch) return false;
    const problem = describeTimesProblem(
      reminderTimes, 'Ative pelo menos um horário. Para não receber avisos, desligue “Notificações”.',
    );
    if (problem !== null) {
      setSaveError({ epoch: sessionEpoch, message: problem });
      return false;
    }
    setSaveError({ epoch: sessionEpoch, message: null });
    if (reminderTimes.join() === settings.reminderTimes.join()) return true;

    const next = { ...settings, reminderTimes };
    apply.current(next);
    const slow = setTimeout(() => {
      if (unsent.current === next && getSessionEpoch() === sessionEpoch) setUnsentEpoch(sessionEpoch);
    }, SLOW_SAVE_MS);
    void send(uid, sessionEpoch, next)
      .catch((error: unknown) => reportSaveError(sessionEpoch, error))
      .finally(() => clearTimeout(slow));
    return true;
  }

  async function toggleNotifications(enabled: boolean, reminderTimes: string[]): Promise<boolean> {
    if (settings === null || sessionEpoch === null) return false;
    if (!enabled) return persist({ ...settings, notificationsEnabled: false });
    const problem = describeTimesProblem(reminderTimes, 'Ative pelo menos um horário antes de ligar os lembretes.');
    if (problem !== null) {
      setSaveError({ epoch: sessionEpoch, message: problem });
      return false;
    }
    return persist({ reminderTimes, notificationsEnabled: true }, true);
  }

  const allowReminders = useCallback(async () => {
    await allowLocalReminders();
    resync.current();
  }, []);

  const currentSyncError = syncError?.epoch === sessionEpoch ? syncError : undefined;
  const areRemindersBlocked = currentSyncError?.isBlocked === true;
  // O bloqueio tem aviso próprio, com o botão que o resolve.
  const error = (saveError?.epoch === sessionEpoch ? saveError.message : null)
    ?? (areRemindersBlocked ? null : currentSyncError?.message ?? null);

  return (
    <ReminderSettingsContext.Provider value={{
      settings,
      updateReminderTimes,
      toggleNotifications,
      hasFollowUp,
      toggleFollowUp,
      reportMeasurements,
      isSaving: savingEpoch !== null && savingEpoch === sessionEpoch,
      isAwaitingServer: unsentEpoch !== null && unsentEpoch === sessionEpoch,
      error,
      areRemindersBlocked,
      allowReminders,
    }}>
      {children}
    </ReminderSettingsContext.Provider>
  );
}

export function useReminderSettings(): UseReminderSettingsResult {
  const context = useContext(ReminderSettingsContext);
  if (!context) throw new Error('useReminderSettings precisa estar dentro de um ReminderSettingsProvider.');
  return context;
}
