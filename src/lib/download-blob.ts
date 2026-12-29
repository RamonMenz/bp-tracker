/**
 * Tempo até liberar a URL de objeto. O `click()` só AGENDA o download, e o Safari do iPhone ainda pergunta
 * se a pessoa quer baixar: descartar antes disso faz o download falhar (bugs.webkit.org/211234; ver também
 * spec-relatorio-pdf §3.5.2). Não há evento de "download concluído" — o atraso é a margem para o navegador
 * consumir o Blob.
 */
export const OBJECT_URL_REVOKE_DELAY_MS = 60_000;

/** Baixa um arquivo na Web por Blob + URL de objeto, sem enviar nada a servidor. */
export function downloadBlob(fileName: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);

  try {
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.rel = 'noopener';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), OBJECT_URL_REVOKE_DELAY_MS);
  }
}
