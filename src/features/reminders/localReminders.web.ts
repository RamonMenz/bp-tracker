import type { CoveredReminder } from '@/lib/reminder-coverage';

// O navegador não tem agendador local de notificações. Ajustes informa a disponibilidade.
export async function clearLocalRemindersExcept(_uid: string | null): Promise<void> {}
export async function requestLocalReminderPermission(): Promise<void> {}
export async function syncLocalReminders(
  _uid: string,
  _times: readonly string[],
  _covered?: CoveredReminder | null,
): Promise<void> {}
export const hasExactAlarmSettings = false;
export async function openExactAlarmSettings(): Promise<void> {}
