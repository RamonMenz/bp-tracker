import AsyncStorage from '@react-native-async-storage/async-storage';

import type { ReadingOutboxStorage } from './reading-outbox';

// Área privada do app, sem criptografia própria e fora do backup (`allowBackup: false`).
export const readingOutboxStorage: ReadingOutboxStorage | null = AsyncStorage;
