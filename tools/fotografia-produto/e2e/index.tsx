// Harness e2e da fotografia EXPERIMENTAL (homologação). Renderiza a tela REAL do produto
// (src/screens/PhotoRegistration.web) com sessão SIMULADA e repositório em memória
// (fake-readings-repo.ts). Usado só por e2e.mjs; não faz parte do app nem do bundle do produto.
import '../../../global.css';

import { registerRootComponent } from 'expo';
import { useState } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import type { AssistedWriteContext } from '@/features/readings/confirmed-assisted-reading';
import { PhotoRegistration } from '@/screens/PhotoRegistration.web';

// Identidade ao vivo SIMULADA: trocar de conta muda o epoch antes de qualquer render.
let live: AssistedWriteContext = { uid: 'alice-e2e', epoch: {}, hasConsent: true, persistenceEnabled: true };
const getCurrentContext = () => live;

function Harness() {
  const [open, setOpen] = useState(false);
  const [epochId, setEpochId] = useState(1);
  const [saved, setSaved] = useState(0);
  function switchAccount() {
    live = { ...live, uid: live.uid === 'alice-e2e' ? 'bob-e2e' : 'alice-e2e', epoch: {} };
    setEpochId(id => id + 1);
  }
  return <Screen>
    <View className="gap-3">
      <Text>Harness e2e (sessão SIMULADA, repositório em memória). Medições salvas: {saved}</Text>
      {open ? <PhotoRegistration key={epochId} getCurrentContext={getCurrentContext}
        onClose={() => setOpen(false)}
        onSaved={() => { setSaved(count => count + 1); setOpen(false); }} />
        : <Button label="Abrir fotografia (harness)" onPress={() => setOpen(true)} />}
      <Button label="Simular troca de conta (harness)" variant="ghost" onPress={switchAccount} />
    </View>
  </Screen>;
}

function PhotoProductHarness() { return <SafeAreaProvider><Harness /></SafeAreaProvider>; }
registerRootComponent(PhotoProductHarness);
