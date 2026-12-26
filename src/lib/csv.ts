import { classifyBloodPressure, type BpCategory } from '@/domain/bp-classification';
import { formatSessionReadings } from '@/lib/session-readings-format';
import type { Reading } from '@/types/models';

const CSV_HEADER = 'data;hora;sistolica;diastolica;pulso;categoria;observacao;medicoes_da_sessao;enviada_em';
const SEPARATOR = ';';
const LINE_BREAK = '\r\n';

// Excel no Windows só reconhece UTF-8 sem esse marcador se o separador for `;` — o BOM evita
// que ç/ã virem lixo ao abrir o arquivo (PLAN §3.4/§5, tabela de riscos).
const BOM = '﻿';

// Ao ver o BOM, o Excel assume vírgula como separador e ignora o separador de lista da
// localidade do sistema (pt-BR usa `;`) — o resultado é a linha inteira caindo numa única
// célula, com números, `;` e texto acentuado misturados, o que o usuário lê como "os
// caracteres não aparecem direito". A diretiva `sep=;` como primeira linha do arquivo é o
// mecanismo que o próprio Excel expõe para sobrepor essa heurística.
// Custo aceito: quem abrir o CSV num editor de texto puro ou importar programaticamente sem
// tratamento especial vê essa linha como uma linha de dados a mais (por isso ela não entra em
// CSV_HEADER nem é tratada como linha de leitura).
const SEP_DIRECTIVE = 'sep=;';

const CATEGORY_LABEL: Record<BpCategory, string> = {
  normal: 'Normal',
  elevated: 'Elevada',
  stage1: 'Estágio 1',
  stage2: 'Estágio 2',
  crisis: 'Crise',
};

const dateFormatter = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
const timeFormatter = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' });

/**
 * Planilhas leem como fórmula a célula que começa por um destes sinais: "- tontura" viraria #NOME?.
 * O apóstrofo é a proteção usual para CSV; aparece no texto, mas a observação chega inteira.
 */
function escapeFormula(value: string): string {
  return /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
}

/** Aspas duplas escapam aspas (`"` -> `""`); campo entra entre aspas se contiver o separador, aspas ou quebra de linha. */
function escapeCsvField(value: string): string {
  const needsQuoting = value.includes(SEPARATOR) || value.includes('"') || value.includes('\n') || value.includes('\r');

  if (!needsQuoting) {
    return value;
  }

  return `"${value.replace(/"/g, '""')}"`;
}

/** Medição a exportar; `hasPendingWrites` marca a que o servidor ainda não confirmou. */
export type CsvReading = Reading & { hasPendingWrites?: boolean };

function readingToRow(reading: CsvReading): string {
  const category = classifyBloodPressure(reading.systolic, reading.diastolic);

  const fields = [
    dateFormatter.format(reading.measuredAt),
    timeFormatter.format(reading.measuredAt),
    String(reading.systolic),
    String(reading.diastolic),
    reading.pulse === null ? '' : String(reading.pulse),
    CATEGORY_LABEL[category],
    reading.note === null ? '' : escapeFormula(reading.note),
    reading.sessionReadings === null ? '' : formatSessionReadings(reading.sessionReadings),
    // Hora do servidor na criação, que a edição não muda: longe de data/hora, revela horário errado.
    reading.hasPendingWrites
      ? 'pendente'
      : `${dateFormatter.format(reading.createdAt)} ${timeFormatter.format(reading.createdAt)}`,
  ];

  return fields.map(escapeCsvField).join(SEPARATOR);
}

export function readingsToCsv(readings: readonly CsvReading[]): string {
  const rows = readings.map(readingToRow);
  return BOM + [SEP_DIRECTIVE, CSV_HEADER, ...rows].join(LINE_BREAK);
}
