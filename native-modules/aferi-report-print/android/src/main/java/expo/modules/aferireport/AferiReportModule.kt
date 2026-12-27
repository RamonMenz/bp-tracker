package expo.modules.aferireport

import android.content.Context
import android.net.Uri
import android.os.ParcelFileDescriptor
import android.print.AferiLayoutCallback
import android.print.AferiWriteCallback
import android.print.PageRange
import android.print.PrintAttributes
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebView
import android.webkit.WebViewClient
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.util.UUID
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException
import kotlin.math.roundToInt
import kotlinx.coroutines.CancellableContinuation
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withContext

private const val POINTS_PER_INCH = 72

/** Sem detalhes: a mensagem poderia citar o caminho ou o conteúdo do relatório. */
private class PrintFailedException : CodedException("report-print-failed")

/** Transforma o HTML do relatório em PDF, no cache do app. */
class AferiReportModule : Module() {
  /**
   * O Android descarta, numa limpeza de memória, a página que ninguém referencia, e o PDF nunca fica
   * pronto. Ela fica aqui até terminar. Só a thread principal mexe nesta lista.
   */
  private val printing = mutableSetOf<WebView>()

  override fun definition() = ModuleDefinition {
    Name("AferiReportPrint")
    AsyncFunction("printToFile") Coroutine { html: String, width: Int, height: Int ->
      return@Coroutine printToFile(html, width, height)
    }
  }

  private suspend fun printToFile(html: String, width: Int, height: Int): String {
    val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
    val file = File(File(context.cacheDir, "Print"), "${UUID.randomUUID()}.pdf")
    try {
      val output = withContext(Dispatchers.IO) {
        file.parentFile?.mkdirs()
        ParcelFileDescriptor.open(file, ParcelFileDescriptor.MODE_CREATE or ParcelFileDescriptor.MODE_TRUNCATE or ParcelFileDescriptor.MODE_WRITE_ONLY)
      }
      output.use { withContext(Dispatchers.Main) { render(context, html, pageOf(width, height), it) } }
    } catch (error: Exception) {
      file.delete()
      throw error
    }
    return Uri.fromFile(file).toString()
  }

  private fun pageOf(width: Int, height: Int): PrintAttributes {
    val mils = { points: Int -> (points * 1000.0 / POINTS_PER_INCH).roundToInt() }
    return PrintAttributes.Builder()
      .setMediaSize(PrintAttributes.MediaSize("id", "label", mils(width), mils(height)))
      .setMinMargins(PrintAttributes.Margins.NO_MARGINS)
      .setResolution(PrintAttributes.Resolution("id", "label", POINTS_PER_INCH, POINTS_PER_INCH))
      .build()
  }

  private suspend fun render(context: Context, html: String, page: PrintAttributes, output: ParcelFileDescriptor) {
    val webView = WebView(context)
    printing += webView
    try {
      suspendCancellableCoroutine<Unit> { done ->
        // O documento não muda com a escala de fonte do sistema e não busca nada fora dele.
        webView.settings.textZoom = 100
        webView.settings.blockNetworkLoads = true
        webView.webViewClient = object : WebViewClient() {
          private var hasStarted = false

          override fun onPageFinished(view: WebView, url: String) {
            if (hasStarted) return
            hasStarted = true
            write(view, page, output, done)
          }

          // Sem isto, a queda do processo que monta a página derruba o app inteiro.
          override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
            if (done.isActive) done.resumeWithException(PrintFailedException())
            return true
          }
        }
        webView.loadDataWithBaseURL(null, html, "text/html; charset=utf-8", "UTF-8", null)
      }
    } finally {
      printing -= webView
      webView.destroy()
    }
  }

  private fun write(view: WebView, page: PrintAttributes, output: ParcelFileDescriptor, done: CancellableContinuation<Unit>) {
    val document = view.createPrintDocumentAdapter("Aferi")
    document.onLayout(null, page, null, object : AferiLayoutCallback() {}, null)
    document.onWrite(arrayOf(PageRange.ALL_PAGES), output, null, object : AferiWriteCallback() {
      override fun onWriteFinished(pages: Array<PageRange>) {
        if (done.isActive) done.resume(Unit)
      }

      override fun onWriteFailed(error: CharSequence?) {
        if (done.isActive) done.resumeWithException(PrintFailedException())
      }
    })
  }
}
