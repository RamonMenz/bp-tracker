import { downloadBlob } from './download-blob';

const DOWNLOAD_FAILED_MESSAGE = 'Não foi possível baixar o arquivo. Tente novamente.';

export async function saveAndShareCsv(filename: string, csv: string): Promise<void> {
  try {
    downloadBlob(filename, new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  } catch {
    throw new Error(DOWNLOAD_FAILED_MESSAGE);
  }
}

/** Na Web o arquivo vai direto para os downloads do navegador: o app não guarda cópia. */
export async function clearExportedCsvFiles(): Promise<void> {}
