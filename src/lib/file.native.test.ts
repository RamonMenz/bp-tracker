import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';

import { clearExportedCsvFiles, CSV_SHARE_GRACE_MS, saveAndShareCsv } from './file.native';

const CACHE = 'file:///cache/';
const DOCUMENTS = 'file:///files/';

jest.mock('@/lib/logger', () => ({ logError: jest.fn() }));
jest.mock('expo-sharing', () => ({ isAvailableAsync: jest.fn(), shareAsync: jest.fn() }));
jest.mock('expo-file-system/legacy', () => ({
  cacheDirectory: 'file:///cache/',
  documentDirectory: 'file:///files/',
  EncodingType: { UTF8: 'utf8' },
  makeDirectoryAsync: jest.fn(),
  writeAsStringAsync: jest.fn(),
  deleteAsync: jest.fn(),
  readDirectoryAsync: jest.fn(),
}));

const mockDelete = jest.mocked(FileSystem.deleteAsync);
const mockShare = jest.mocked(Sharing.shareAsync);

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers();
  mockDelete.mockResolvedValue(undefined);
  mockShare.mockResolvedValue(undefined);
  jest.mocked(Sharing.isAvailableAsync).mockResolvedValue(true);
  jest.mocked(FileSystem.readDirectoryAsync).mockResolvedValue([]);
});

afterEach(() => jest.useRealTimers());

it('grava no cache, nunca nos documentos, e apaga depois da carência', async () => {
  await saveAndShareCsv('pressao-2026-12-26.csv', 'conteudo');

  const uri = mockShare.mock.calls[0][0];
  expect(uri).toMatch(/^file:\/\/\/cache\/aferi-csv\/\d+\/pressao-2026-12-26\.csv$/);
  expect(mockDelete).not.toHaveBeenCalled();

  await jest.advanceTimersByTimeAsync(CSV_SHARE_GRACE_MS);
  expect(mockDelete).toHaveBeenCalledWith(uri.replace('pressao-2026-12-26.csv', ''), { idempotent: true });
});

it('apaga na hora o que não chegou a ser compartilhado', async () => {
  mockShare.mockRejectedValue(new Error('caminho-do-arquivo'));

  await expect(saveAndShareCsv('pressao-2026-12-26.csv', 'conteudo')).rejects.toThrow('Não foi possível compartilhar o arquivo.');
  expect(mockDelete).toHaveBeenCalledTimes(1);
});

it('limpa a pasta de exportações e só os CSVs que versões antigas deixaram nos documentos', async () => {
  jest.mocked(FileSystem.readDirectoryAsync).mockResolvedValue([
    'pressao-2026-08-21.csv', 'pressao-2026-07-01_a_2026-08-21.csv', 'outro.csv', 'RCTAsyncLocalStorage',
  ]);

  await clearExportedCsvFiles();

  expect(mockDelete.mock.calls.map(([uri]) => uri)).toEqual([
    `${CACHE}aferi-csv/`,
    `${DOCUMENTS}pressao-2026-08-21.csv`,
    `${DOCUMENTS}pressao-2026-07-01_a_2026-08-21.csv`,
  ]);
});
