/**
 * `react-dom` já vem com o react-native-web (é o renderizador da Web), mas o projeto não instala
 * @types/react-dom. Declaração mínima só da função usada pelo visor da fotografia Web
 * (src/screens/PhotoRegistration.web.tsx), em vez de uma dependência de tipos inteira.
 */
declare module 'react-dom' {
  import type { ReactNode, ReactPortal } from 'react';

  export function createPortal(children: ReactNode, container: Element | DocumentFragment): ReactPortal;
}
