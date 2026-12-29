import { usePathname } from 'expo-router';
import { useEffect } from 'react';

const TITLES: Record<string, string> = {
  '/': 'Registrar',
  '/history': 'Histórico',
  '/settings': 'Ajustes',
  '/sign-in': 'Entrar',
  '/consent': 'Autorização',
  '/onboarding': 'Como usar',
};

/** Só o nome da tela: o título fica no histórico do navegador, e nada da medição pode ir para lá. */
export function pageTitle(pathname: string): string {
  const name = pathname.startsWith('/edit-reading/') ? 'Editar medição' : TITLES[pathname];
  return name === undefined ? 'Aferi' : `${name} – Aferi`;
}

/** Diz ao leitor de tela, à aba e ao histórico do navegador qual tela está aberta. */
export function usePageTitle(): void {
  const pathname = usePathname();
  useEffect(() => { document.title = pageTitle(pathname); }, [pathname]);
}
