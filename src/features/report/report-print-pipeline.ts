import { buildReportModel } from '@/lib/report/report-model';
import { civilDateOf, resolveReportPeriod } from '@/lib/report/report-period';

import { adoptPrintedFile, sweepReportResidues } from './report-pdf-files';
import type { ReportPdfPipeline } from './report-pdf-platform.types';
import { A4_HEIGHT_PT, A4_WIDTH_PT, buildReportHtml } from './report-html';
import { printHtmlToFile } from './report-printer';

/**
 * Pipeline Android do relatório (spec-relatorio-pdf §7.1): mesmo período e mesmo modelo da Web,
 * montados pelo módulo de impressão do app a partir do template HTML. Carregado por `import()` no adaptador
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

    let printedUri: string;
    try {
      printedUri = await printHtmlToFile(buildReportHtml(model), A4_WIDTH_PT, A4_HEIGHT_PT);
    } catch {
      // A exceção nativa pode citar caminho ou conteúdo: não é repassada.
      throw new Error('report-print-failed');
    }

    return { kind: 'printed-file', uri: await adoptPrintedFile(printedUri, model.fileName) };
  },
};
