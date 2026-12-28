package android.content

import android.media.AudioManager

class Context(val audio: AudioManager = AudioManager()) {
  var hasMicrophone = true
  fun getSystemService(name: String): Any? = if (name == AUDIO_SERVICE) audio else null
  companion object { const val AUDIO_SERVICE = "audio" }
}

class Intent(val action: String) {
  val extras = mutableMapOf<String, Any>()
  fun putExtra(name: String, value: String): Intent { extras[name] = value; return this }
  fun putExtra(name: String, value: Boolean): Intent { extras[name] = value; return this }
  fun putExtra(name: String, value: Int): Intent { extras[name] = value; return this }
}
