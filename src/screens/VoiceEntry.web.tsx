import { useIsFocused } from 'expo-router';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { focusOnWebIfLost } from '@/components/ui/focusOnWeb';
import { isWebVoiceEnabled, useAssistedWriteContext } from '@/features/assisted-entry/useAssistedWriteContext';
import { useWebVoiceCapability } from '@/features/assisted-entry/useWebVoiceCapability.web';
import { useIsSlow } from '@/features/auth/useIsSlow';
import type { AssistedWriteContext } from '@/features/readings/confirmed-assisted-reading';
import { WEB_VOICE_MODEL_MESSAGES, type WebVoiceCapability } from '@/services/recognition/web-voice-capability.web';

import { loadVoiceRegistration } from './loadVoiceRegistration.web';
import type { VoiceEntryProps } from './VoiceEntry';

type Registration = typeof import('./VoiceRegistration.web').VoiceRegistration;

const CAPABILITY_MESSAGES: Record<Exclude<WebVoiceCapability['code'], 'available'> | 'checking', string> = {
  checking: 'Verificando a voz local neste navegador…',
  'insecure-context': 'A voz local exige uma página segura (HTTPS ou localhost).',
  'api-unavailable': 'Este navegador não oferece a API de reconhecimento de voz local.',
  'process-locally-unavailable': 'A API deste navegador não oferece a opção processLocally para reconhecer voz no dispositivo.',
  downloadable: 'O pacote pt-BR para voz local ainda não está instalado.',
  downloading: 'O navegador está baixando o pacote pt-BR para voz local.',
  'available-missing': 'A API de voz deste navegador não oferece a função para verificar o reconhecimento local em português (Brasil).',
  unavailable: 'O navegador informou que o reconhecimento local em português (Brasil) está indisponível.',
  'check-failed': 'Ocorreu um erro ao verificar o reconhecimento local em português (Brasil) neste navegador.',
  'unexpected-value': 'O navegador retornou uma resposta inesperada ao verificar a voz local em português (Brasil).',
};

function AvailableVoiceEntry({ onSaved, getCurrentContext }: VoiceEntryProps & {
  getCurrentContext: () => AssistedWriteContext;
}) {
  const [RegistrationView, setRegistrationView] = useState<Registration | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const isSlow = useIsSlow(isLoading);
  const [hasLoadError, setHasLoadError] = useState(false);
  const active = useRef(false);
  const pending = useRef<Promise<unknown> | null>(null);
  const entry = useRef<View>(null);
  const hasOpened = useRef(false);

  function isCurrent(): boolean {
    const context = getCurrentContext();
    return active.current && context.uid !== null && context.hasConsent && context.persistenceEnabled;
  }

  const { capability, modelState, canInstall, install, cancel, recheck } = useWebVoiceCapability(isCurrent);
  const code = capability?.code ?? 'checking';
  const canRecheck = code === 'downloading' || modelState === 'install-failed'
    || modelState === 'install-timeout' || modelState === 'install-cancelled';

  useLayoutEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      pending.current = null;
    };
  }, []);

  // Cancelado, ou se não abriu: volta para o botão de onde a pessoa saiu.
  useEffect(() => {
    if (hasOpened.current && RegistrationView === null && !isLoading) focusOnWebIfLost(entry);
  }, [RegistrationView, isLoading]);

  function open() {
    if (code !== 'available' || pending.current || !isCurrent()) return;
    setHasLoadError(false);
    setIsLoading(true);
    hasOpened.current = true;
    const load = loadVoiceRegistration();
    pending.current = load;
    void load.then(
      ({ VoiceRegistration }) => {
        if (pending.current === load && isCurrent()) setRegistrationView(() => VoiceRegistration);
      },
      () => {
        if (pending.current === load && isCurrent()) setHasLoadError(true);
      },
    ).finally(() => {
      if (pending.current !== load) return;
      pending.current = null;
      if (active.current) setIsLoading(false);
    });
  }

  if (RegistrationView) {
    return <>
      <Text>Voz (homologação)</Text>
      <RegistrationView getCurrentContext={getCurrentContext}
        onClose={() => setRegistrationView(null)}
        onSaved={reading => {
          if (!isCurrent()) return;
          setRegistrationView(null);
          onSaved(reading);
        }} />
    </>;
  }
  return <>
    <Text>Voz (homologação)</Text>
    {modelState ? <Text accessibilityLiveRegion="polite" role="status">{modelState === 'installed'
      ? 'O pacote pt-BR para voz local está pronto.' : WEB_VOICE_MODEL_MESSAGES[modelState]}</Text> : null}
    {code === 'available' ? <Button ref={entry} label="Registrar por voz" variant="secondary" loading={isLoading} onPress={open} /> : <>
      {modelState !== 'installing' ? <Text accessibilityLiveRegion="polite" role="status">{CAPABILITY_MESSAGES[code]}</Text> : null}
      {code === 'downloadable' && modelState !== 'installing'
        ? <Text>O navegador baixa o pacote uma vez; depois, a fala é reconhecida neste aparelho.</Text> : null}
      {code !== 'checking' && code !== 'downloadable' && code !== 'downloading' ? <>
        <Text>Código do diagnóstico: {code}</Text>
        <Text>O registro manual acima continua disponível.</Text>
      </> : null}
      {canInstall || modelState === 'installing' ? <Button label="Instalar pacote pt-BR local" variant="secondary"
        loading={modelState === 'installing'} onPress={install} /> : null}
      {modelState === 'installing' ? <Button label="Cancelar instalação" variant="ghost" onPress={cancel} /> : null}
      {canRecheck ? <Button label="Verificar pacote novamente" variant="ghost" onPress={recheck} /> : null}
    </>}
    {isSlow ? <Text accessibilityLiveRegion="polite" role="status">O registro por voz ainda está carregando. Sua conexão parece lenta. Se preferir, use o registro manual.</Text> : null}
    {hasLoadError ? <Text accessibilityRole="alert">Não foi possível abrir o registro por voz. Tente novamente ou use o registro manual.</Text> : null}
  </>;
}

function FocusedVoiceEntry(props: VoiceEntryProps) {
  const isFocused = useIsFocused();
  const { sessionEpoch, canUseVoice, getCurrentContext } = useAssistedWriteContext();
  if (!isFocused || !canUseVoice || !sessionEpoch) return null;
  return <AvailableVoiceEntry key={sessionEpoch.id} getCurrentContext={getCurrentContext} {...props} />;
}

export function VoiceEntry(props: VoiceEntryProps) {
  return isWebVoiceEnabled() ? <FocusedVoiceEntry {...props} /> : null;
}
