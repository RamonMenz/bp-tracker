package expo.modules.aferisystembars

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

    /**
     * O React Native só escolhe a cor da faixa dos botões ao criar cada janela. Quem troca o tema com o
     * app aberto ficaria com a faixa do tema antigo. Vale também para os diálogos abertos, que são janelas.
     */
    AsyncFunction("setNavigationBarTheme") { isDark: Boolean ->
      // Antes do Android 10, a cor é fixa por janela e não há como achar as dos diálogos.
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        WindowInspector.getGlobalWindowViews().forEach { setAppearance(it, isDark) }
      }
    }.runOnQueue(Queues.MAIN)
  }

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
