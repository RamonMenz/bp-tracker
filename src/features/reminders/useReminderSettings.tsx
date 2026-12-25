import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';

import { isAccountDeletionInProgress } from '@/features/auth/deleteAccount';
import { useSession } from '@/features/auth/useSession';
import { logError } from '@/lib/logger';
import { findCoveredReminder } from '@/lib/reminder-coverage';

import { requestLocalReminderPermission, syncLocalReminders } from './localReminders';
import {
  mapReminderSubscribeError,
  subscribeReminderSettings,
  writeReminderSettings,
  type ReminderSettings,
} from './reminders.repo';

interface UseReminderSettingsResult {
  settings: ReminderSettings | null;
  updateReminderTimes: (reminderTimes: string[]) => Promise<boolean>;
  toggleNotifications: (enabled: boolean) => Promise<boolean>;
  /** Medições da conta aberta; a mais recente pode dispensar o próximo aviso. */
  reportMeasurements: (measuredAt: readonly Date[]) => void;
  isSaving: boolean;
  error: string | null;
}

const ReminderSettingsContext = createContext<UseReminderSettingsResult | null>(null);
const GENERIC_MESSAGE = 'Não foi possível salvar suas preferências. Tente novamente.';

export function ReminderSettingsProvider({ children }: { children: ReactNode }) {
  const { user, sessionEpoch, getSessionEpoch } = useSession();
  const uid = user?.uid;
  const [snapshot, setSnapshot] = useState<{ epoch: object; settings: ReminderSettings }>();
  const [syncError, setSyncError] = useState<{ epoch: object; message: string | null }>();
  const [saveError, setSaveError] = useState<{ epoch: object; message: string | null }>();
  const [savingEpoch, setSavingEpoch] = useState<object | null>(null);
  const pendingSave = useRef<object | null>(null);
  const measurements = useRef<{ epoch: object | null; dates: readonly Date[] }>({ epoch: null, dates: [] });
  const resync = useRef<() => void>(() => undefined);
  const settings = snapshot?.epoch === sessionEpoch ? snapshot.settings : null;

  useEffect(() => {
    if (Platform.OS === 'web' || uid === undefined || !sessionEpoch) return;

    let isActive = true;
    let lastSnapshot: ReminderSettings | undefined;
    let pendingSchedule: string | undefined;
    let syncVersion = 0;
    const isCurrent = () => isActive && getSessionEpoch() === sessionEpoch;

    function sync(next: ReminderSettings, force = false): void {
      if (!isCurrent() || uid === undefined || !sessionEpoch || isAccountDeletionInProgress(uid)) return;
      const times = next.notificationsEnabled ? [...new Set(next.reminderTimes)].sort() : [];
      const dates = measurements.current.epoch === sessionEpoch ? measurements.current.dates : [];
      const covered = findCoveredReminder(times, dates, new Date());
      const key = [...times, covered?.date.toISOString()].join(',');
      if (!force && key === pendingSchedule) return;
      pendingSchedule = key;
      const version = ++syncVersion;
      void syncLocalReminders(uid, times, covered).then(
        () => {
          if (isCurrent() && version === syncVersion) setSyncError({ epoch: sessionEpoch, message: null });
        },
        (error: unknown) => {
          if (!isCurrent() || version !== syncVersion) return;
          pendingSchedule = undefined;
          const message = error instanceof Error ? error.message : GENERIC_MESSAGE;
          logError('reminders.schedule', new Error(message));
          setSyncError({ epoch: sessionEpoch, message });
        },
      );
    }

    const unsubscribe = subscribeReminderSettings(
      uid,
      (next) => {
        if (!isCurrent()) return;
        lastSnapshot = next;
        setSnapshot({ epoch: sessionEpoch, settings: next });
        sync(next);
      },
      (error) => {
        if (isCurrent()) setSyncError({ epoch: sessionEpoch, message: mapReminderSubscribeError(error) });
      },
    );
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
      unsubscribe();
      appState.remove();
    };
  }, [uid, sessionEpoch, getSessionEpoch]);

  const reportMeasurements = useCallback((dates: readonly Date[]) => {
    measurements.current = { epoch: sessionEpoch, dates };
    resync.current();
  }, [sessionEpoch]);

  async function persist(next: ReminderSettings, shouldRequestPermission = false): Promise<boolean> {
    if (Platform.OS === 'web' || uid === undefined || !sessionEpoch || getSessionEpoch() !== sessionEpoch) return false;
    if (pendingSave.current === sessionEpoch) return false;
    pendingSave.current = sessionEpoch;
    setSaveError({ epoch: sessionEpoch, message: null });
    setSavingEpoch(sessionEpoch);

    try {
      if (shouldRequestPermission) {
        await requestLocalReminderPermission();
        if (getSessionEpoch() !== sessionEpoch) return false;
      }
      await writeReminderSettings(uid, next);
      return getSessionEpoch() === sessionEpoch;
    } catch (error) {
      if (getSessionEpoch() === sessionEpoch) {
        setSaveError({ epoch: sessionEpoch, message: error instanceof Error ? error.message : GENERIC_MESSAGE });
      }
      return false;
    } finally {
      if (pendingSave.current === sessionEpoch) {
        pendingSave.current = null;
        setSavingEpoch(null);
      }
    }
  }

  async function updateReminderTimes(reminderTimes: string[]): Promise<boolean> {
    if (settings === null) return false;
    return persist({ ...settings, reminderTimes });
  }

  async function toggleNotifications(enabled: boolean): Promise<boolean> {
    if (settings === null || sessionEpoch === null) return false;
    if (enabled && settings.reminderTimes.length === 0) {
      setSaveError({ epoch: sessionEpoch, message: 'Salve pelo menos um horário antes de ativar os lembretes.' });
      return false;
    }
    return persist({ ...settings, notificationsEnabled: enabled }, enabled);
  }

  const error = (saveError?.epoch === sessionEpoch ? saveError.message : null)
    ?? (syncError?.epoch === sessionEpoch ? syncError.message : null);

  return (
    <ReminderSettingsContext.Provider value={{
      settings,
      updateReminderTimes,
      toggleNotifications,
      reportMeasurements,
      isSaving: savingEpoch !== null && savingEpoch === sessionEpoch,
      error,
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
