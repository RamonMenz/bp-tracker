// API legada do expo-file-system (subcaminho no SDK 57), a mesma de src/lib/file.native.ts.
import * as FileSystem from 'expo-file-system/legacy';

import type { HistoryCopyStorage } from './history-copy.repo';

const FILE_NAME = /^([A-Za-z0-9]+)\.bundle$/;

/** Área privada do app, sem criptografia própria e fora do backup (`allowBackup: false`). */
function directory(): string {
  if (FileSystem.documentDirectory === null) throw new Error('history-copy-directory-unavailable');
  return `${FileSystem.documentDirectory}aferi-historico/`;
}

const fileOf = (uid: string) => `${directory()}${uid}.bundle`;

// Arquivo, e não AsyncStorage: anos de medições passam do limite de tamanho de cada item dele.
export const historyCopyStorage: HistoryCopyStorage | null = {
  read: async (uid) => ((await FileSystem.getInfoAsync(fileOf(uid))).exists ? FileSystem.readAsStringAsync(fileOf(uid)) : null),
  write: async (uid, content) => {
    await FileSystem.makeDirectoryAsync(directory(), { intermediates: true });
    // O arquivo só troca de lugar depois de inteiro: o app pode fechar no meio da gravação.
    const partial = `${fileOf(uid)}.partial`;
    await FileSystem.writeAsStringAsync(partial, content);
    await FileSystem.moveAsync({ from: partial, to: fileOf(uid) });
  },
  remove: async (uid) => {
    await FileSystem.deleteAsync(`${fileOf(uid)}.partial`, { idempotent: true });
    await FileSystem.deleteAsync(fileOf(uid), { idempotent: true });
  },
  owners: async () => {
    if (!(await FileSystem.getInfoAsync(directory())).exists) return [];
    const names = await FileSystem.readDirectoryAsync(directory());
    return [...new Set(names.flatMap((name) => FILE_NAME.exec(name.replace(/\.partial$/, ''))?.[1] ?? []))];
  },
};
