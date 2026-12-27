import type { PlannedAlarm } from '@/lib/reminder-plan';

// O navegador não tem agendador local de notificações. Ajustes informa a disponibilidade.
export async function clearLocalRemindersExcept(_uid: string | null): Promise<void> {}
export async function requestLocalReminderPermission(): Promise<void> {}
export async function syncLocalReminders(_uid: string, _alarms: readonly PlannedAlarm[]): Promise<void> {}
export async function dismissAnsweredReminders(_lastMeasuredAt: Date): Promise<void> {}
export const canAndroidDelayReminders = (): boolean => false;
export async function openExactAlarmSettings(): Promise<void> {}
export async function allowLocalReminders(): Promise<void> {}
