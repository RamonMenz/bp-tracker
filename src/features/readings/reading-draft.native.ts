import type { ReadingDraft } from './reading-draft.web';

export type { ReadingDraft };

/** Só na Web: no Android a página não recarrega, e nada do que se digita vai para o disco antes de salvar. */
export function loadReadingDraft(_uid: string): ReadingDraft | null {
  return null;
}

export function saveReadingDraft(_uid: string, _draft: ReadingDraft): void {}

export function clearReadingDraft(): void {}

export function clearReadingDraftExcept(_uid: string | null): void {}
