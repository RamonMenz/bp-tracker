package android.media

import android.os.Handler

class AudioAttributes private constructor() {
  class Builder {
    fun setUsage(usage: Int) = this
    fun setContentType(type: Int) = this
    fun build() = AudioAttributes()
  }
  companion object {
    const val USAGE_ASSISTANT = 16
    const val CONTENT_TYPE_SPEECH = 1
  }
}

class AudioFocusRequest private constructor(val listener: AudioManager.OnAudioFocusChangeListener?) {
  class Builder(gain: Int) {
    private var listener: AudioManager.OnAudioFocusChangeListener? = null
    fun setAudioAttributes(attributes: AudioAttributes) = this
    fun setOnAudioFocusChangeListener(listener: AudioManager.OnAudioFocusChangeListener, handler: Handler) =
      apply { this.listener = listener }
    fun build() = AudioFocusRequest(listener)
  }
}

class AudioManager {
  fun interface OnAudioFocusChangeListener { fun onAudioFocusChange(change: Int) }
  var isFocusGranted = true
  var held: AudioFocusRequest? = null
  fun requestAudioFocus(request: AudioFocusRequest): Int {
    if (!isFocusGranted) return AUDIOFOCUS_REQUEST_FAILED
    held = request
    return AUDIOFOCUS_REQUEST_GRANTED
  }
  fun abandonAudioFocusRequest(request: AudioFocusRequest): Int {
    if (held === request) held = null
    return AUDIOFOCUS_REQUEST_GRANTED
  }
  companion object {
    const val AUDIOFOCUS_GAIN = 1
    const val AUDIOFOCUS_GAIN_TRANSIENT_EXCLUSIVE = 4
    const val AUDIOFOCUS_LOSS = -1
    const val AUDIOFOCUS_REQUEST_FAILED = 0
    const val AUDIOFOCUS_REQUEST_GRANTED = 1
  }
}
