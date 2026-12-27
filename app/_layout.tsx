import '../global.css';

import { Stack } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, StatusBar, View } from 'react-native';

import { GestureRoot } from '@/components/ui/GestureRoot';
import { AccountDeletionProvider } from '@/features/auth/AccountDeletionProvider';
import { useAuthRedirect } from '@/features/auth/useAuthRedirect';
import { SessionProvider, useSession } from '@/features/auth/useSession';
import { useOnboardingGate } from '@/features/onboarding/useOnboardingGate';
import { ConsentGateContext, useConsentGate } from '@/features/privacy/useConsentGate';
import { useResumeInterruptedWrites } from '@/features/readings/useResumeInterruptedWrites';
import { useForegroundPush } from '@/features/reminders/useForegroundPush';
import { useNotificationRedirect } from '@/features/reminders/useNotificationRedirect';
import { ReminderSettingsProvider } from '@/features/reminders/useReminderSettings';
import { ThemePreferenceProvider } from '@/features/theme/useThemePreference';
import { registerAppShell } from '@/services/registerAppShell';
import { useColorScheme } from '@/theme/useColorScheme';

function RootNavigator() {
  const { user, isLoading, sessionEpoch } = useSession();

  useAuthRedirect(user, isLoading);
  // Consentimento ANTES do onboarding (LGPD art. 11, I): o onboarding apresenta o registro de
  // medições, que é justamente o tratamento que depende do aceite. Enquanto não há aceite da
  // versão vigente confirmado no servidor, o gate de onboarding recebe "ainda carregando" e não
  // decide nada; ele só é liberado no render em que o aceite aparece — o mesmo em que o gate de
  // consentimento, chamado antes, tira o usuário de /consent. A ordem das chamadas importa.
  const consent = useConsentGate(user, isLoading, sessionEpoch);
  useOnboardingGate(user, isLoading || !consent.hasConsent);
  useNotificationRedirect(consent.hasConsent && !isLoading, user?.uid);
  useForegroundPush();
  useResumeInterruptedWrites();

  if (isLoading) {
    return (
      <View
        className="flex-1 items-center justify-center bg-light-bg dark:bg-dark-bg"
        accessibilityLabel="Carregando"
      >
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <ConsentGateContext.Provider value={consent}>
      <Stack screenOptions={{ headerShown: false }} />
    </ConsentGateContext.Provider>
  );
}

export default function RootLayout() {
  const scheme = useColorScheme();
  useEffect(registerAppShell, []);
  useEffect(() => {
    let last = Date.now();
    const start = last;
    const timer = setInterval(() => {
      const now = Date.now();
      if (now - last > 200) console.warn(`TEMPO trava=${now - last - 50} aos=${now - start}`);
      last = now;
      if (now - start > 60_000) clearInterval(timer);
    }, 50);
    return () => clearInterval(timer);
  }, []);

  return (
    <GestureRoot style={{ flex: 1 }}>
      {/* O app desenha atrás da barra do sistema: sem isto, o relógio e a bateria saem brancos no tema claro. */}
      <StatusBar barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'} />
      {/* Por fora do SessionProvider: a preferência de tema é do APARELHO, não da conta, e precisa
          valer também nas telas de login e no indicador de carregamento abaixo — todos anteriores
          a existir um usuário. */}
      <ThemePreferenceProvider>
        <SessionProvider>
          <AccountDeletionProvider>
            <ReminderSettingsProvider>
              <RootNavigator />
            </ReminderSettingsProvider>
          </AccountDeletionProvider>
        </SessionProvider>
      </ThemePreferenceProvider>
    </GestureRoot>
  );
}
