package expo.modules.aferisystembars

import android.app.Activity
import android.content.res.Configuration
import android.os.Build
import android.view.View
import android.view.WindowInsetsController
import android.view.inspector.WindowInspector
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class AferiSystemBarsModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("AferiSystemBars")

    AsyncFunction("setWindowTheme") { isDark: Boolean ->
      appContext.currentActivity?.let { restoreTheme(it, isDark) }
      // Antes do Android 10, a cor da faixa é fixa por janela e não há como achar as dos diálogos.
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        WindowInspector.getGlobalWindowViews().forEach { setAppearance(it, isDark) }
      }
    }.runOnQueue(Queues.MAIN)
  }

  /**
   * Visto no Android 17: com o tema escolhido só no app, a tela às vezes volta ao do aparelho sem aviso, e o
   * calendário e o relógio abrem no tema errado. O AppCompat só confere o tema quando a configuração muda.
   */
  private fun restoreTheme(activity: Activity, isDark: Boolean) {
    val current = activity.resources.configuration
    val isNight = current.uiMode and Configuration.UI_MODE_NIGHT_MASK == Configuration.UI_MODE_NIGHT_YES
    if (isNight != isDark) {
      activity.onConfigurationChanged(Configuration(current))
      val after = activity.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK == Configuration.UI_MODE_NIGHT_YES
      android.util.Log.i("AferiTema", "agiu: pedido=$isDark antes=$isNight depois=$after")
    }
  }

  /**
   * O React Native só escolhe a cor da faixa dos botões ao criar cada janela. Quem troca o tema com o app
   * aberto ficaria com a faixa do tema antigo. Vale também para os diálogos abertos, que são janelas.
   */
  private fun setAppearance(window: View, isDark: Boolean) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      val light = WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS
      window.windowInsetsController?.setSystemBarsAppearance(if (isDark) 0 else light, light)
      return
    }
    @Suppress("DEPRECATION")
    val light = View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR
    @Suppress("DEPRECATION")
    window.systemUiVisibility =
      if (isDark) window.systemUiVisibility and light.inv() else window.systemUiVisibility or light
  }
}
