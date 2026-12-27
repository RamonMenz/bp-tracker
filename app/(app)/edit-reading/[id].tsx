import { useIsFocused, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { ReadingForm } from '@/components/bp/ReadingForm';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { TriangleAlertIcon } from '@/components/ui/icons';
import { useReadingForm, type EditableReading } from '@/features/readings/useReadingForm';
import { useReadings } from '@/features/readings/useReadings';
import { useReturnToHistory } from '@/features/readings/useReturnToHistory';
import { formatShortDateTime } from '@/lib/datetime';
import { colors } from '@/theme/colors';
import { useColorScheme } from '@/theme/useColorScheme';

const NOT_FOUND_MESSAGE = 'Essa medição não está mais disponível. Ela pode ter sido excluída.';

/**
 * Formulário em si, num componente à parte de propósito: `useReadingForm` lê `initialReading`
 * apenas na montagem (é semente de `useState`). Montá-lo só depois que a medição existe é o que
 * garante os campos pré-preenchidos — se ele nascesse junto com a tela, nasceria vazio e assim
 * ficaria quando o histórico terminasse de carregar.
 */
function EditReadingFormCard({ reading, onDone }: { reading: EditableReading; onDone: () => void }) {
  const form = useReadingForm(reading);

  async function handleSave(): Promise<void> {
    const { success } = await form.submit();

    if (success) {
      // A lista já reflete a correção pelo onSnapshot, sem precisar de nenhum aviso de "salvo com
      // sucesso" por cima dela.
      onDone();
    }
  }

  return (
    <>
      <ReadingForm
        form={form}
        title="Medição"
        submitLabel="Salvar alterações"
        onSubmit={() => void handleSave()}
      />
      {/* Hora do servidor na criação, que a edição não muda: ajuda a achar uma medição com horário errado. */}
      <Text variant="caption" className="text-center">
        Enviada em {formatShortDateTime(reading.createdAt)}
      </Text>

      {/* Esta rota é empilhada sobre as abas, que não desenham header (ver (app)/_layout.tsx) —
          sem este botão, na web não sobraria caminho de volta sem salvar. */}
      <Button label="Cancelar" variant="secondary" onPress={onDone} disabled={form.isSaving} />
    </>
  );
}

export default function EditReadingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { readings, isLoading, isLoadingOlder, error } = useReadings();
  const scheme = useColorScheme();
  const palette = colors[scheme];
  const returnToHistory = useReturnToHistory();
  const isFocused = useIsFocused();

  // A medição vem do mesmo listener que alimenta o histórico: já está em cache (funciona offline),
  // é a mesma fonte de verdade da lista de onde o usuário veio, e não custa uma leitura extra.
  const reading = readings.find((item) => item.id === id);

  if (isLoading || (reading === undefined && isLoadingOlder)) {
    return (
      <Screen contentContainerStyle={{ alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator accessibilityLabel="Carregando medição" color={palette.primary} />
      </Screen>
    );
  }

  if (error !== null || reading === undefined) {
    return (
      <Screen contentContainerStyle={{ justifyContent: 'center' }}>
        <Card className="items-center gap-3">
          <TriangleAlertIcon size={28} color={palette.danger} strokeWidth={2} />
          <Text variant="body" accessibilityRole="alert" color={palette.danger} className="text-center">
            {error ?? NOT_FOUND_MESSAGE}
          </Text>
          <Button label="Voltar" variant="secondary" className="self-stretch" onPress={returnToHistory} />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen>
      <Text variant="title">Editar medição</Text>

      <View className="gap-4">
        {/* Esta rota é uma aba oculta: continua montada depois de sair, e o mesmo formulário serviria
            à próxima medição aberta, gravando nela os valores da anterior. Cada abertura começa do zero. */}
        {isFocused ? <EditReadingFormCard key={reading.id} reading={reading} onDone={returnToHistory} /> : null}
      </View>
    </Screen>
  );
}
