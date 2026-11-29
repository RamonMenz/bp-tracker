import { useCallback, useLayoutEffect, useRef, useState } from 'react';

import {
  browserSpeechConstructor, checkLocalWebVoice, startLocalModelInstallation,
  type WebVoiceCapability, type WebVoiceModelState,
} from '@/services/recognition/web-voice-capability.web';

export function useWebVoiceCapability(isCurrent: () => boolean) {
  const [capability, setCapability] = useState<WebVoiceCapability | null>(null);
  const [modelState, setModelState] = useState<WebVoiceModelState | null>(null);
  const probe = useRef<ReturnType<typeof checkLocalWebVoice> | null>(null);
  const installation = useRef<ReturnType<typeof startLocalModelInstallation>>(null);

  const verify = useCallback(() => {
    if (probe.current || installation.current) return;
    setModelState(null);
    setCapability(null);
    const check = checkLocalWebVoice();
    probe.current = check;
    void check.then(next => {
      if (probe.current !== check) return;
      probe.current = null;
      setCapability(next);
    });
  }, []);

  useLayoutEffect(() => {
    verify();
    const cancel = () => installation.current?.cancel();
    const onVisibilityChange = () => { if (document.visibilityState !== 'visible') cancel(); };
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', cancel);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', cancel);
      probe.current = null;
      cancel();
      installation.current = null;
    };
  }, [verify]);

  const canInstall = !!capability?.installTarget
    && modelState !== 'installing' && modelState !== 'install-cancelled' && modelState !== 'install-timeout';

  function install() {
    const Speech = capability?.installTarget;
    if (!canInstall || !Speech || installation.current || probe.current || !isCurrent()) return;
    const task = startLocalModelInstallation(Speech, () => isCurrent() && globalThis.isSecureContext === true
      && browserSpeechConstructor() === Speech && 'processLocally' in Speech.prototype);
    if (!task) {
      verify();
      return;
    }
    installation.current = task;
    setModelState('installing');
    void task.result.then(({ state, capability: next }) => {
      if (installation.current !== task) return;
      installation.current = null;
      if (!isCurrent()) return;
      if (next) setCapability(next);
      setModelState(state);
    });
  }

  return { capability, modelState, canInstall, install,
    cancel: () => installation.current?.cancel(),
    recheck: () => { if (isCurrent()) verify(); },
  };
}
