import { View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { InlineFeedback } from '@/components/ui/InlineFeedback';
import { Text } from '@/components/ui/Text';
import { BellIcon } from '@/components/ui/icons';

export interface ReminderOfferCardProps {
  times: readonly string[];
  isSaving: boolean;
  error: string | null;
  onAccept: () => void;
  onDismiss: () => void;
}

/** Convite para ligar os lembretes sem passar por Ajustes. */
export function ReminderOfferCard({ times, isSaving, error, onAccept, onDismiss }: ReminderOfferCardProps) {
  return (
    <Card className="gap-3">
      <Text variant="body">
        Quer um aviso na hora de medir? Os lembretes tocam às {times.slice(0, -1).join(', ')} e {times.at(-1)}, e você
        pode mudar os horários em Ajustes.
      </Text>
      {error ? <InlineFeedback tone="danger" message={error} /> : null}
      {/* Sem largura fixa: com letra grande, o botão desce de linha em vez de partir a palavra. */}
      <View className="flex-row flex-wrap gap-2">
        <Button className="max-w-full grow" label="Ligar lembretes" variant="secondary" icon={BellIcon} disabled={isSaving} onPress={onAccept} />
        <Button label="Agora não" variant="ghost" disabled={isSaving} onPress={onDismiss} />
      </View>
    </Card>
  );
}
