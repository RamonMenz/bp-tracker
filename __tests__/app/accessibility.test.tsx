import { fireEvent, render, screen } from '@testing-library/react-native';
import { Pressable, Switch, Text, View } from 'react-native';

import { TrashIcon } from '@/components/ui/icons';
import type { ReadingListItem } from '@/features/readings/useReadings';
import { useReportPdf, type UseReportPdfResult } from '@/features/report/useReportPdf';

import { auditAccessibility } from '../../test-mocks/audit-accessibility';
import { FlashListStub as mockFlashListStub } from '../../test-mocks/flash-list-stub';
import HistoryScreen from '../../app/(app)/history';
import RecordScreen from '../../app/(app)/index';
import SettingsScreen from '../../app/(app)/settings';

const measuredAt = new Date(2026, 7, 13, 8, 30);
const mockReading: ReadingListItem = {
  id: 'a11y-reading',
  systolic: 120,
  diastolic: 80,
  pulse: 72,
  measuredAt,
  createdAt: measuredAt,
  hasPendingWrites: false,
  note: null,
  source: 'manual',
  sessionReadings: [
    { systolic: 118, diastolic: 78, pulse: 71 },
    { systolic: 122, diastolic: 82, pulse: 73 },
  ],
};

jest.mock('@/features/readings/readings.repo', () => ({ checkUnsentOnSignOut: jest.fn().mockResolvedValue('none') }));
jest.mock('expo-router', () => ({
  useIsFocused: () => true,
  useLocalSearchParams: () => ({}),
  useRouter: () => ({ push: jest.fn() }),
}));
jest.mock('@shopify/flash-list', () => ({ FlashList: mockFlashListStub }));
jest.mock('react-native-gifted-charts', () => ({ LineChart: () => null }));
jest.mock('@/screens/VoiceEntry', () => jest.requireActual('@/screens/VoiceEntry.tsx'));
jest.mock('@/features/auth/useSession', () => ({
  useSession: () => ({ user: { displayName: 'Pessoa de Exemplo' }, sessionEpoch: null, signOut: jest.fn() }),
}));
jest.mock('@/features/auth/useDeleteAccount', () => ({
  useDeleteAccount: () => ({ requestDeletion: jest.fn(), isDeleting: false }),
}));
jest.mock('@/features/privacy/usePrivacyConsent', () => ({ usePrivacyConsent: () => ({ consent: null }) }));
jest.mock('@/features/theme/useThemePreference', () => ({
  useThemePreference: () => ({ preference: 'system', setPreference: jest.fn() }),
}));
jest.mock('@/features/reminders/useReminderSettings', () => ({
  useReminderSettings: () => ({ reportMeasurements: jest.fn(), settings: { notificationsEnabled: true, reminderTimes: ['08:00', '14:00', '20:00'] } }),
}));
jest.mock('@/features/readings/useLastReading', () => ({
  useLastReading: () => ({ lastReading: mockReading, isLoading: false }),
}));
jest.mock('@/features/readings/useReadings', () => ({
  useReadings: () => ({ readings: [mockReading], isLoading: false, error: null, isServerConfirmed: true }),
  useRecentReadings: () => ({ readings: [mockReading], isLoading: false, error: null, isServerConfirmed: true }),
}));
jest.mock('@/features/readings/useReadingsTrend', () => ({
  useReadingsTrend: () => ({ trend7d: [], trend30d: [], isLoading: false }),
}));
jest.mock('@/features/readings/useReadingForm', () => ({
  useReadingForm: () => ({
    systolic: '120', diastolic: '80', pulse: '', note: '', measuredAt: mockReading.measuredAt,
    fieldErrors: {}, canSubmit: true,
  }),
}));
jest.mock('@/features/readings/useUpdateReading', () => ({ useUpdateReading: () => ({ updateReading: jest.fn() }) }));
jest.mock('@/features/readings/useDeleteReading', () => ({ useDeleteReading: () => ({ deletingIds: new Set() }) }));
jest.mock('@/features/export/useExportCsv', () => ({ useExportCsv: () => ({ isExporting: false }) }));
jest.mock('@/features/report/useReportPdf', () => ({ useReportPdf: jest.fn() }));

const reportPdf: UseReportPdfResult = {
  isAvailable: true,
  deliveryMode: 'share',
  stage: 'idle',
  review: null,
  error: null,
  prepareReport: jest.fn(),
  retry: jest.fn(),
  saveReport: jest.fn(),
  changePeriod: jest.fn(),
  cancel: jest.fn(),
};

beforeEach(() => jest.mocked(useReportPdf).mockReturnValue(reportPdf));

it('detecta cada regressão e permite barras em datas e em texto com rótulo falado correto', async () => {
  const view = await render(
    <View>
      <Pressable testID="sem papel" onPress={jest.fn()}><Text>Abrir</Text></Pressable>
      <Pressable testID="sem rótulo" accessibilityRole="button" onPress={jest.fn()}><TrashIcon /></Pressable>
      <Switch testID="fica com o toque" accessibilityRole="switch" pointerEvents="none" />
      <Text allowFontScaling={false} maxFontSizeMultiplier={1.5}>Texto ampliável</Text>
      <Text>Média 120/80</Text>
      <Text accessibilityLabel="Resultado: 98/65">98 por 65</Text>
      <View accessible accessibilityLabel="Última medição: 120 por 80"><Text>120/80</Text></View>
      <Text maxFontSizeMultiplier={0}>13/08, 08:30 a 14/08/2026</Text>
    </View>,
  );

  expect(auditAccessibility(view)).toEqual([
    'sem papel: falta accessibilityRole no alvo de toque',
    'sem rótulo: falta accessibilityLabel na ação sem texto',
    'fica com o toque: falta accessibilityLabel na ação sem texto',
    'Texto ampliável: allowFontScaling desativado',
    'Texto ampliável: maxFontSizeMultiplier limita a escala',
    'Pressão anunciada com barra: Média 120/80',
    'Pressão anunciada com barra: Resultado: 98/65',
  ]);
});

it('audita Registrar com aviso, campos opcionais e última medição', async () => {
  const view = await render(<RecordScreen />);
  expect(await screen.findByLabelText('Entendi, fechar este aviso')).toBeOnTheScreen();
  await fireEvent.press(screen.getByLabelText('Pulso e observação'));
  expect(screen.getByLabelText('Observação')).toBeOnTheScreen();
  expect(screen.getByLabelText(/Última medição: 120 por 80/)).toBeOnTheScreen();
  expect(screen.getByLabelText(/^Hoje: 0 de 3 medições/)).toBeOnTheScreen();
  expect(auditAccessibility(view)).toEqual([]);
});

it('audita Histórico com tendência, média diária e medição de uma sessão', async () => {
  const view = await render(<HistoryScreen />);
  expect(screen.getByLabelText(/120 por 80.*118 por 78.*122 por 82/)).toBeOnTheScreen();
  expect(auditAccessibility(view)).toEqual([]);
  expect(screen.getByText('Média 120 por 80')).toHaveAccessibleName('Média 120 por 80');
});

it('audita Ajustes com lembretes, aparência, conta e privacidade', async () => {
  const view = await render(<SettingsScreen />);
  expect(screen.getByLabelText('Ativar notificações de lembrete')).toBeOnTheScreen();
  expect(screen.getByText('Pessoa de Exemplo', { exact: false })).toBeOnTheScreen();
  expect(auditAccessibility(view)).toEqual([]);
});

it.each([
  ['PDF', 'Gerar relatório PDF'],
  ['CSV', 'Exportar CSV'],
])('audita o diálogo de %s com período personalizado', async (_format, trigger) => {
  const view = await render(<HistoryScreen />);
  await fireEvent.press(screen.getByLabelText(trigger));
  await fireEvent.press(screen.getByLabelText('Personalizado'));
  expect(screen.getByLabelText(/^Início do período:/)).toBeOnTheScreen();
  expect(screen.getByLabelText(/^Fim do período:/)).toBeOnTheScreen();
  expect(auditAccessibility(view)).toEqual([]);
});

it('audita o diálogo de PDF na revisão do relatório', async () => {
  const view = await render(<HistoryScreen />);
  await fireEvent.press(screen.getByLabelText('Gerar relatório PDF'));
  await fireEvent.press(screen.getByLabelText('Preparar relatório'));
  jest.mocked(useReportPdf).mockReturnValue({
    ...reportPdf,
    stage: 'review',
    review: {
      fileName: 'aferi-sintetico.pdf',
      previewUrl: '',
      requestedPeriod: 'Últimos 30 dias',
      coverageLines: ['Registros incluídos: 1'],
      averages: [{ label: 'Sistólica média', value: '120 mmHg', denominator: '1 registro' }],
      isCoverageConfirmed: false,
      coverageStatement: 'Histórico completo não confirmado.',
      warnings: [],
    },
  });
  await view.rerender(<HistoryScreen />);
  expect(screen.getByText('Revisar relatório')).toBeOnTheScreen();
  expect(screen.getByLabelText('Salvar ou compartilhar recorte parcial')).toBeOnTheScreen();
  expect(auditAccessibility(view)).toEqual([]);
});
