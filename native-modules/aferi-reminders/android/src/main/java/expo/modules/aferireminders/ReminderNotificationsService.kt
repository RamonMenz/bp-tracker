package expo.modules.aferireminders

import android.content.Context
import android.content.Intent
import expo.modules.notifications.notifications.model.NotificationRequest
import expo.modules.notifications.notifications.triggers.ChannelAwareTrigger
import expo.modules.notifications.notifications.triggers.DateTrigger
import expo.modules.notifications.service.NotificationsService

/**
 * Botão "Lembrar em 30 min" do lembrete. O `expo-notifications` só entrega a resposta ao JavaScript, que não
 * roda com o app fechado; aqui o aviso é trocado por outro, 30 minutos depois, sem abrir o app. O resto
 * segue como na biblioteca, que prevê esta troca pela prioridade no manifesto.
 */
class ReminderNotificationsService : NotificationsService() {
  override fun onReceiveNotificationResponse(context: Context, intent: Intent) {
    val response = getNotificationResponseFromBroadcastIntent(intent)
    if (response.actionIdentifier != SNOOZE_ACTION) {
      super.onReceiveNotificationResponse(context, intent)
      return
    }
    val answered = response.notification.notificationRequest
    val channelId = (answered.trigger as? ChannelAwareTrigger)?.channelId
    val trigger = DateTrigger(channelId, System.currentTimeMillis() + SNOOZE_MS)
    // Primeiro agenda: se falhar, o aviso continua na barra.
    getSchedulingDelegate(context).scheduleNotification(NotificationRequest(SNOOZED_REMINDER, answered.content, trigger))
    getPresentationDelegate(context).dismissNotifications(listOf(answered.identifier))
  }

  private companion object {
    // Os mesmos valores de `src/features/reminders/localReminders.native.ts`.
    const val SNOOZE_ACTION = "snooze"
    const val SNOOZED_REMINDER = "reminder-snoozed"
    const val SNOOZE_MS = 30 * 60 * 1000L
  }
}
