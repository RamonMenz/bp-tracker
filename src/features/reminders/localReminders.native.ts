import { requireNativeModule } from 'expo';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { Linking, Platform } from 'react-native';

import { logError } from '@/lib/logger';
import type { PlannedAlarm } from '@/lib/reminder-plan';

import { RemindersBlockedError } from './reminders-blocked';

const ANDROID_CHANNEL_ID = 'reminders';

// `ReminderNotificationsService.kt` cuida da barra e do botão com o app fechado, e repete estes valores.
const REMINDER_IDENTIFIER_PREFIX = 'reminder-';
const SNOOZE_CATEGORY = 'reminder';
const SNOOZE_ACTION = 'snooze';
const SNOOZED_IDENTIFIER = `${REMINDER_IDENTIFIER_PREFIX}snoozed`;
const SNOOZE_MINUTES = 30;
const MINUTE_MS = 60_000;
export const RECORD_DEEPLINK = 'bptracker://record';

const GENERIC_MESSAGE = 'Não foi possível atualizar os lembretes neste aparelho.';
const ALARM_SETTINGS_ACTION = 'android.settings.REQUEST_SCHEDULE_EXACT_ALARM';
const NOTIFICATION_SETTINGS_ACTION = 'android.settings.APP_NOTIFICATION_SETTINGS';
const PACKAGE_EXTRA = 'android.provider.extra.APP_PACKAGE';

/** Sem a permissão de alarmes, o Android 12+ pode atrasar os avisos para economizar bateria. */
export function canAndroidDelayReminders(): boolean {
  if (Platform.OS !== 'android') return false;
  try {
    // Módulo do próprio app (`native-modules/aferi-reminders`).
    return !requireNativeModule<{ canScheduleExactAlarms: () => boolean }>('AferiReminders').canScheduleExactAlarms();
  } catch (error) {
    logError('reminders.exact-alarms', error);
    return false;
  }
}

let scheduleQueue = Promise.resolve();

// A limpeza de sessão e da exclusão de conta esperam as atualizações anteriores da agenda.
function queueScheduleChange(change: () => Promise<void>): Promise<void> {
  const result = scheduleQueue.then(change);
  scheduleQueue = result.catch(() => undefined);
  return result;
}

async function cancelReminders(matches: (request: Notifications.NotificationRequest) => boolean): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const reminders = scheduled.filter(
    (request) => request.identifier.startsWith(REMINDER_IDENTIFIER_PREFIX) && matches(request),
  );
  const results = await Promise.allSettled(
    reminders.map((request) => Notifications.cancelScheduledNotificationAsync(request.identifier)),
  );
  if (results.some((result) => result.status === 'rejected')) {
    throw new Error(GENERIC_MESSAGE);
  }
}

export function clearLocalRemindersExcept(uid: string | null): Promise<void> {
  return queueScheduleChange(() =>
    cancelReminders((request) => uid === null || request.content.data?.reminderOwner !== uid),
  );
}

async function ensureChannel(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  const channel = await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
    name: 'Lembretes de medição',
    importance: Notifications.AndroidImportance.DEFAULT,
  });
  return channel?.importance !== Notifications.AndroidImportance.NONE;
}

export async function requestLocalReminderPermission(): Promise<void> {
  try {
    // Android 13+ precisa do canal antes de mostrar o diálogo de permissão.
    const isChannelEnabled = await ensureChannel();
    const current = await Notifications.getPermissionsAsync();
    const permission = current.granted || !current.canAskAgain
      ? current
      : await Notifications.requestPermissionsAsync();
    if (!permission.granted || !isChannelEnabled) {
      throw new RemindersBlockedError();
    }
  } catch (error) {
    if (error instanceof RemindersBlockedError) throw error;
    throw new Error(GENERIC_MESSAGE);
  }
}

async function openAndroidSettings(...intent: Parameters<typeof Linking.sendIntent>): Promise<void> {
  try {
    await Linking.sendIntent(...intent);
  } catch {
    // Nem todo fabricante expõe estas telas; a tela do app leva à mesma permissão.
    try {
      await Linking.openSettings();
    } catch (error) {
      logError('reminders.alarm-settings', error);
      throw new Error('Não foi possível abrir as configurações do aparelho.');
    }
  }
}

export function openExactAlarmSettings(): Promise<void> {
  return openAndroidSettings(ALARM_SETTINGS_ACTION);
}

/** Pergunta uma vez; quando o Android não deixa mais perguntar, abre a tela em que se libera. */
export async function allowLocalReminders(): Promise<void> {
  let isAnswered = false;
  try {
    const isChannelEnabled = await ensureChannel();
    const { granted, canAskAgain } = await Notifications.getPermissionsAsync();
    if (isChannelEnabled && !granted && canAskAgain) {
      await Notifications.requestPermissionsAsync();
      isAnswered = true;
    }
  } catch (error) {
    logError('reminders.allow', error);
  }
  if (isAnswered) return;
  await openAndroidSettings(NOTIFICATION_SETTINGS_ACTION, [
    { key: PACKAGE_EXTRA, value: Constants.expoConfig?.android?.package ?? '' },
  ]);
}

/** O aviso adiado pelo botão, se a medição veio depois do toque nele. */
function isSnoozeAnswered({ identifier, trigger }: Notifications.NotificationRequest, lastMeasuredAt: Date): boolean {
  if (identifier !== SNOOZED_IDENTIFIER || trigger === null || !('value' in trigger)) return false;
  const snoozedAt = Number(trigger.value) - SNOOZE_MINUTES * MINUTE_MS;
  // O horário da medição pode não ter os segundos.
  return lastMeasuredAt.getTime() >= Math.floor(snoozedAt / MINUTE_MS) * MINUTE_MS;
}

/**
 * Tira da barra de notificações os lembretes que a última medição já respondeu, e da agenda o que foi
 * adiado. Quem abre o app pelo ícone, e não pelo aviso, continuaria vendo "Hora de medir" depois de medir.
 */
export async function dismissAnsweredReminders(lastMeasuredAt: Date): Promise<void> {
  try {
    const presented = await Notifications.getPresentedNotificationsAsync();
    const answered = presented.filter(
      ({ date, request }) =>
        request.identifier.startsWith(REMINDER_IDENTIFIER_PREFIX) && date <= lastMeasuredAt.getTime(),
    );
    await Promise.all([
      ...answered.map(({ request }) => Notifications.dismissNotificationAsync(request.identifier)),
      queueScheduleChange(() => cancelReminders((request) => isSnoozeAnswered(request, lastMeasuredAt))),
    ]);
  } catch (error) {
    // O aviso que sobra na barra sai com um toque; a medição já está salva.
    logError('reminders.dismiss', error);
  }
}

async function ensureSnoozeButton(): Promise<void> {
  try {
    await Notifications.setNotificationCategoryAsync(SNOOZE_CATEGORY, [{
      identifier: SNOOZE_ACTION,
      buttonTitle: `Lembrar em ${SNOOZE_MINUTES} min`,
      options: { opensAppToForeground: false },
    }]);
  } catch (error) {
    // Sem o botão, o lembrete toca do mesmo jeito.
    logError('reminders.snooze-button', error);
  }
}

const REMINDER_CONTENT = { title: 'Hora de medir sua pressão', body: 'Toque para registrar agora.' };
const FOLLOW_UP_CONTENT = { title: 'Lembrete: medir sua pressão', body: 'Se ainda não mediu, toque para registrar agora.' };

export function syncLocalReminders(uid: string, alarms: readonly PlannedAlarm[]): Promise<void> {
  const reminders = new Map(alarms.map((alarm) => [`${REMINDER_IDENTIFIER_PREFIX}${alarm.key}`, alarm]));

  return queueScheduleChange(async () => {
    try {
      await cancelReminders(
        ({ identifier, content }) => {
          // O adiado não está no plano: é um pedido da pessoa e só cai com os lembretes desligados.
          const isWanted = reminders.has(identifier) || (identifier === SNOOZED_IDENTIFIER && reminders.size > 0);
          return !isWanted || content.data?.reminderOwner !== uid;
        },
      );

      if (reminders.size === 0) return;

      const isChannelEnabled = await ensureChannel();
      const permission = await Notifications.getPermissionsAsync();
      if (!permission.granted || !isChannelEnabled) {
        throw new RemindersBlockedError();
      }
      await ensureSnoozeButton();

      // Os gatilhos repetem no horário local do aparelho. O identificador estável
      // permite restaurar a agenda na abertura do app sem duplicar notificações.
      for (const [identifier, { isFollowUp, hasFollowUp, hour, minute, weekday }] of reminders) {
        const schedule = { hour, minute, channelId: ANDROID_CHANNEL_ID };
        await Notifications.scheduleNotificationAsync({
          identifier,
          content: {
            ...(isFollowUp ? FOLLOW_UP_CONTENT : REMINDER_CONTENT),
            data: { deeplink: RECORD_DEEPLINK, reminderOwner: uid },
            // Quem ligou "Avisar de novo" já recebe outro em seguida: ali, o botão fica só no segundo.
            ...(hasFollowUp ? null : { categoryIdentifier: SNOOZE_CATEGORY }),
          },
          trigger: weekday === undefined
            ? { type: Notifications.SchedulableTriggerInputTypes.DAILY, ...schedule }
            : { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday, ...schedule },
        });
      }
    } catch (error) {
      if (error instanceof RemindersBlockedError) throw error;
      throw new Error(GENERIC_MESSAGE);
    }
  });
}
