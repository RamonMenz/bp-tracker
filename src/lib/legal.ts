/**
 * URL pública da política de privacidade (public/privacidade.html, servida pela Vercel).
 *
 * Constante, não variável de ambiente: a URL não é segredo, e uma variável a mais seria mais um
 * item a esquecer no EAS de produção — o link quebraria em silêncio.
 *
 * Sempre o site de produção: o app Android e o site de teste abrem a mesma página.
 */
export const PRIVACY_POLICY_URL = 'https://bp-tracker-smoky.vercel.app/privacidade.html';

/**
 * Versão da política que o usuário precisa ter aceitado (LGPD art. 11, I). Gravada junto com o
 * aceite em `users/{uid}.privacyConsent.version`. Quando a política mudar de forma relevante,
 * troque o valor — quem aceitou uma versão anterior passa pelo consentimento de novo. Acompanha a
 * data de vigência de public/privacidade.html, sempre como AAAA-MM-DD: a comparação abaixo depende disso.
 */
export const PRIVACY_POLICY_VERSION = '2026-10-01';

/**
 * O aceite de uma versão mais nova também vale. O site se atualiza sozinho e o app Android não: exigindo a versão
 * exata, cada um pediria de novo a autorização que a pessoa acabou de dar no outro.
 */
export function coversCurrentPolicy(acceptedVersion: string | undefined): boolean {
  return acceptedVersion !== undefined && /^\d{4}-\d{2}-\d{2}$/.test(acceptedVersion) && acceptedVersion >= PRIVACY_POLICY_VERSION;
}
