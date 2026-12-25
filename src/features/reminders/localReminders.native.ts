import * as Notifications from 'expo-notifications';
import { Linking, Platform } from 'react-native';

import { logError } from '@/lib/logger';
import type { CoveredReminder } from '@/lib/reminder-coverage';

const REMINDER_IDENTIFIER_PREFIX = 'reminder-';
const ANDROID_CHANNEL_ID = 'reminders';
export const RECORD_DEEPLINK = 'bptracker://record';

const VALID_TIME = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const PERMISSION_DENIED_MESSAGE = 'Permita as notificações de lembrete nas configurações do aparelho.';
const GENERIC_MESSAGE = 'Não foi possível atualizar os lembretes neste aparelho.';
const ALARM_SETTINGS_ACTION = 'android.settings.REQUEST_SCHEDULE_EXACT_ALARM';
const FIRST_ANDROID_WITH_ALARM_PERMISSION = 31;
/** Numeração do expo-notifications: 1 é domingo. */
const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7];

/** Sem essa permissão, o Android 12+ pode atrasar os avisos para economizar bateria. */
export const hasExactAlarmSettings =
  Platform.OS === 'android' && Number(Platform.Version) >= FIRST_ANDROID_WITH_ALARM_PERMISSION;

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
      throw new Error(PERMISSION_DENIED_MESSAGE);
    }
  } catch (error) {
    if (error instanceof Error && error.message === PERMISSION_DENIED_MESSAGE) throw error;
    throw new Error(GENERIC_MESSAGE);
  }
}

export async function openExactAlarmSettings(): Promise<void> {
  try {
    await Linking.sendIntent(ALARM_SETTINGS_ACTION);
  } catch {
    // Nem todo fabricante expõe a lista de alarmes; a tela do app leva à mesma permissão.
    try {
      await Linking.openSettings();
    } catch (error) {
      logError('reminders.alarm-settings', error);
      throw new Error('Não foi possível abrir as configurações do aparelho.');
    }
  }
}

type ReminderTrigger = Notifications.DailyTriggerInput | Notifications.WeeklyTriggerInput;

/**
 * O gatilho DAILY não sabe pular um dia. O horário já atendido vira seis avisos semanais, um para cada
 * dia menos o da ocorrência pulada, e volta a DAILY na próxima sincronização depois que ela passa. Se o
 * app nunca mais for aberto, os avisos continuam: falta só aquele dia da semana.
 */
function triggersFor(time: string, covered: CoveredReminder | null): [string, ReminderTrigger][] {
  const [hour, minute] = time.split(':').map(Number);
  const identifier = `${REMINDER_IDENTIFIER_PREFIX}${time}`;
  const schedule = { hour, minute, channelId: ANDROID_CHANNEL_ID };
  if (covered?.time !== time) {
    return [[identifier, { type: Notifications.SchedulableTriggerInputTypes.DAILY, ...schedule }]];
  }
  const skippedWeekday = covered.date.getDay() + 1;
  return WEEKDAYS.filter((weekday) => weekday !== skippedWeekday).map((weekday) => [
    `${identifier}-${weekday}`,
    { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday, ...schedule },
  ]);
}

export function syncLocalReminders(
  uid: string,
  times: readonly string[],
  covered: CoveredReminder | null = null,
): Promise<void> {
  const reminders = new Map(
    times.filter((time) => VALID_TIME.test(time)).flatMap((time) => triggersFor(time, covered)),
  );

  return queueScheduleChange(async () => {
    try {
      await cancelReminders(
        (request) => !reminders.has(request.identifier) || request.content.data?.reminderOwner !== uid,
      );

      if (reminders.size === 0) return;

      const isChannelEnabled = await ensureChannel();
      const permission = await Notifications.getPermissionsAsync();
      if (!permission.granted || !isChannelEnabled) {
        throw new Error(PERMISSION_DENIED_MESSAGE);
      }

      // Os gatilhos repetem no horário local do aparelho. O identificador estável
      // permite restaurar a agenda na abertura do app sem duplicar notificações.
      for (const [identifier, trigger] of reminders) {
        await Notifications.scheduleNotificationAsync({
          identifier,
          content: {
            title: 'Hora de medir sua pressão',
            body: 'Toque para registrar agora.',
            data: { deeplink: RECORD_DEEPLINK, reminderOwner: uid },
          },
          trigger,
        });
      }
    } catch (error) {
      if (error instanceof Error && error.message === PERMISSION_DENIED_MESSAGE) throw error;
      throw new Error(GENERIC_MESSAGE);
    }
  });
}
