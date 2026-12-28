package expo.modules.aferivoice

import android.content.Context
import android.media.AudioManager
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.speech.RecognitionSupport
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import expo.modules.kotlin.Promise

/**
 * Confere o `LocalSpeech.kt` de verdade, sem Android: só as classes do sistema são dublês (`dubles/`), e o
 * tempo é simulado. Não prova como o reconhecedor de um celular se comporta. Só frases sintéticas.
 */
private class Answer : Promise {
  val received = mutableListOf<Map<*, *>>()
  override fun resolve(value: Any?) { received += value as Map<*, *> }
  val code get() = single["code"]
  val single: Map<*, *> get() { equal(1, received.size); return received[0] }
}

private fun equal(expected: Any?, actual: Any?) {
  if (expected != actual) throw AssertionError("esperado <$expected>, veio <$actual>")
}

private class Session(val context: Context = Context()) {
  val statuses = mutableListOf<Pair<Int, String>>()
  val speech = LocalSpeech(context) { id, status -> statuses += id to status }
  val engine get() = SpeechRecognizer.last!!

  fun prepare(id: Int = 1, languages: List<String> = listOf("pt-BR")): Answer {
    val answer = Answer()
    speech.prepare(id, answer)
    if (answer.received.isEmpty()) engine.support.onSupportResult(RecognitionSupport(languages))
    return answer
  }
  fun start(id: Int = 1, withHypotheses: Boolean = false): Answer {
    equal("ready", prepare(id).code)
    val answer = Answer()
    speech.start(id, answer, withHypotheses)
    return answer
  }
  fun hear(vararg texts: String) =
    engine.listener.onResults(Bundle(mapOf(SpeechRecognizer.RESULTS_RECOGNITION to arrayListOf(*texts))))

  /** Nada pode ficar aberto depois de uma tentativa: microfone, foco de áudio, prazo ou a vez de outra tela. */
  fun assertReleased() {
    equal(true, engine.isCancelled)
    equal(true, engine.isDestroyed)
    equal(null, context.audio.held)
    equal(0, Handler.waiting)
    val next = Session()
    equal("ready", next.prepare(99).code)
    equal(true, next.speech.cancel(99))
  }
}

private val checks = linkedMapOf<String, () -> Unit>(
  "disponibilidade depende da versão do Android e do reconhecedor local" to {
    val speech = Session().speech
    for ((version, code) in listOf(30 to "local-unavailable", 31 to "language-unverified", 33 to "ready")) {
      Build.VERSION.SDK_INT = version
      equal(code, speech.availability())
    }
    SpeechRecognizer.isInstalled = false
    equal("local-unavailable", speech.availability())
  },
  "uma fala vira um texto, com a hora do início e tudo liberado" to {
    val session = Session()
    val before = System.currentTimeMillis()
    val answer = session.start()
    session.engine.listener.onReadyForSpeech(null)
    session.engine.listener.onEndOfSpeech()
    session.hear(" doze por oito ")
    equal(listOf(1 to "listening", 1 to "recognizing"), session.statuses)
    equal("transcript", answer.single["kind"])
    equal("doze por oito", answer.single["text"])
    equal("pt-BR", answer.single["locale"])
    equal(true, answer.single["capturedAtMs"] as Double in before.toDouble()..System.currentTimeMillis().toDouble())
    session.assertReleased()
  },
  "o pedido é em português, sem parciais e sem outras opções" to {
    for ((withHypotheses, limit) in listOf(false to 1, true to 5)) {
      val session = Session()
      session.start(withHypotheses = withHypotheses)
      equal(mapOf(
        RecognizerIntent.EXTRA_LANGUAGE_MODEL to "free_form", RecognizerIntent.EXTRA_LANGUAGE to "pt-BR",
        RecognizerIntent.EXTRA_PARTIAL_RESULTS to false, RecognizerIntent.EXTRA_MAX_RESULTS to limit,
      ), session.engine.request!!.extras)
      session.speech.cancel(1)
    }
  },
  "sem hipóteses, textos diferentes são recusados e repetidos valem um" to {
    for ((texts, code) in listOf(
      arrayOf("doze por oito", "dois por oito") to "ambiguous-result",
      arrayOf("doze por oito", " doze por oito ") to null,
      arrayOf("", "  ") to "no-result",
      arrayOf("a".repeat(2001)) to "no-result",
    )) {
      val session = Session()
      val answer = session.start()
      session.hear(*texts)
      equal(code, answer.code)
      session.assertReleased()
    }
  },
  "com hipóteses, todas chegam ao app, sem repetir" to {
    val session = Session()
    val answer = session.start(withHypotheses = true)
    session.hear("12 por 8", "12x8 ", " 12 por 8")
    equal("transcript-hypotheses", answer.single["kind"])
    equal(listOf("12 por 8", "12x8"), answer.single["hypotheses"])
    session.assertReleased()
  },
  "hipóteses demais, longas demais ou nenhuma são recusadas inteiras" to {
    for (texts in listOf(arrayOf("1", "2", "3", "4", "5", "6"), arrayOf("12 por 8", "a".repeat(2001)), arrayOf())) {
      val session = Session()
      val answer = session.start(withHypotheses = true)
      session.hear(*texts)
      equal("no-result", answer.code)
      session.assertReleased()
    }
  },
  "cada erro do reconhecedor tem a sua mensagem" to {
    for ((error, code) in listOf(
      SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS to "permission-denied",
      SpeechRecognizer.ERROR_NO_MATCH to "no-result", SpeechRecognizer.ERROR_SPEECH_TIMEOUT to "no-result",
      SpeechRecognizer.ERROR_LANGUAGE_NOT_SUPPORTED to "model-missing",
      SpeechRecognizer.ERROR_LANGUAGE_UNAVAILABLE to "model-missing",
      SpeechRecognizer.ERROR_RECOGNIZER_BUSY to "resource-busy",
      SpeechRecognizer.ERROR_AUDIO to "interrupted", SpeechRecognizer.ERROR_CLIENT to "interrupted",
      SpeechRecognizer.ERROR_SERVER to "engine-failed",
    )) {
      val session = Session()
      val answer = session.start()
      session.engine.listener.onError(error)
      equal(code, answer.code)
      session.assertReleased()
    }
  },
  "cada etapa sem resposta termina no seu prazo" to {
    fun expires(seconds: Long, session: Session, answer: Answer) {
      Handler.advance(seconds * 1000 - 1)
      equal(0, answer.received.size)
      Handler.advance(1)
      equal("timeout", answer.code)
      session.assertReleased()
    }
    Session().let { val answer = Answer(); it.speech.prepare(1, answer); expires(10, it, answer) }
    Session().let { expires(30, it, it.start()) }
    Session().let { val answer = it.start(); it.engine.listener.onEndOfSpeech(); expires(10, it, answer) }
    Session().let { val answer = it.start(); equal(true, it.speech.finish(1)); expires(10, it, answer) }
  },
  "preparar e não começar libera tudo em 5 segundos" to {
    val session = Session()
    equal("ready", session.prepare().code)
    Handler.advance(5000)
    session.assertReleased()
    val late = Answer()
    session.speech.start(1, late)
    equal("language-unverified", late.code)
  },
  "sem o português instalado, avisa e não escuta" to {
    val session = Session()
    equal("model-missing", session.prepare(languages = listOf("en-US", "pt-PT")).code)
    equal(null, session.engine.request)
    session.assertReleased()
    equal("ready", Session().run { prepare(languages = listOf("PT_br")).also { speech.cancel(1) } }.code)
  },
  "sem microfone, nem abre o reconhecedor; perdido depois, não escuta" to {
    val denied = Session(Context().apply { hasMicrophone = false })
    equal("permission-denied", denied.prepare().code)
    equal(null, SpeechRecognizer.last)
    val revoked = Session()
    revoked.prepare()
    revoked.context.hasMicrophone = false
    val answer = Answer()
    revoked.speech.start(1, answer)
    equal("permission-denied", answer.code)
    equal(null, revoked.engine.request)
    revoked.assertReleased()
  },
  "conferir o idioma não exige microfone, mas diz quando ele falta" to {
    val session = Session(Context().apply { hasMicrophone = false })
    val answer = Answer()
    session.speech.checkLocalLanguage(-1, answer)
    session.engine.support.onError(SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS)
    equal("permission-required", answer.code)
    session.assertReleased()
  },
  "só uma tentativa por vez, também entre telas" to {
    val first = Session()
    val answer = first.start()
    equal("resource-busy", first.prepare(2).code)
    equal("resource-busy", Session().prepare(2).code)
    equal(0, answer.received.size)
    first.speech.cancel(1)
  },
  "cancelar responde uma vez, e o que chega depois é ignorado" to {
    val session = Session()
    val answer = session.start()
    val old = session.engine
    equal(true, session.speech.cancel(1))
    equal("cancelled", answer.code)
    session.assertReleased()

    val next = session.start(2)
    old.listener.onResults(Bundle(mapOf(SpeechRecognizer.RESULTS_RECOGNITION to arrayListOf("20 por 10"))))
    old.listener.onError(SpeechRecognizer.ERROR_CLIENT)
    equal(true, session.speech.cancel(1))
    equal(0, next.received.size)
    session.hear("doze por oito")
    equal("doze por oito", next.single["text"])
    equal(1, answer.received.size)
  },
  "terminar a fala vale uma vez só" to {
    val session = Session()
    equal(false, session.speech.finish(1))
    val answer = session.start()
    equal(false, session.speech.finish(2))
    equal(true, session.speech.finish(1))
    equal(true, session.engine.isStopped)
    equal(false, session.speech.finish(1))
    session.hear("doze por oito")
    equal("transcript", answer.single["kind"])
  },
  "sair do app, uma ligação ou o áudio ocupado param a escuta" to {
    for (stop in listOf<(Session) -> Unit>(
      { it.speech.interrupt() },
      { Looper.isOnMainThread = false; it.speech.interrupt(); Handler.advance(0) },
      { it.context.audio.held!!.listener!!.onAudioFocusChange(AudioManager.AUDIOFOCUS_LOSS) },
    )) {
      val session = Session()
      val answer = session.start()
      stop(session)
      equal("interrupted", answer.code)
      session.assertReleased()
    }
    val busy = Session(Context().apply { audio.isFocusGranted = false })
    equal("interrupted", busy.start().code)
    equal(null, busy.engine.request)
  },
  // Por último: a falha ao liberar o microfone bloqueia a voz até o app reiniciar, de propósito.
  "se o microfone não for liberado, avisa e não abre outro" to {
    val session = Session()
    val answer = session.start()
    session.engine.failsToDestroy = true
    session.hear("doze por oito")
    equal("cleanup-failed", answer.code)
    equal(null, session.context.audio.held)
    equal("cleanup-failed", session.prepare(2).code)
    equal(false, session.speech.cancel(2))
    equal("resource-busy", Session().prepare(3).code)
  },
)

fun main() {
  val failures = checks.filter { (name, check) ->
    Build.VERSION.SDK_INT = 34
    SpeechRecognizer.isInstalled = true
    SpeechRecognizer.last = null
    Looper.isOnMainThread = true
    val error = runCatching(check).exceptionOrNull()
    println(if (error == null) "ok - $name" else "FALHOU - $name: $error")
    error != null
  }
  if (failures.isNotEmpty()) throw AssertionError("${failures.size} de ${checks.size} conferências da voz falharam")
  println("${checks.size} conferências da voz passaram (dublês do Android, tempo simulado)")
}
