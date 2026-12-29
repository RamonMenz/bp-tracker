import type { PastedReading } from '@/lib/pasted-reading';

/** No Android o próprio sistema insere e corta o texto colado. */
export function usePastedReading(_isActive: boolean, _onPaste: (pasted: PastedReading) => boolean): void {}
