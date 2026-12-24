// Inicialização REAL do produto no Android (fila offline só em memória, sessão no AsyncStorage),
// ligada aos emuladores do computador. 10.0.2.2 é o computador visto de dentro do emulador Android e,
// ao contrário do `adb reverse`, deixa de responder em modo avião.
import { connectAuthEmulator } from 'firebase/auth';
import { connectFirestoreEmulator } from 'firebase/firestore';
import { connectFirestoreEmulator as connectLiteEmulator, getFirestore as getLiteFirestore } from 'firebase/firestore/lite';

import { app, auth, firestore } from '../../src/services/firebase/firebase.native';

if (!app.options.projectId?.startsWith('demo-')) {
  throw new Error('O e2e Android só roda com um projeto demo-*.');
}

connectAuthEmulator(auth, 'http://10.0.2.2:9099', { disableWarnings: true });
connectFirestoreEmulator(firestore, '10.0.2.2', 8080);
connectLiteEmulator(getLiteFirestore(app), '10.0.2.2', 8080);

export { app, auth, firestore };
