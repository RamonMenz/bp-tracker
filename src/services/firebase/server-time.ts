import { auth } from '@/services/firebase';

/**
 * A hora do servidor em milissegundos, lida na emissão de um token novo do login: não depende do
 * relógio do aparelho nem de outro serviço. `null` sem sessão ou sem resposta.
 */
export async function fetchServerTime(): Promise<number | null> {
  try {
    const token = await auth.currentUser?.getIdTokenResult(true);
    const issuedAt = Date.parse(token?.issuedAtTime ?? '');
    return Number.isNaN(issuedAt) ? null : issuedAt;
  } catch {
    // Sem a hora não há o que corrigir: quem chama informa a falha original.
    return null;
  }
}
