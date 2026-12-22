// O navegador não tem agendador local de notificações. Ajustes informa a disponibilidade.
export async function clearLocalRemindersExcept(_uid: string | null): Promise<void> {}
export async function requestLocalReminderPermission(): Promise<void> {}
export async function syncLocalReminders(_uid: string, _times: readonly string[]): Promise<void> {}
