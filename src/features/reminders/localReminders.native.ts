import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const REMINDER_IDENTIFIER_PREFIX = 'reminder-';
const ANDROID_CHANNEL_ID = 'reminders';
export const RECORD_DEEPLINK = 'bptracker://record';

const VALID_TIME = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const PERMISSION_DENIED_MESSAGE = 'Permita as notificações de lembrete nas configurações do aparelho.';
const GENERIC_MESSAGE = 'Não foi possível atualizar os lembretes neste aparelho.';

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

export function syncLocalReminders(uid: string, times: readonly string[]): Promise<void> {
  const reminders = new Map(
    times.filter((time) => VALID_TIME.test(time)).map((time) => [`${REMINDER_IDENTIFIER_PREFIX}${time}`, time]),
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

      // Cada gatilho DAILY repete no horário local do aparelho. O identificador estável
      // permite restaurar a agenda na abertura do app sem duplicar notificações.
      for (const [identifier, time] of reminders) {
        const [hour, minute] = time.split(':').map(Number);
        await Notifications.scheduleNotificationAsync({
          identifier,
          content: {
            title: 'Hora de medir sua pressão',
            body: 'Toque para registrar agora.',
            data: { deeplink: RECORD_DEEPLINK, reminderOwner: uid },
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DAILY,
            hour,
            minute,
            channelId: ANDROID_CHANNEL_ID,
          },
        });
      }
    } catch (error) {
      if (error instanceof Error && error.message === PERMISSION_DENIED_MESSAGE) throw error;
      throw new Error(GENERIC_MESSAGE);
    }
  });
}
