// Login do Google no emulador de Auth. O popup do SDK depende de https://apis.google.com, inclusive
// com o emulador; aqui é usado o mecanismo documentado para testes: uma credencial do Google com o
// id_token em JSON sem assinatura, que só o emulador aceita. O token emitido traz
// sign_in_provider "google.com", como as security rules exigem.
import { GoogleAuthProvider, reauthenticateWithCredential, signInWithCredential, type User, type UserCredential } from 'firebase/auth';

import { auth } from '@/services/firebase';

function syntheticCredential() {
  const account = (globalThis as { __aferiE2EAccount?: { sub: string; email: string; name: string } }).__aferiE2EAccount;
  if (!account) throw new Error('Conta sintética do e2e ausente.');
  return GoogleAuthProvider.credential(JSON.stringify({ ...account, email_verified: true }));
}

export function signInWithGoogle(): Promise<UserCredential> {
  return signInWithCredential(auth, syntheticCredential());
}

export async function reauthenticateWithGoogle(user: User): Promise<void> {
  await reauthenticateWithCredential(user, syntheticCredential());
}
