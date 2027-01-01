import { useIsFocused } from 'expo-router';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { focusOnWebIfLost } from '@/components/ui/focusOnWeb';
import { isWebPhotoEnabled, useAssistedWriteContext } from '@/features/assisted-entry/useAssistedWriteContext';
import { useIsSlow } from '@/features/auth/useIsSlow';
import type { AssistedWriteContext } from '@/features/readings/confirmed-assisted-reading';

import { loadPhotoRegistration } from './loadPhotoRegistration.web';
import type { PhotoEntryProps } from './PhotoEntry';

type Registration = typeof import('./PhotoRegistration.web').PhotoRegistration;

// Texto fixo da entrada. A tela de registro repete o mesmo aviso, mas a entrada não importa
// aquele módulo: ele só é carregado sob demanda, ao tocar.
const EXPERIMENTAL_LABEL = 'Fotografia (homologação, experimental)';
const OFFLINE_LOAD_MESSAGE = 'Sem conexão para carregar o registro por fotografia. Use o registro manual.';

function AvailablePhotoEntry({ onSaved, getCurrentContext }: PhotoEntryProps & {
  getCurrentContext: () => AssistedWriteContext;
}) {
  const [RegistrationView, setRegistrationView] = useState<Registration | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const isSlow = useIsSlow(isLoading);
  const [loadError, setLoadError] = useState<'offline' | 'unavailable' | null>(null);
  const active = useRef(false);
  const pending = useRef<Promise<unknown> | null>(null);
  const entry = useRef<View>(null);
  const hasOpened = useRef(false);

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

  function isCurrent(): boolean {
    const context = getCurrentContext();
    return active.current && context.uid !== null && context.hasConsent && context.persistenceEnabled;
  }

  function open() {
    if (pending.current || !isCurrent()) return;
    const isOfflineAtStart = navigator.onLine === false;
    setLoadError(null);
    setIsLoading(true);
    hasOpened.current = true;
    const load = loadPhotoRegistration();
    pending.current = load;
    void load.then(
      ({ PhotoRegistration }) => {
        if (pending.current === load && isCurrent()) setRegistrationView(() => PhotoRegistration);
      },
      () => {
        if (pending.current === load && isCurrent()) {
          setLoadError(isOfflineAtStart || navigator.onLine === false ? 'offline' : 'unavailable');
        }
      },
    ).finally(() => {
      if (pending.current !== load) return;
      pending.current = null;
      if (active.current) setIsLoading(false);
    });
  }

  if (RegistrationView) {
    return <RegistrationView getCurrentContext={getCurrentContext}
      onClose={() => setRegistrationView(null)}
      onSaved={reading => {
        if (!isCurrent()) return;
        setRegistrationView(null);
        onSaved(reading);
      }} />;
  }
  return <View className="gap-2">
    <Text>{EXPERIMENTAL_LABEL}</Text>
    <Button ref={entry} label="Registrar por fotografia" variant="secondary" loading={isLoading} onPress={open} />
    {isSlow ? <Text accessibilityLiveRegion="polite" role="status">O registro por fotografia ainda está carregando. Sua conexão parece lenta. Se preferir, use o registro manual.</Text> : null}
    {loadError === 'offline' ? <Text accessibilityLiveRegion="polite" role="status">{OFFLINE_LOAD_MESSAGE}</Text> : null}
    {loadError === 'unavailable' ? <Text accessibilityRole="alert">Não foi possível abrir o registro por fotografia. Tente novamente ou use o registro manual.</Text> : null}
  </View>;
}

function FocusedPhotoEntry(props: PhotoEntryProps) {
  const isFocused = useIsFocused();
  const { sessionEpoch, canUseVoice: canUsePhoto, getCurrentContext } = useAssistedWriteContext(isWebPhotoEnabled);
  if (!isFocused || !canUsePhoto || !sessionEpoch) return null;
  // Nova identidade de login (mesmo UID inclusive) remonta tudo: câmera, revisão e porta.
  return <AvailablePhotoEntry key={sessionEpoch.id} getCurrentContext={getCurrentContext} {...props} />;
}

/** Entrada EXPERIMENTAL de homologação; só existe no bundle com a flag Web ligada. */
export function PhotoEntry(props: PhotoEntryProps) {
  return isWebPhotoEnabled() ? <FocusedPhotoEntry {...props} /> : null;
}
