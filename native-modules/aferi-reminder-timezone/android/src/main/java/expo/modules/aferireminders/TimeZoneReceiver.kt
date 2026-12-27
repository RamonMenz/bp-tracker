package expo.modules.aferireminders

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import expo.modules.notifications.service.delegates.ExpoSchedulingDelegate

/**
 * Refaz a agenda dos lembretes quando o fuso do celular muda. O Android guarda cada aviso como um instante
 * fixo, e o `expo-notifications` só recalcula depois de reiniciar ou de atualizar o app: numa viagem, o
 * aviso das 08:00 tocaria na hora antiga até alguém abrir o app.
 */
class TimeZoneReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    if (intent.action != Intent.ACTION_TIMEZONE_CHANGED) return
    // O que ele faz ao reiniciar o celular: lê a própria agenda e troca cada aviso pelo próximo horário local.
    ExpoSchedulingDelegate(context).setupScheduledNotifications()
  }
}
