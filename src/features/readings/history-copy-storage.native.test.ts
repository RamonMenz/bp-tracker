import * as FileSystem from 'expo-file-system/legacy';

jest.unmock('./history-copy-storage');

const mockFiles = new Map<string, string>();
jest.mock('expo-file-system/legacy', () => ({
  documentDirectory: 'file:///files/',
  getInfoAsync: jest.fn(async (uri: string) => ({ exists: [...mockFiles.keys()].some((file) => file.startsWith(uri)) })),
  makeDirectoryAsync: jest.fn(async () => undefined),
  readAsStringAsync: jest.fn(async (uri: string) => mockFiles.get(uri)),
  writeAsStringAsync: jest.fn(async (uri: string, content: string) => { mockFiles.set(uri, content); }),
  moveAsync: jest.fn(async ({ from, to }: { from: string; to: string }) => { mockFiles.set(to, mockFiles.get(from)!); mockFiles.delete(from); }),
  deleteAsync: jest.fn(async (uri: string) => { mockFiles.delete(uri); }),
  readDirectoryAsync: jest.fn(async (uri: string) => [...mockFiles.keys()].filter((file) => file.startsWith(uri)).map((file) => file.slice(uri.length))),
}));

const { historyCopyStorage } = jest.requireActual<typeof import('./history-copy-storage.native')>('./history-copy-storage.native');
const disk = historyCopyStorage!;

beforeEach(() => mockFiles.clear());

it('grava uma cópia por conta, na área privada, e a devolve', async () => {
  expect(await disk.read('alice1')).toBeNull();
  await disk.write('alice1', 'a');
  await disk.write('bob2', 'b');

  expect([...mockFiles.keys()]).toEqual(['file:///files/aferi-historico/alice1.bundle', 'file:///files/aferi-historico/bob2.bundle']);
  expect(await disk.read('alice1')).toBe('a');
  expect(await disk.owners()).toEqual(['alice1', 'bob2']);
});

it('se a gravação para no meio, a cópia anterior continua valendo', async () => {
  await disk.write('alice1', 'inteira');
  jest.mocked(FileSystem.moveAsync).mockRejectedValueOnce(new Error('disco cheio'));

  await expect(disk.write('alice1', 'pela metade')).rejects.toThrow();
  expect(await disk.read('alice1')).toBe('inteira');
});

it('apaga também o que uma gravação interrompida deixou', async () => {
  mockFiles.set('file:///files/aferi-historico/alice1.bundle.partial', 'resto');
  expect(await disk.owners()).toEqual(['alice1']);
  await disk.remove('alice1');
  expect(mockFiles.size).toBe(0);
});

it('sem nenhuma cópia, não há contas a limpar', async () => {
  expect(await disk.owners()).toEqual([]);
});
