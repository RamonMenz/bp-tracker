package androidx.core.content

import android.content.Context
import android.content.pm.PackageManager
import java.util.concurrent.Executor

object ContextCompat {
  fun checkSelfPermission(context: Context, permission: String): Int =
    if (context.hasMicrophone) PackageManager.PERMISSION_GRANTED else PackageManager.PERMISSION_DENIED
  fun getMainExecutor(context: Context) = Executor { it.run() }
}
