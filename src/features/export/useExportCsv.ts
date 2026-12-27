import { useState } from 'react';

import { useSession } from '@/features/auth/useSession';
import { getAllReadings, type ReadingDateRange } from '@/features/readings/readings.repo';
import { readingsToCsv } from '@/lib/csv';
import { saveAndShareCsv } from '@/lib/file';
import type { ReportSourceSnapshot } from '@/lib/report/report-model';

export interface UseExportCsvResult {
  /** Sem `range`, exporta o histórico inteiro (comportamento atual). Com `range`, só o período. */
  exportCsv: (range?: ReadingDateRange) => Promise<void>;
  isExporting: boolean;
  error: string | null;
  /** O arquivo pode sair incompleto: a mensagem espera por `confirmExport` ou `cancelExport`. */
  incompleteWarning: string | null;
  confirmExport: () => Promise<void>;
  cancelExport: () => void;
}

interface PreparedExport {
  uid: string;
  filename: string;
  csv: string;
  warning: string;
}

const NOT_SIGNED_IN_MESSAGE = 'Sessão expirada. Faça login novamente.';
const EMPTY_MESSAGE = 'Nenhuma medição para exportar ainda.';
const EMPTY_RANGE_MESSAGE = 'Nenhuma medição no período selecionado.';
const EMPTY_UNCONFIRMED_MESSAGE =
  'Nenhuma medição encontrada neste aparelho, e o servidor não respondeu. Verifique sua conexão e tente novamente.';
const GENERIC_MESSAGE = 'Não foi possível exportar o arquivo. Tente novamente.';

function formatDateComponents(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

/** Sem `range` (exportação de tudo), o nome carrega a data de hoje — comportamento atual, intacto. */
function buildFilename(range?: ReadingDateRange): string {
  if (range === undefined) {
    return `pressao-${formatDateComponents(new Date())}.csv`;
  }

  return `pressao-${formatDateComponents(range.start)}_a_${formatDateComponents(range.end)}.csv`;
}

/** null quando o servidor confirmou a lista inteira. */
function buildIncompleteWarning({ readings, fromCache, omittedCount }: ReportSourceSnapshot): string | null {
  const parts: string[] = [];

  if (fromCache) {
    const count = readings.length === 1 ? 'a única medição guardada' : `as ${readings.length} medições guardadas`;
    parts.push(`Sem resposta do servidor. O arquivo terá só ${count} neste aparelho e pode estar incompleto.`);
  }

  if (omittedCount > 0) {
    parts.push(
      omittedCount === 1
        ? '1 medição não pôde ser lida e ficará fora do arquivo.'
        : `${omittedCount} medições não puderam ser lidas e ficarão fora do arquivo.`,
    );
  }

  return parts.length === 0 ? null : parts.join(' ');
}

export function useExportCsv(): UseExportCsvResult {
  const { user } = useSession();
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [prepared, setPrepared] = useState<PreparedExport | null>(null);

  async function share(filename: string, csv: string): Promise<void> {
    try {
      await saveAndShareCsv(filename, csv);
    } catch (shareError) {
      setError(shareError instanceof Error ? shareError.message : GENERIC_MESSAGE);
    }
  }

  async function exportCsv(range?: ReadingDateRange): Promise<void> {
    if (user === null) {
      setError(NOT_SIGNED_IN_MESSAGE);
      return;
    }

    setError(null);
    setPrepared(null);
    setIsExporting(true);

    try {
      console.warn('TEMPO inicio');
      const snapshot = await getAllReadings(user.uid, range);
      console.warn(`TEMPO csv lido ${snapshot.readings.length} doAparelho=${snapshot.fromCache}`);
      const warning = buildIncompleteWarning(snapshot);

      if (snapshot.readings.length === 0) {
        const emptyMessage = range === undefined ? EMPTY_MESSAGE : EMPTY_RANGE_MESSAGE;
        setError(snapshot.fromCache ? EMPTY_UNCONFIRMED_MESSAGE : (warning ?? emptyMessage));
        return;
      }

      const filename = buildFilename(range);
      const csv = readingsToCsv(snapshot.readings);
      console.warn(`TEMPO csv montado ${csv.length}`);

      if (warning === null) {
        await share(filename, csv);
      } else {
        setPrepared({ uid: user.uid, filename, csv, warning });
      }
    } catch (readError) {
      setError(readError instanceof Error ? readError.message : GENERIC_MESSAGE);
    } finally {
      setIsExporting(false);
    }
  }

  async function confirmExport(): Promise<void> {
    if (prepared === null || prepared.uid !== user?.uid) return;

    setPrepared(null);
    setIsExporting(true);
    await share(prepared.filename, prepared.csv);
    setIsExporting(false);
  }

  return {
    exportCsv,
    isExporting,
    error,
    // De outra conta, o arquivo preparado não existe para esta.
    incompleteWarning: prepared !== null && prepared.uid === user?.uid ? prepared.warning : null,
    confirmExport,
    cancelExport: () => setPrepared(null),
  };
}
