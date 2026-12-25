import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Platform, Pressable, Switch, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DateTimeField } from '@/components/ui/DateTimeField';
import { Disclaimer } from '@/components/ui/Disclaimer';
import { InlineFeedback } from '@/components/ui/InlineFeedback';
import { Screen } from '@/components/ui/Screen';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Text } from '@/components/ui/Text';
import {
  BellIcon,
  CheckIcon,
  ChevronRightIcon,
  CircleHelpIcon,
  ClockIcon,
  LogOutIcon,
  MoonIcon,
  ShieldCheckIcon,
  SmartphoneIcon,
  SunIcon,
  SunMoonIcon,
  TrashIcon,
  UserRoundIcon,
  type LucideIcon,
} from '@/components/ui/icons';
import { useDeleteAccount } from '@/features/auth/useDeleteAccount';
import { useSession } from '@/features/auth/useSession';
import { useSignOut } from '@/features/auth/useSignOut';
import { usePrivacyConsent } from '@/features/privacy/usePrivacyConsent';
import { hasExactAlarmSettings, openExactAlarmSettings } from '@/features/reminders/localReminders';
import { useReminderSettings } from '@/features/reminders/useReminderSettings';
import { useThemePreference } from '@/features/theme/useThemePreference';
import type { ThemePreference } from '@/features/theme/theme-preference.storage';
import { formatShortDate } from '@/lib/datetime';
import { PRIVACY_POLICY_URL } from '@/lib/legal';
import { FOLLOW_UP_MINUTES } from '@/lib/reminder-plan';
import { colors } from '@/theme/colors';
import { useColorScheme } from '@/theme/useColorScheme';

/**
 * Identificador estável do slot, não a posição na lista (CLAUDE.md §3.4 proíbe key por índice).
 * DEFAULT_SLOTS é fixa e nunca reordena hoje, mas o índice quebraria silenciosamente no dia em
 * que isso deixasse de ser verdade — o nome descreve o horário fixo de cada slot (08:00/14:00/
 * 20:00), então também documenta a si mesmo.
 */
type ReminderSlotId = 'morning' | 'afternoon' | 'evening';

interface ReminderSlot {
  id: ReminderSlotId;
  enabled: boolean;
  time: string;
}

const SAVE_TIMES_SUCCESS_MESSAGE = 'Horários salvos.';
/** Some sozinho depois de um tempo — confirmação é feedback de passagem, não um estado que fica
 *  preso na tela até a próxima ação do usuário. */
const SAVE_TIMES_SUCCESS_TIMEOUT_MS = 4000;

interface ThemeOption {
  value: ThemePreference;
  label: string;
  icon: LucideIcon;
}

/**
 * "Automático" em vez de "Sistema": é o vocabulário que o público do app (que inclui pessoas
 * idosas, CLAUDE.md §4.7) entende sem precisar saber o que é "o sistema".
 */
const THEME_OPTIONS: ThemeOption[] = [
  { value: 'light', label: 'Claro', icon: SunIcon },
  { value: 'dark', label: 'Escuro', icon: MoonIcon },
  { value: 'system', label: 'Automático', icon: SmartphoneIcon },
];

const DEFAULT_SLOTS: ReminderSlot[] = [
  { id: 'morning', enabled: true, time: '08:00' },
  { id: 'afternoon', enabled: true, time: '14:00' },
  { id: 'evening', enabled: true, time: '20:00' },
];

function slotsFromReminderTimes(times: string[]): ReminderSlot[] {
  // reminderTimes vazio é o estado de um usuário que nunca configurou lembretes (ensureUserProfile
  // grava [] no primeiro login) — o default pedido (08:00/14:00/20:00) precisa vir habilitado,
  // não como só um placeholder desligado.
  if (times.length === 0) {
    return DEFAULT_SLOTS;
  }

  const sorted = [...times].sort();

  return DEFAULT_SLOTS.map((defaultSlot, index) => {
    const time = sorted[index];
    // Spread preserva o `id` do default — a posição na lista continua definindo qual slot é qual
    // (a ordenação por horário garante isso), só a key de React deixa de vir do índice.
    return time !== undefined ? { ...defaultSlot, enabled: true, time } : { ...defaultSlot, enabled: false };
  });
}

function timeStringToDate(time: string): Date {
  const [hour, minute] = time.split(':').map(Number);
  const date = new Date();
  date.setHours(hour, minute, 0, 0);
  return date;
}

function dateToTimeString(date: Date): string {
  const hour = String(date.getHours()).padStart(2, '0');
  const minute = String(date.getMinutes()).padStart(2, '0');
  return `${hour}:${minute}`;
}

export default function SettingsScreen() {
  const router = useRouter();
  const { user, sessionEpoch } = useSession();
  const { requestSignOut, dialog: signOutDialog, isSigningOut, error: signOutError } = useSignOut();
  const { consent } = usePrivacyConsent(user);
  const {
    settings, updateReminderTimes, toggleNotifications, hasFollowUp, toggleFollowUp, isSaving, error,
  } = useReminderSettings();
  const { requestDeletion, isDeleting } = useDeleteAccount();
  const { preference: themePreference, setPreference: setThemePreference } = useThemePreference();
  const scheme = useColorScheme();
  const palette = colors[scheme];

  const [slots, setSlots] = useState<ReminderSlot[]>(DEFAULT_SLOTS);
  const [slotsSession, setSlotsSession] = useState<{ epoch: typeof sessionEpoch } | null>(null);
  const [openSlotIndex, setOpenSlotIndex] = useState<number | null>(null);
  const [isPrivacyPolicyFailed, setIsPrivacyPolicyFailed] = useState(false);
  const [alarmSettingsError, setAlarmSettingsError] = useState<string | null>(null);
  const [showSaveTimesSuccess, setShowSaveTimesSuccess] = useState(false);

  useEffect(() => {
    if (!showSaveTimesSuccess) {
      return;
    }

    const timeout = setTimeout(() => setShowSaveTimesSuccess(false), SAVE_TIMES_SUCCESS_TIMEOUT_MS);
    return () => clearTimeout(timeout);
  }, [showSaveTimesSuccess]);

  useEffect(() => {
    if (settings !== null && (slotsSession === null || slotsSession.epoch !== sessionEpoch)) {
      // Inicializa na primeira leitura de cada sessão, preservando edições em andamento.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSlots(slotsFromReminderTimes(settings.reminderTimes));
      setSlotsSession({ epoch: sessionEpoch });
      setOpenSlotIndex(null);
      setShowSaveTimesSuccess(false);
    }
  }, [sessionEpoch, settings, slotsSession]);

  /**
   * Navegação direta, sem passar por `useOnboardingGate` nem chamar `markOnboardingSeen` — a
   * marca de "já viu" já foi gravada na primeira exibição (automática ou não) e não deve ser
   * escrita de novo aqui. `push`, não `replace`: veio de dentro do app por escolha do usuário,
   * "Voltar" precisa devolver para Ajustes normalmente — diferente da entrada automática em
   * `app/onboarding.tsx`, que sai com `dismissTo`.
   */
  function handleOpenOnboarding(): void {
    router.push('/onboarding');
  }

  async function handleOpenPrivacyPolicy(): Promise<void> {
    try {
      await Linking.openURL(PRIVACY_POLICY_URL);
    } catch {
      setIsPrivacyPolicyFailed(true);
    }
  }

  async function handleOpenAlarmSettings(): Promise<void> {
    setAlarmSettingsError(null);
    try {
      await openExactAlarmSettings();
    } catch (error) {
      setAlarmSettingsError(error instanceof Error ? error.message : null);
    }
  }

  function handleToggleSlot(index: number, enabled: boolean): void {
    setSlots((current) => current.map((slot, slotIndex) => (slotIndex === index ? { ...slot, enabled } : slot)));
  }

  function handleChangeSlotTime(index: number, date: Date): void {
    setSlots((current) =>
      current.map((slot, slotIndex) => (slotIndex === index ? { ...slot, time: dateToTimeString(date) } : slot)),
    );
  }

  async function handleSaveTimes(): Promise<void> {
    const reminderTimes = slots
      .filter((slot) => slot.enabled)
      .map((slot) => slot.time)
      .sort();

    setShowSaveTimesSuccess(false);

    const success = await updateReminderTimes(reminderTimes);

    if (success) {
      setShowSaveTimesSuccess(true);
    }
  }

  const areRemindersUnavailable = Platform.OS === 'web';
  const isReminderFormDisabled = settings === null || isSaving;
  const switchTrackColor = { false: palette.controlBorder, true: palette.primary };

  return (
    <Screen>
      <Text variant="title">Ajustes</Text>

      <Card className="gap-4">
        <SectionHeader title="Lembretes" icon={BellIcon} />

        {areRemindersUnavailable ? (
          <Text variant="body">
            Nesta versão, os lembretes por notificação estão disponíveis apenas no app Android. Na Web, o recurso está indisponível.
          </Text>
        ) : (
          <>
            <View className="flex-row items-center justify-between gap-3">
              <View className="flex-1">
                <Text variant="body">Notificações</Text>
                <Text variant="caption">
                  {settings?.reminderTimes.length === 0
                    ? 'Salve os horários em que deseja receber um aviso.'
                    : 'Avisos diários neste aparelho nos horários salvos. Se você medir até 2 horas antes, o aviso seguinte não toca.'}
                </Text>
              </View>
              {/* O Switch nativo mede ~34×20dp (Android) / ~51×31dp (iOS) — abaixo do alvo de toque
                  mínimo de 48×48dp do CLAUDE.md §4.7. Este Pressable é quem recebe o toque e a
                  semântica de acessibilidade; o Switch por dentro só desenha o estado visual (ver
                  pointerEvents/importantForAccessibility abaixo). */}
              <Pressable
                accessibilityRole="switch"
                accessibilityLabel="Ativar notificações de lembrete"
                accessibilityState={{ disabled: isReminderFormDisabled, checked: settings?.notificationsEnabled ?? false }}
                disabled={isReminderFormDisabled}
                onPress={() => void toggleNotifications(!(settings?.notificationsEnabled ?? false))}
                className="h-12 w-12 items-center justify-center"
              >
                <Switch
                  value={settings?.notificationsEnabled ?? false}
                  disabled={isReminderFormDisabled}
                  trackColor={switchTrackColor}
                  thumbColor={settings?.notificationsEnabled ? palette.switchThumbOn : palette.switchThumbOff}
                  ios_backgroundColor={palette.controlBorder}
                  pointerEvents="none"
                  importantForAccessibility="no-hide-descendants"
                />
              </Pressable>
            </View>

            <View className="gap-2">
              {slots.map((slot, index) => (
                <View
                  key={slot.id}
                  className="flex-row items-center justify-between gap-3 rounded-2xl bg-light-bg px-3 py-2 dark:bg-dark-bg"
                >
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Horário ${index + 1}: ${slot.time}. Toque para editar.`}
                    disabled={isReminderFormDisabled}
                    onPress={() => setOpenSlotIndex(index)}
                    className="min-h-[48px] flex-1 flex-row items-center gap-2.5"
                  >
                    <ClockIcon size={18} color={slot.enabled ? palette.primary : palette.muted} strokeWidth={2.25} />
                    <Text
                      variant="sectionHeader"
                      color={slot.enabled ? undefined : palette.muted}
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      {slot.time}
                    </Text>
                    <ChevronRightIcon size={16} color={palette.muted} strokeWidth={2} />
                  </Pressable>

                  <Pressable
                    accessibilityRole="switch"
                    accessibilityLabel={`Ativar horário ${index + 1}`}
                    accessibilityState={{ disabled: isReminderFormDisabled, checked: slot.enabled }}
                    disabled={isReminderFormDisabled}
                    onPress={() => handleToggleSlot(index, !slot.enabled)}
                    className="h-12 w-12 items-center justify-center"
                  >
                    <Switch
                      value={slot.enabled}
                      trackColor={switchTrackColor}
                      thumbColor={slot.enabled ? palette.switchThumbOn : palette.switchThumbOff}
                      ios_backgroundColor={palette.controlBorder}
                      pointerEvents="none"
                      importantForAccessibility="no-hide-descendants"
                    />
                  </Pressable>
                </View>
              ))}
            </View>

            {openSlotIndex !== null ? (
              <DateTimeField
                value={timeStringToDate(slots[openSlotIndex].time)}
                mode="time"
                minuteInterval={15}
                accessibilityLabel={`Horário ${openSlotIndex + 1}`}
                onChange={(date) => handleChangeSlotTime(openSlotIndex, date)}
                onClose={() => setOpenSlotIndex(null)}
              />
            ) : null}

            <Button
              label="Salvar horários"
              onPress={handleSaveTimes}
              disabled={isReminderFormDisabled}
              loading={isSaving}
            />

            {error ? (
              <InlineFeedback tone="danger" message={error} />
            ) : showSaveTimesSuccess ? (
              <InlineFeedback tone="success" message={SAVE_TIMES_SUCCESS_MESSAGE} />
            ) : null}

            {settings?.notificationsEnabled ? (
              <View className="flex-row items-center justify-between gap-3">
                <View className="flex-1">
                  <Text variant="body">Avisar de novo</Text>
                  <Text variant="caption">
                    Se você não registrar em {FOLLOW_UP_MINUTES} minutos, toca mais um aviso.
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="switch"
                  accessibilityLabel="Ativar o segundo aviso"
                  accessibilityHint={`Toca mais um aviso se você não registrar em ${FOLLOW_UP_MINUTES} minutos`}
                  accessibilityState={{ checked: hasFollowUp }}
                  onPress={() => void toggleFollowUp(!hasFollowUp)}
                  className="h-12 w-12 items-center justify-center"
                >
                  <Switch
                    value={hasFollowUp}
                    trackColor={switchTrackColor}
                    thumbColor={hasFollowUp ? palette.switchThumbOn : palette.switchThumbOff}
                    ios_backgroundColor={palette.controlBorder}
                    pointerEvents="none"
                    importantForAccessibility="no-hide-descendants"
                  />
                </Pressable>
              </View>
            ) : null}

            {hasExactAlarmSettings && settings?.notificationsEnabled ? (
              <View className="gap-2">
                <Text variant="caption">
                  Para economizar bateria, o Android pode atrasar os avisos. Para recebê-los na hora certa, permita
                  “Alarmes e lembretes” para o BP Tracker.
                </Text>
                <Button
                  label="Permitir avisos na hora certa"
                  variant="secondary"
                  icon={ClockIcon}
                  onPress={() => void handleOpenAlarmSettings()}
                />
                {alarmSettingsError ? <InlineFeedback tone="danger" message={alarmSettingsError} /> : null}
              </View>
            ) : null}
          </>
        )}
      </Card>

      <Card className="gap-4">
        <SectionHeader title="Aparência" icon={SunMoonIcon} />

        <Text variant="caption">Escolha o tema do app neste aparelho.</Text>

        {/* radiogroup + radio é a semântica correta para "escolha uma entre três": o leitor de
            tela anuncia "opção 2 de 3, marcada", em vez de tratar cada botão como isolado. */}
        <View className="flex-row flex-wrap gap-2" accessibilityRole="radiogroup">
          {THEME_OPTIONS.map((option) => {
            const isActive = themePreference === option.value;
            const OptionIcon = option.icon;

            return (
              <Pressable
                key={option.value}
                accessibilityRole="radio"
                accessibilityLabel={option.label}
                accessibilityState={{ checked: isActive, selected: isActive }}
                onPress={() => setThemePreference(option.value)}
                className="min-h-[48px] min-w-[48px] shrink grow items-center justify-center gap-1.5 rounded-2xl border px-2 py-3"
                style={{
                  backgroundColor: isActive ? palette.primaryTint : palette.bg,
                  borderColor: isActive ? palette.primary : palette.controlBorder,
                }}
              >
                <OptionIcon
                  size={20}
                  color={isActive ? palette.primary : palette.muted}
                  strokeWidth={2.25}
                />
                <Text
                  variant="caption"
                  color={isActive ? palette.primary : palette.muted}
                  style={{ fontWeight: isActive ? '700' : '500' }}
                >
                  {option.label}
                </Text>
                {/* O estado marcado NÃO pode se distinguir só por cor (CLAUDE.md §4.7): o ícone de
                    check é a forma que carrega a mesma informação para quem não diferencia os tons.
                    A altura fica reservada nas três opções para o texto não pular ao trocar. */}
                <View className="h-4 justify-center">
                  {isActive ? <CheckIcon size={14} color={palette.primary} strokeWidth={2.5} /> : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      </Card>

      <Card className="gap-4">
        <SectionHeader title="Ajuda" icon={CircleHelpIcon} />

        {/* Atalho para reabrir o onboarding a qualquer momento — mesmo padrão visual da linha
            "Política de privacidade" no Card "Privacidade" logo abaixo: texto em destaque na cor
            primária, com chevron também primário. */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Como usar o app"
          onPress={handleOpenOnboarding}
          className="min-h-[48px] flex-row items-center justify-between gap-2"
        >
          <Text variant="body" color={palette.primary} style={{ fontWeight: '600' }}>
            Como usar o app
          </Text>
          <ChevronRightIcon size={18} color={palette.primary} strokeWidth={2.25} />
        </Pressable>
      </Card>

      <Card className="gap-4">
        <SectionHeader title="Conta" icon={UserRoundIcon} />

        {user ? (
          <Text variant="body" accessible selectable>
            Conta conectada
            {user.displayName ? `\n${user.displayName}` : null}
            {user.email ? `\n${user.email}` : null}
          </Text>
        ) : null}

        <Button label="Sair" variant="secondary" icon={LogOutIcon} onPress={() => void requestSignOut()} loading={isSigningOut} />

        {signOutError ? (
          <Text variant="caption" accessibilityRole="alert" color={palette.danger}>
            {signOutError}
          </Text>
        ) : null}

        <View className="gap-2">
          <Text variant="caption">
            Excluir a conta apaga definitivamente seu perfil, suas medições e seus aparelhos registrados.
          </Text>
          <Button
            label="Excluir minha conta"
            variant="destructiveOutline"
            icon={TrashIcon}
            onPress={requestDeletion}
            loading={isDeleting}
          />
        </View>
      </Card>

      <Card className="gap-4">
        <SectionHeader title="Privacidade" icon={ShieldCheckIcon} />

        <Disclaimer />

        {consent !== null ? (
          <Text variant="body">Você autorizou o tratamento dos seus dados de pressão arterial em {formatShortDate(consent.acceptedAt)}.</Text>
        ) : null}

        {/* Revogar o consentimento = excluir a conta: um caminho só, o que já existe no card Conta.
            Não há "revogar e manter os dados" — o app não funciona sem a autorização. */}
        <Text variant="caption">
          Para revogar essa autorização, exclua sua conta em “Excluir minha conta”, no card Conta acima. Isso apaga
          definitivamente todas as suas medições.
        </Text>

        <Pressable
          accessibilityRole="link"
          accessibilityLabel="Abrir política de privacidade"
          onPress={() => void handleOpenPrivacyPolicy()}
          className="min-h-[48px] flex-row items-center justify-between gap-2"
        >
          <Text variant="body" color={palette.primary} style={{ fontWeight: '600' }}>
            Política de privacidade
          </Text>
          <ChevronRightIcon size={18} color={palette.primary} strokeWidth={2.25} />
        </Pressable>
      </Card>

      {signOutDialog ? <ConfirmDialog {...signOutDialog} /> : null}

      <ConfirmDialog
        visible={isPrivacyPolicyFailed}
        title="Não foi possível abrir"
        message="Tente novamente mais tarde."
        confirmLabel="OK"
        onConfirm={() => setIsPrivacyPolicyFailed(false)}
      />
    </Screen>
  );
}
