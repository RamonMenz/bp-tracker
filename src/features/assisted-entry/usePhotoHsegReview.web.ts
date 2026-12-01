import { useLayoutEffect, useRef, useState } from 'react';

import type { CandidateSet } from '@/domain/assisted-entry';
import type { createAssistedConfirmation } from '@/features/readings/confirmed-assisted-reading';
import type { FirstMeasurement } from '@/features/readings/useSecondMeasurementFlow';
import {
  createPhotoHsegSession, isPhotoHsegBusy, PHOTO_DEVICES, type PhotoDevice, type PhotoHsegState,
} from '@/services/recognition/web-photo-hseg.web';

import { useCandidateReview } from './useCandidateReview';

type Confirmation = ReturnType<typeof createAssistedConfirmation>;
export interface PhotoHsegReviewOptions {
  confirmation: Confirmation;
  onSaved: (reading: FirstMeasurement) => void;
  isCurrent: () => boolean;
}

export const PHOTO_NOTHING_READ = 'Nenhum valor foi lido com segurança. Tire outra fotografia ou use o registro manual.';

/**
 * Fotografia EXPERIMENTAL (homologação): câmera Web + leitor H-seg v2 congelado + revisão
 * compartilhada em modo de reconhecimento, com a porta de confirmação da V2 e origem 'photo'.
 * Só "Confirmar e salvar medição" chama a escrita. Cancelar, tirar outra foto, ocultar a página,
 * desmontar ou trocar de conta descartam o rascunho, e nada é escrito nem enfileirado.
 */
export function usePhotoHsegReview(options: PhotoHsegReviewOptions) {
  // Porta e callbacks fixos por montagem: trocar de conta remonta a tela (key = epoch).
  const [settings] = useState(() => options);
  const clinical = useRef<{ reviewAttempt: number; persistAttempt: number | null } | null>(null);
  const [persistenceReady, setPersistenceReady] = useState(false);
  const [inputIssue, setInputIssue] = useState<string | null>(null);
  const review = useCandidateReview('photo', {
    simulation: false,
    onInvalidate: () => { clinical.current = null; settings.confirmation.cancel(); },
    onConfirmDraft: async (draft, reviewAttempt, values) => {
      const attempt = clinical.current;
      if (!attempt || attempt.reviewAttempt !== reviewAttempt || attempt.persistAttempt === null || !settings.isCurrent()) return false;
      const ticket = settings.confirmation.revise(attempt.persistAttempt, draft);
      if (!ticket) return false;
      const result = await settings.confirmation.confirmAndSave(ticket);
      if (result.kind !== 'acknowledged' || clinical.current !== attempt || !settings.isCurrent()) return false;
      settings.onSaved({ ...values, id: result.readingId });
      return true;
    },
  });
  const [state, setState] = useState<PhotoHsegState>({ phase: 'idle', issue: null, torch: null });
  const [device, setDeviceState] = useState<PhotoDevice>(PHOTO_DEVICES[0].id);
  const video = useRef<HTMLVideoElement | null>(null);
  const attempt = useRef(0);
  const session = useRef<ReturnType<typeof createPhotoHsegSession> | null>(null);

  function receive(candidates: CandidateSet) {
    const id = attempt.current;
    if (!review.isWaitingFor(id)) return; // tardio ou de tentativa descartada
    if (!settings.isCurrent()) { review.cancel(); return; }
    if (Object.values(candidates.fields).every(field => field.status !== 'candidate')) {
      review.cancel();
      setInputIssue(PHOTO_NOTHING_READ);
      return;
    }
    setInputIssue(null);
    review.receive(id, candidates);
  }

  useLayoutEffect(() => {
    const capture = createPhotoHsegSession(() => video.current, next => {
      setState(next);
      if ((next.phase === 'failed' || next.phase === 'cancelled') && review.isWaitingFor(attempt.current)) review.cancel();
    }, receive);
    session.current = capture;
    const stop = () => { review.cancel(); void capture.cancel(); };
    const visibility = () => { if (document.visibilityState !== 'visible') stop(); };
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('pagehide', stop);
    return () => {
      session.current = null;
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('pagehide', stop);
      clinical.current = null;
      settings.confirmation.cancel();
      capture.dispose();
    };
    // Instância por montagem; os métodos da revisão usam refs síncronas.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const busy = isPhotoHsegBusy(state.phase);
  function start(): number {
    if (!settings.isCurrent() || review.state.phase === 'confirming' || !session.current?.start(device)) return attempt.current;
    setInputIssue(null);
    const id = review.recapture(); // descarta candidatos anteriores e a autorização da porta
    const persistAttempt = settings.confirmation.begin('photo', 'recognition');
    clinical.current = { reviewAttempt: id, persistAttempt };
    setPersistenceReady(persistAttempt !== null);
    attempt.current = id;
    return id;
  }
  function cancel() {
    setInputIssue(null);
    review.cancel();
    void session.current?.cancel();
  }
  const { receive: _receive, isWaitingFor: _isWaitingFor, ...view } = review;
  return {
    state, busy, device, devices: PHOTO_DEVICES,
    setDevice: (next: PhotoDevice) => { if (!busy) setDeviceState(next); },
    attachVideo: (element: HTMLVideoElement | null) => { video.current = element; },
    start, capture: () => session.current?.capture() ?? false, cancel,
    toggleTorch: () => { if (settings.isCurrent()) session.current?.toggleTorch(); },
    inputIssue: review.state.phase === 'cancelled' || review.state.phase === 'idle' ? inputIssue : null,
    review: {
      ...view, cancel, recapture: start,
      canConfirm: review.canConfirm && persistenceReady,
      recaptureDisabled: busy || review.state.phase === 'confirming',
      cancelDisabled: review.state.phase === 'confirming',
    },
  };
}
