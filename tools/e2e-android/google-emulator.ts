// Login do Google no emulador de Auth, como em tools/e2e-web/google-emulator.ts: id_token em JSON sem
// assinatura, que só o emulador aceita. A tela nativa do Google fica sem cobertura.
import { GoogleAuthProvider, reauthenticateWithCredential, signInWithCredential, type User, type UserCredential } from 'firebase/auth';

import { auth } from '@/services/firebase';

const ACCOUNT = { sub: 'e2e-android', email: 'android@example.com', name: 'Conta android', email_verified: true };
const syntheticCredential = () => GoogleAuthProvider.credential(JSON.stringify(ACCOUNT));

export function signInWithGoogle(): Promise<UserCredential> {
  return signInWithCredential(auth, syntheticCredential());
}

export async function reauthenticateWithGoogle(user: User): Promise<void> {
  await reauthenticateWithCredential(user, syntheticCredential());
}
