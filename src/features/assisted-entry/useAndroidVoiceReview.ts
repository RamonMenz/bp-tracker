import { useLayoutEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { createAndroidVoiceSession, type AndroidVoiceDiagnostic, type VoiceState } from '@/services/recognition/android-voice-session';
import { loadAndroidVoiceBinding } from '@/services/recognition/voice-android';
import { VoiceCaptureError, type AndroidVoicePorts } from '@/services/recognition/voice-capture-contract';

import { useVoiceReview, type VoiceReviewOptions } from './useVoiceReview';

type AndroidVoiceReviewOptions = (Extract<VoiceReviewOptions, { mode: 'preview' }> & {
  onDiagnostic?: (diagnostic: AndroidVoiceDiagnostic | null) => void;
})
  | (Extract<VoiceReviewOptions, { mode: 'recognition' }> & {
    isCurrent: () => boolean;
    isDatePickerOpen: () => boolean;
    onPermissionPending?: (pending: boolean) => void;
  });

function access() {
  let binding: AndroidVoicePorts | null = null;
  return { get: () => binding ??= loadAndroidVoiceBinding(), optional: () => binding };
}
export function useAndroidVoiceReview(options: AndroidVoiceReviewOptions = { mode: 'preview' }) {
  const [settings] = useState(() => options);
  const { receivePreview, receiveRecognized, isReviewing, ...review } = useVoiceReview(settings);
  const onDiagnostic = settings.mode === 'preview' ? settings.onDiagnostic : undefined;
  const [state, setState] = useState<VoiceState>({ phase: 'idle', attemptId: 0, issue: null });
  const [handles] = useState(access);
  const attempt = useRef(0);
  const session = useRef<ReturnType<typeof createAndroidVoiceSession> | null>(null);
  const isCurrent = () => settings.mode === 'preview' || settings.isCurrent();

  useLayoutEffect(() => {
    const cancelled = { code: 'cancelled' };
    let permissionPending = false;
    let permissionInterrupted = false;
    let permissionDenied = false;
    const ports: AndroidVoicePorts = {
      availability: () => handles.get().availability(),
      requestPermission: async () => {
        if (!isCurrent()) return false;
        permissionPending = true;
        permissionInterrupted = false;
        if (settings.mode === 'recognition') settings.onPermissionPending?.(true);
        try {
          const allowed = await handles.get().requestPermission();
          permissionDenied = !allowed;
          if (allowed && permissionInterrupted) throw new VoiceCaptureError('cancelled');
          return allowed;
        } finally {
          permissionPending = false;
          if (settings.mode === 'recognition') settings.onPermissionPending?.(false);
        }
      },
      prepare: id => isCurrent() ? handles.get().prepare(id) : Promise.resolve(cancelled),
      start: id => isCurrent() ? handles.get().start(id) : Promise.resolve(cancelled),
      finish: id => handles.get().finish(id),
      close: id => handles.optional()?.close(id) ?? Promise.resolve(true),
      listen: listener => handles.get().listen(listener),
    };
    function updateState(next: VoiceState) {
      if (next.phase === 'checking') permissionDenied = false;
      setState(next);
      if (next.phase === 'failed' || next.phase === 'blocked' || next.phase === 'cancelled') review.cancel();
    }
    const capture = createAndroidVoiceSession(ports, updateState, (_id, { candidates, diagnostic }) => {
      if (!isCurrent()) {
        review.cancel();
        return;
      }
      if (candidates) {
        const receive = settings.mode === 'preview' ? receivePreview : receiveRecognized;
        receive(attempt.current, candidates);
      }
      onDiagnostic?.(diagnostic);
    });
    session.current = capture;
    function stop() {
      // O desfoque tardio do diálogo não deve encobrir a recusa enquanto a sessão termina.
      // Após o gesto de confirmação, cancelar a revisão encaminha a escrita pendente à sincronização.
      const interruptVoice = (!capture.isReleased() && !permissionDenied) || isReviewing();
      review.cancel();
      onDiagnostic?.(null);
      if (interruptVoice) void capture.cancel();
    }
    const listener = AppState.addEventListener('change', next => {
      if (next === 'active') return;
      if (settings.mode === 'recognition' && permissionPending) {
        // O diálogo não é abortável. Aguarde seu retorno e encerre antes de preparar o motor.
        permissionInterrupted = true;
        review.cancel();
      } else stop();
    });
    const blurListener = settings.mode === 'recognition' ? AppState.addEventListener('blur', () => {
      // Os próprios diálogos nativos podem desfocar a janela sem tirar o app do primeiro plano.
      if (!permissionPending && !settings.isDatePickerOpen()) stop();
    }) : null;
    return () => {
      session.current = null;
      listener.remove();
      blurListener?.remove();
      if (settings.mode === 'recognition') settings.confirmation.cancel();
      capture.dispose();
    };
    // Modo/porta fixos; a revisão e o contexto atual são consultados por refs síncronas.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handles, settings]);
  function start(): number {
    if (isCurrent() && session.current?.start()) {
      onDiagnostic?.(null);
      attempt.current = review.newAttempt();
    }
    return attempt.current;
  }
  function cancel() { review.cancel(); onDiagnostic?.(null); void session.current?.cancel(); }
  async function leaveForManual(): Promise<boolean> {
    const capture = session.current;
    cancel();
    await capture?.settled();
    return capture?.isReleased() ?? true;
  }
  const busy = ['checking','permission','preparing','opening','listening','recognizing','closing','blocked'].includes(state.phase);
  return { state, busy, start, finish: () => session.current?.finish() ?? false, leaveForManual,
    review: { ...review, cancel, recapture: start, recaptureDisabled: busy || review.state.phase === 'confirming',
      previewNotice: settings.mode === 'preview'
        ? 'Voz local em avaliação com dados sintéticos ditados. Privacidade do serviço exige verificação no aparelho. Confirmar mantém apenas em memória.'
        : undefined } };
}
