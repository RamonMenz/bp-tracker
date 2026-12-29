import { useEffect } from 'react';

import { parsePastedReading, type PastedReading } from '@/lib/pasted-reading';

/**
 * Enquanto o campo está em foco, lê o que foi colado antes de o navegador cortar no limite de três caracteres,
 * que transformava " 130 " em 13. `onPaste` diz se aproveitou; senão, o navegador cola como sempre.
 */
export function usePastedReading(isActive: boolean, onPaste: (pasted: PastedReading) => boolean): void {
  useEffect(() => {
    if (!isActive) return undefined;
    const handlePaste = (event: ClipboardEvent) => {
      const field = event.target;
      if (!(field instanceof HTMLInputElement)) return;
      const pasted = parsePastedReading(event.clipboardData?.getData('text/plain') ?? '');
      // Um número colado no meio de outro completa o que já estava lá.
      const replacesAll = field.selectionStart === 0 && field.selectionEnd === field.value.length;
      if (pasted === null || (pasted.kind === 'number' && !replacesAll)) return;
      if (onPaste(pasted)) event.preventDefault();
    };
    document.addEventListener('paste', handlePaste);
    return () => document.removeEventListener('paste', handlePaste);
  }, [isActive, onPaste]);
}
