// A API legada (documentDirectory/writeAsStringAsync) foi movida para este subpath no SDK 57 —
// a raiz 'expo-file-system' agora expõe só a API nova baseada em File/Directory/Paths.
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';

import { logError } from '@/lib/logger';

const WRITE_FAILED_MESSAGE = 'Não foi possível preparar o arquivo para compartilhar. Tente novamente.';
const SHARE_UNAVAILABLE_MESSAGE = 'Compartilhamento não está disponível neste aparelho.';
const SHARE_FAILED_MESSAGE = 'Não foi possível compartilhar o arquivo. Tente novamente.';

const EXPORT_DIRECTORY_NAME = 'aferi-csv';
/** Nome dos arquivos que versões anteriores deixavam em `documentDirectory`, sem nunca apagar. */
const LEGACY_EXPORT_NAME = /^pressao-[\d_a-]+\.csv$/;
/** A folha de compartilhamento fecha antes de o app de destino terminar de ler (como no PDF). */
export const CSV_SHARE_GRACE_MS = 5 * 60_000;

async function deleteQuietly(uri: string): Promise<void> {
  try {
    await FileSystem.deleteAsync(uri, { idempotent: true });
  } catch {
    // Sem a exceção nativa: ela cita o caminho do arquivo.
    logError('export.cleanup', new Error('csv-cleanup-failed'));
  }
}

/** Grava no cache do app, compartilha e apaga: a cópia que fica é a que o usuário escolheu guardar. */
export async function saveAndShareCsv(filename: string, csv: string): Promise<void> {
  // Uma pasta por exportação: apagar uma não alcança outra que ainda esteja sendo lida.
  const directory = `${FileSystem.cacheDirectory}${EXPORT_DIRECTORY_NAME}/${Date.now()}/`;
  const uri = `${directory}${filename}`;

  try {
    await FileSystem.makeDirectoryAsync(directory, { intermediates: true });
    await FileSystem.writeAsStringAsync(uri, csv, { encoding: FileSystem.EncodingType.UTF8 });
  } catch {
    await deleteQuietly(directory);
    throw new Error(WRITE_FAILED_MESSAGE);
  }

  const isAvailable = await Sharing.isAvailableAsync();

  if (!isAvailable) {
    await deleteQuietly(directory);
    throw new Error(SHARE_UNAVAILABLE_MESSAGE);
  }

  try {
    await Sharing.shareAsync(uri, {
      mimeType: 'text/csv',
      UTI: 'public.comma-separated-values-text',
    });
  } catch {
    await deleteQuietly(directory);
    throw new Error(SHARE_FAILED_MESSAGE);
  }

  setTimeout(() => void deleteQuietly(directory), CSV_SHARE_GRACE_MS);
}

/** Apaga o que sobrou de exportações: app fechado durante a carência e arquivos de versões antigas. */
export async function clearExportedCsvFiles(): Promise<void> {
  await deleteQuietly(`${FileSystem.cacheDirectory}${EXPORT_DIRECTORY_NAME}/`);

  try {
    const names = await FileSystem.readDirectoryAsync(FileSystem.documentDirectory ?? '');

    for (const name of names.filter((candidate) => LEGACY_EXPORT_NAME.test(candidate))) {
      await deleteQuietly(`${FileSystem.documentDirectory}${name}`);
    }
  } catch {
    logError('export.cleanup', new Error('csv-list-failed'));
  }
}
