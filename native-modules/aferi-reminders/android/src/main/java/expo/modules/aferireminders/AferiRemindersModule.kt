package expo.modules.aferireminders

import android.app.AlarmManager
import android.content.Context
import android.os.Build
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class AferiRemindersModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("AferiReminders")

    /** Sem a permissão "Alarmes e lembretes", o Android 12+ pode atrasar os avisos para economizar bateria. */
    Function("canScheduleExactAlarms") {
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return@Function true
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      (context.getSystemService(Context.ALARM_SERVICE) as AlarmManager).canScheduleExactAlarms()
    }
  }
}
