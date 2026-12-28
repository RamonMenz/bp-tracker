package android.speech

import android.content.Context
import android.content.Intent
import android.os.Bundle
import java.util.concurrent.Executor

object RecognizerIntent {
  const val ACTION_RECOGNIZE_SPEECH = "android.speech.action.RECOGNIZE_SPEECH"
  const val EXTRA_LANGUAGE_MODEL = "android.speech.extra.LANGUAGE_MODEL"
  const val LANGUAGE_MODEL_FREE_FORM = "free_form"
  const val EXTRA_LANGUAGE = "android.speech.extra.LANGUAGE"
  const val EXTRA_PARTIAL_RESULTS = "android.speech.extra.PARTIAL_RESULTS"
  const val EXTRA_MAX_RESULTS = "android.speech.extra.MAX_RESULTS"
}

interface RecognitionListener {
  fun onReadyForSpeech(params: Bundle?)
  fun onBeginningOfSpeech()
  fun onRmsChanged(rmsdB: Float)
  fun onBufferReceived(buffer: ByteArray?)
  fun onPartialResults(partialResults: Bundle?)
  fun onEvent(eventType: Int, params: Bundle?)
  fun onEndOfSpeech()
  fun onError(error: Int)
  fun onResults(results: Bundle?)
}

class RecognitionSupport(val installedOnDeviceLanguages: List<String>)

interface RecognitionSupportCallback {
  fun onSupportResult(support: RecognitionSupport)
  fun onError(error: Int)
}

/**
 * Só existe a fábrica do reconhecedor do próprio aparelho. Se o módulo passar a usar
 * `createSpeechRecognizer`, que pode enviar o áudio a um servidor, a conferência não compila.
 */
class SpeechRecognizer private constructor() {
  lateinit var listener: RecognitionListener
  lateinit var support: RecognitionSupportCallback
  var request: Intent? = null
  var isStopped = false
  var isCancelled = false
  var isDestroyed = false
  var failsToDestroy = false

  fun setRecognitionListener(listener: RecognitionListener) { this.listener = listener }
  fun checkRecognitionSupport(intent: Intent, executor: Executor, callback: RecognitionSupportCallback) { support = callback }
  fun startListening(intent: Intent) { request = intent }
  fun stopListening() { isStopped = true }
  fun cancel() { isCancelled = true }
  fun destroy() {
    if (failsToDestroy) throw IllegalStateException()
    isDestroyed = true
  }

  companion object {
    const val RESULTS_RECOGNITION = "results_recognition"
    const val ERROR_NETWORK_TIMEOUT = 1
    const val ERROR_NETWORK = 2
    const val ERROR_AUDIO = 3
    const val ERROR_SERVER = 4
    const val ERROR_CLIENT = 5
    const val ERROR_SPEECH_TIMEOUT = 6
    const val ERROR_NO_MATCH = 7
    const val ERROR_RECOGNIZER_BUSY = 8
    const val ERROR_INSUFFICIENT_PERMISSIONS = 9
    const val ERROR_LANGUAGE_NOT_SUPPORTED = 12
    const val ERROR_LANGUAGE_UNAVAILABLE = 13

    var isInstalled = true
    var last: SpeechRecognizer? = null
    fun isOnDeviceRecognitionAvailable(context: Context) = isInstalled
    fun createOnDeviceSpeechRecognizer(context: Context) = SpeechRecognizer().also { last = it }
  }
}
