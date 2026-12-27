import * as Print from 'expo-print';

import { buildReportModel } from '@/lib/report/report-model';
import { civilDateOf, resolveReportPeriod } from '@/lib/report/report-period';
import { printRetryMs } from '@/lib/report/report-wait';

import { adoptPrintedFile, discardPrintedFile, sweepReportResidues } from './report-pdf-files';
import type { ReportPdfPipeline } from './report-pdf-platform.types';
import { A4_HEIGHT_PT, A4_WIDTH_PT, buildReportHtml } from './report-html';

/** Quanto esperar o PDF antes de começar outra tentativa; ele costuma levar menos de 5 s, e mais num relatório longo. */
export const PRINT_RETRY_MS = printRetryMs(0);
/** Com as três, a última ainda tem 14 s dentro do prazo da preparação (`reportTimeoutMs`). */
export const MAX_PRINT_ATTEMPTS = 3;

/**
 * O `expo-print` não guarda referência à WebView que monta o PDF: se o Android limpar a memória do
 * app nesse meio-tempo, ela é descartada e a Promise nunca termina. Por isso uma tentativa que demora
 * ganha outra ao lado, e vale a que terminar primeiro. A anterior segue valendo porque pode só estar lenta.
 */
function printWithRetry(options: Print.FilePrintOptions, retryMs: number): Promise<string> {
  return new Promise((resolve, reject) => {
    let attempts = 0;
    let isSettled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const settle = (finish: () => void) => {
      isSettled = true;
      clearTimeout(timer);
      finish();
    };

    const start = () => {
      attempts += 1;
      if (attempts < MAX_PRINT_ATTEMPTS) {
        timer = setTimeout(start, retryMs);
      }
      Print.printToFileAsync(options).then(
        ({ uri }) => {
          if (isSettled) {
            void discardPrintedFile(uri);
          } else {
            settle(() => resolve(uri));
          }
        },
        // A exceção do SDK pode citar caminho ou conteúdo: não é repassada.
        () => {
          if (!isSettled) {
            settle(() => reject(new Error('report-print-failed')));
          }
        },
      );
    };

    start();
  });
}

/**
 * Pipeline Android do relatório (spec-relatorio-pdf §7.1): mesmo período e mesmo modelo da Web,
 * renderizados pelo `expo-print` a partir do template HTML. Carregado por `import()` no adaptador
 * nativo só quando o usuário pede o PDF (PDF-01). Nunca importa jsPDF/AutoTable.
 *
 * A conversão pedido → período repete a do pipeline Web (`report-pdf-pipeline.ts`), que não é
 * importado aqui para não arrastar o renderizador jsPDF ao bundle Android; um teste confere que os
 * dois resolvem o mesmo período.
 */
export const reportPrintPipeline: ReportPdfPipeline = {
  resolvePeriod(request, preparedAt, timeZone) {
    if (request.kind !== 'custom') {
      return resolveReportPeriod(request, preparedAt, timeZone);
    }

    return resolveReportPeriod(
      { kind: 'custom', startDay: civilDateOf(request.start, timeZone), endDay: civilDateOf(request.end, timeZone) },
      preparedAt,
      timeZone,
    );
  },

  buildModel: buildReportModel,

  async render(model) {
    // Resíduos de gerações interrompidas saem antes de criar o próximo arquivo; falha na
    // varredura é registrada lá dentro e não impede o relatório.
    await sweepReportResidues();

    // A4 em pontos; `textZoom` fixo para o documento não mudar com a escala de fonte do sistema
    // (a interface do app continua respeitando a escala).
    const printedUri = await printWithRetry({
      html: buildReportHtml(model),
      width: A4_WIDTH_PT,
      height: A4_HEIGHT_PT,
      textZoom: 100,
      base64: false,
    }, printRetryMs(model.table.rows.length));

    return { kind: 'printed-file', uri: await adoptPrintedFile(printedUri, model.fileName) };
  },
};
