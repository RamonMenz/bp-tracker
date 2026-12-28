package android.os

object Build {
  object VERSION { var SDK_INT = 34 }
}

class Bundle(private val lists: Map<String, ArrayList<String>> = emptyMap()) {
  fun getStringArrayList(key: String): ArrayList<String>? = lists[key]
}

class Looper private constructor() {
  companion object {
    private val main = Looper()
    var isOnMainThread = true
    fun getMainLooper() = main
    fun myLooper(): Looper? = if (isOnMainThread) main else null
  }
}

/** Fila com relógio simulado: o teste avança o tempo, e nada espera de verdade. */
class Handler(looper: Looper) {
  fun post(task: Runnable) = postDelayed(task, 0)
  fun postDelayed(task: Runnable, delayMs: Long): Boolean = queue.add(Entry(now + delayMs, task))
  fun removeCallbacks(task: Runnable) { queue.removeAll { it.task === task } }

  class Entry(val at: Long, val task: Runnable)
  companion object {
    private var now = 0L
    private val queue = mutableListOf<Entry>()
    val waiting get() = queue.size
    fun advance(ms: Long) {
      val end = now + ms
      while (true) {
        val next = queue.filter { it.at <= end }.minByOrNull { it.at } ?: break
        queue.remove(next)
        now = next.at
        next.task.run()
      }
      now = end
    }
  }
}
