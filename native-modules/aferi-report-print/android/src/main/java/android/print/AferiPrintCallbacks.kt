// O construtor destas classes do Android só é visível dentro do pacote `android.print`.
package android.print

abstract class AferiLayoutCallback : PrintDocumentAdapter.LayoutResultCallback()

abstract class AferiWriteCallback : PrintDocumentAdapter.WriteResultCallback()
