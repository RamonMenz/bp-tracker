import { useEffect, useRef, useState } from 'react';

interface CloseWatcherLike {
  onclose: (() => void) | null;
  destroy: () => void;
}

/** O TypeScript ainda não descreve esta API. */
const getCloseWatcher = () => (globalThis as { CloseWatcher?: new () => CloseWatcherLike }).CloseWatcher;

/**
 * No Chrome do celular, o gesto de voltar fecha o diálogo aberto, em vez de trocar de tela ou sair do site.
 * Quem avisa é o navegador, sem mexer no histórico, que é do Expo Router. Onde a API não existe (Safari e
 * Firefox), nada muda.
 */
export function useBackCloses(isOpen: boolean, onRequestClose: (() => void) | undefined): void {
  const latestClose = useRef(onRequestClose);
  useEffect(() => { latestClose.current = onRequestClose; });
  // Cada aviso do navegador vale uma vez: se o diálogo continua aberto, é preciso pedir outro.
  const [requests, setRequests] = useState(0);

  useEffect(() => {
    const CloseWatcher = getCloseWatcher();
    if (!isOpen || CloseWatcher === undefined) return undefined;
    const watcher = new CloseWatcher();
    watcher.onclose = () => {
      latestClose.current?.();
      setRequests((count) => count + 1);
    };
    // O Esc também chega por aqui, mas dele já cuida o `Modal`: sem isto, uma tecla fecharia dois diálogos.
    const leaveEscapeToModal = (event: KeyboardEvent) => { if (event.key === 'Escape') event.preventDefault(); };
    document.addEventListener('keydown', leaveEscapeToModal);
    return () => {
      document.removeEventListener('keydown', leaveEscapeToModal);
      watcher.destroy();
    };
  }, [isOpen, requests]);
}
