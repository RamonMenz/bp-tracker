import { View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Text } from '@/components/ui/Text';
import { CalendarDaysIcon } from '@/components/ui/icons';
import { spokenAsLabel } from '@/components/ui/web-semantics';
import { MEASUREMENTS_PER_DAY, type DailyCount } from '@/lib/daily-count';

export interface DailyCountCardProps {
  /** Sete dias, do mais antigo até hoje. */
  days: DailyCount[];
}

const shortWeekday = new Intl.DateTimeFormat('pt-BR', { weekday: 'short' });
const longWeekday = new Intl.DateTimeFormat('pt-BR', { weekday: 'long' });

function measurements(count: number): string {
  return `${count} ${count === 1 ? 'medição' : 'medições'}`;
}

/** "2 de 3 medições"; acima do objetivo, só a quantidade — medir mais não é erro nem prêmio. */
function todayPhrase(count: number): string {
  return count <= MEASUREMENTS_PER_DAY ? `${count} de ${MEASUREMENTS_PER_DAY} medições` : measurements(count);
}

/**
 * Card "Suas medições": quantas foram feitas hoje e em cada um dos últimos sete dias.
 *
 * Só descreve. Sem sequência de dias, sem meta batida ou perdida e sem cor de acerto ou erro:
 * cobrança em app de pressão gera ansiedade e abandono (CLAUDE.md §1). Conta medições, nunca valores.
 */
export function DailyCountCard({ days }: DailyCountCardProps) {
  const today = days[days.length - 1];
  const previous = days.slice(0, -1);
  const total = days.reduce((sum, day) => sum + day.count, 0);
  const spokenDays = previous.map((day) => `${longWeekday.format(day.date)}, ${day.count}`).join('; ');

  return (
    <Card className="gap-3">
      <SectionHeader title="Suas medições" icon={CalendarDaysIcon} />

      <View
        accessible
        {...spokenAsLabel()}
        accessibilityLabel={`Hoje: ${todayPhrase(today.count)}. Últimos 7 dias: ${measurements(total)}. ${spokenDays}; hoje, ${today.count}.`}
        className="gap-3"
      >
        <Text variant="body" style={{ fontWeight: '600' }}>
          Hoje: {todayPhrase(today.count)}
        </Text>

        <View className="gap-2">
          <Text variant="caption">Últimos 7 dias: {measurements(total)}</Text>
          {/* Quebra em mais linhas com a fonte ampliada, em vez de cortar o texto. */}
          <View className="flex-row flex-wrap gap-y-2">
            {days.map((day) => (
              <View key={day.date.toISOString()} className="min-w-[14%] grow items-center px-1">
                <Text variant="caption">
                  {day === today ? 'hoje' : shortWeekday.format(day.date).replace('.', '')}
                </Text>
                <Text variant="body" style={{ fontWeight: '600', fontVariant: ['tabular-nums'] }}>
                  {day.count}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </View>
    </Card>
  );
}
