// Inicialização REAL do produto (mesmo cache persistente em IndexedDB), ligada aos emuladores antes
// da primeira operação. As portas são as de firebase.json.
import { connectAuthEmulator } from 'firebase/auth';
import { connectFirestoreEmulator } from 'firebase/firestore';
import { connectFirestoreEmulator as connectLiteEmulator, getFirestore as getLiteFirestore } from 'firebase/firestore/lite';

import { app, auth, firestore } from '../../src/services/firebase/firebase.web';

if (!app.options.projectId?.startsWith('demo-')) {
  throw new Error('O e2e Web só roda com um projeto demo-*.');
}

connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
connectFirestoreEmulator(firestore, '127.0.0.1', 8080);
// A exclusão de conta usa o Firestore Lite, que é outra instância do mesmo app.
connectLiteEmulator(getLiteFirestore(app), '127.0.0.1', 8080);

export { app, auth, firestore };
export { getMessagingInstance } from '../../src/services/firebase/firebase.web';
