// Harness de MEDIÇÃO de UX do registro. Renderiza a home REAL (app/(app)/index.tsx), com as entradas
// reais de fotografia e voz Web, sobre sessão, repositório e roteador SIMULADOS (fakes.tsx). Usado só
// por measure.mjs; não faz parte do app nem do bundle do produto. Dados apenas sintéticos.
import '../../global.css';

import { registerRootComponent } from 'expo';
import { colorScheme } from 'nativewind';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ConsentGateContext } from '@/features/privacy/useConsentGate';

import HistoryScreen from '../../app/(app)/history';
import RecordScreen from '../../app/(app)/index';

const CONSENT = { hasConsent: true, getHasConsent: () => true };
const params = new URLSearchParams(globalThis.location?.search ?? '');
if (params.get('tema') === 'escuro') colorScheme.set('dark');

function UxHarness() {
  return <SafeAreaProvider>
    <ConsentGateContext.Provider value={CONSENT}>
      {params.get('tela') === 'historico' ? <HistoryScreen /> : <RecordScreen />}
    </ConsentGateContext.Provider>
  </SafeAreaProvider>;
}
registerRootComponent(UxHarness);
