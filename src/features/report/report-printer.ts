import { requireNativeModule } from 'expo';

interface NativePrinter {
  printToFile(html: string, width: number, height: number): Promise<string>;
}

/**
 * Transforma o HTML em PDF no Android e devolve onde ele ficou (`cache/Print/<uuid>.pdf`). `width` e
 * `height` em pontos. O módulo é do próprio app (`native-modules/aferi-report-print`): o `expo-print` não
 * guardava referência à página em montagem, e o PDF podia nunca ficar pronto.
 */
export function printHtmlToFile(html: string, width: number, height: number): Promise<string> {
  return requireNativeModule<NativePrinter>('AferiReportPrint').printToFile(html, width, height);
}
