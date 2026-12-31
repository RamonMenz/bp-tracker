import type { DraftSlot, ReadingDraft, SecondMeasurementDraft } from './reading-draft.web';

export type { ReadingDraft };

/** Só na Web: no Android a página não recarrega, e nada do que se digita vai para o disco antes de salvar. */
const NO_DRAFT = { load: () => null, save: () => undefined, clear: () => undefined };

export const newReadingDraft: DraftSlot<ReadingDraft> = NO_DRAFT;
export const correctionDraft: DraftSlot<ReadingDraft & { readingId: string }> = NO_DRAFT;
export const secondMeasurementDraft: DraftSlot<SecondMeasurementDraft> = NO_DRAFT;

export function clearReadingDraftsExcept(_uid: string | null): void {}
