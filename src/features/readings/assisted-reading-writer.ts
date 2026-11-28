import { createAssistedConfirmation, type AssistedWriteContext, type OnPendingAssistedSync } from './confirmed-assisted-reading';

/** Porta da tela autenticada. Exige flag, UID, epoch e aceite atuais.
 * Demonstrações não importam este módulo.
 */
export function prepareAssistedReadingWriter(currentContext: () => AssistedWriteContext, onPendingSync?: OnPendingAssistedSync) {
  return createAssistedConfirmation({
    currentContext,
    onPendingSync,
    loadWriter: async () => {
      // require tardio é suportado pelo Metro e pelo Jest: não avaliar Firebase
      // no import desta porta, nem antes do gesto explícito de confirmação.
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { addReading } = require('./readings.repo') as typeof import('./readings.repo');
      return addReading;
    },
  });
}
