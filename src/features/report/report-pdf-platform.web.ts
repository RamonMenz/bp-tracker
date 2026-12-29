import { downloadBlob, OBJECT_URL_REVOKE_DELAY_MS } from '@/lib/download-blob';

import { isPrintedReportPdf, type PdfPreviewHandle, type ReportPdfArtifact, type ReportPdfPlatform } from './report-pdf-platform.types';

/** O pipeline Web só produz `Blob`; um arquivo do Android aqui é erro de programação. */
function asBlob(pdf: ReportPdfArtifact): Blob {
  if (isPrintedReportPdf(pdf)) {
    throw new Error('report-pdf-artifact-mismatch');
  }

  return pdf;
}

/** Baixa o PDF por Blob + URL de objeto, sem enviar nada a servidor. */
export function downloadPdf(fileName: string, pdf: ReportPdfArtifact): void {
  downloadBlob(fileName, asBlob(pdf));
}

/**
 * URL de objeto para o `<iframe>` de pré-visualização (e para abrir numa aba). `release` é
 * idempotente e só AGENDA a revogação: uma aba aberta a partir da prévia ainda pode estar
 * carregando o documento quando o diálogo fecha.
 */
export function openPdfPreview(pdf: ReportPdfArtifact): PdfPreviewHandle {
  const url = URL.createObjectURL(asBlob(pdf));
  let isReleased = false;

  return {
    url,
    release: () => {
      if (isReleased) {
        return;
      }

      isReleased = true;
      setTimeout(() => URL.revokeObjectURL(url), OBJECT_URL_REVOKE_DELAY_MS);
    },
  };
}

export const reportPdfPlatform: ReportPdfPlatform = {
  isAvailable: true,
  deliveryMode: 'download',
  loadPipeline: async () => (await import('./report-pdf-pipeline')).reportPdfPipeline,
  deliver: downloadPdf,
  openPreview: openPdfPreview,
};
