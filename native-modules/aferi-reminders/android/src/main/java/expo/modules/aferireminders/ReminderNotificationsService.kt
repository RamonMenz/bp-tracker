package expo.modules.aferireminders

import android.content.Context
import android.content.Intent
import expo.modules.notifications.notifications.model.Notification
import expo.modules.notifications.notifications.model.NotificationRequest
import expo.modules.notifications.notifications.triggers.ChannelAwareTrigger
import expo.modules.notifications.notifications.triggers.DateTrigger
import expo.modules.notifications.service.NotificationsService

/**
 * O que o lembrete faz com o app fechado, quando o JavaScript não roda. O resto segue como no
 * `expo-notifications`, que prevê esta troca pela prioridade no manifesto.
 */
class ReminderNotificationsService : NotificationsService() {
  /** O lembrete novo toma o lugar dos anteriores: com vários na barra, o Android esconde os botões. */
  override fun onPresentNotification(context: Context, intent: Intent) {
    super.onPresentNotification(context, intent)
    val shown = intent.getParcelableExtra<Notification>(NOTIFICATION_KEY)?.notificationRequest?.identifier
    if (shown?.startsWith(REMINDER_PREFIX) != true) return
    val presentation = getPresentationDelegate(context)
    val previous = presentation.getAllPresentedNotifications()
      .map { it.notificationRequest.identifier }
      .filter { it.startsWith(REMINDER_PREFIX) && it != shown }
    presentation.dismissNotifications(previous)
  }

  /** Botão "Lembrar em 30 min": troca o aviso por outro, 30 minutos depois, sem abrir o app. */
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
    const val REMINDER_PREFIX = "reminder-"
    const val SNOOZE_ACTION = "snooze"
    const val SNOOZED_REMINDER = "reminder-snoozed"
    const val SNOOZE_MS = 30 * 60 * 1000L
  }
}
