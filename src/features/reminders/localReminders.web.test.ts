import { clearLocalRemindersExcept, syncLocalReminders } from './localReminders.web';

/**
 * Regressão: expo-notifications não tem NotificationScheduler na web (só um stub sem
 * getAllScheduledNotificationsAsync/scheduleNotificationAsync). A limpeza da sessão e o
 * agendamento local não devem depender dessas APIs no navegador.
 */
describe('syncLocalReminders (web)', () => {
  it('resolve sem lançar para uma lista de horários não vazia', async () => {
    await expect(syncLocalReminders('user-1', [{ key: '08:00', isFollowUp: false, hour: 8, minute: 0 }])).resolves.toBeUndefined();
  });

  it('resolve sem lançar para lista vazia', async () => {
    await expect(syncLocalReminders('user-1', [])).resolves.toBeUndefined();
    await expect(clearLocalRemindersExcept(null)).resolves.toBeUndefined();
  });
});
