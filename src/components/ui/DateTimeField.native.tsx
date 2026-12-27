import DateTimePicker from '@react-native-community/datetimepicker';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { useColorScheme } from '@/theme/useColorScheme';

import { applyWindowTheme } from './window-theme';

/**
 * Intervalo de minutos aceito pelo seletor. O @react-native-community/datetimepicker não exporta
 * este tipo, então ele é redeclarado aqui — e igual em `DateTimeField.web.tsx`, para as duas
 * implementações manterem a mesma assinatura.
 */
export type MinuteInterval = 1 | 2 | 3 | 4 | 5 | 6 | 10 | 12 | 15 | 20 | 30;

export interface DateTimeFieldProps {
  /** Valor atualmente selecionado. */
  value: Date;
  mode: 'datetime' | 'time' | 'date';
  /** Chamado a cada valor escolhido. Só o `Date` — quem chama não precisa saber do evento nativo. */
  onChange: (date: Date) => void;
  /**
   * Chamado quando o seletor deixa de estar em uso — confirmação, cancelamento ou saída do foco.
   * É o que permite à tela zerar o estado de "aberto"; sem ele o campo ficaria preso aberto para
   * sempre depois do primeiro toque.
   */
  onClose: () => void;
  /** Faz sentido em `mode="datetime"` ou `mode="date"`. */
  maximumDate?: Date;
  /** Só faz sentido em `mode="time"`. */
  minuteInterval?: MinuteInterval;
  accessibilityLabel?: string;
}

/**
 * Seletor de data/hora nativo (Android/iOS).
 *
 * Existe em par com `DateTimeField.web.tsx` porque o @react-native-community/datetimepicker não
 * tem implementação web: fora de Android/iOS o pacote cai em `src/datetimepicker.js`, que
 * renderiza `null` e só imprime um `console.warn` (CLAUDE.md §3.3 — diferença de plataforma por
 * extensão de arquivo, não por `if (Platform.OS)` espalhado pelas telas).
 *
 * O Android só tem diálogos de data ou de hora, e abre o de data quando recebe `datetime`. Por isso os
 * dois são encadeados: o dia escolhido espera a hora, e cancelar qualquer um deles não muda nada.
 */
export function DateTimeField({
  value,
  mode,
  onChange,
  onClose,
  maximumDate,
  minuteInterval,
  accessibilityLabel,
}: DateTimeFieldProps) {
  const [chosenDay, setChosenDay] = useState<Date | null>(null);
  const isDark = useColorScheme() === 'dark';
  // O Android desenha o diálogo com o tema em que a tela estiver quando ele abre.
  const [isThemeReady, setIsThemeReady] = useState(Platform.OS !== 'android');
  const isChained = Platform.OS === 'android' && mode === 'datetime';

  useEffect(() => {
    if (isThemeReady) return;
    let isCurrent = true;
    void applyWindowTheme(isDark).then(() => { if (isCurrent) setIsThemeReady(true); });
    return () => { isCurrent = false; };
  }, [isDark, isThemeReady]);

  function handleValueChange(_event: unknown, date: Date): void {
    if (isChained && chosenDay === null) {
      const day = new Date(date);
      day.setHours(value.getHours(), value.getMinutes(), 0, 0);
      setChosenDay(day);
      return;
    }

    onChange(date);

    // Único ponto onde iOS e Android divergem, e não dá para separar por extensão de arquivo (o
    // tsconfig só resolve o sufixo ".native"): no Android o seletor é um DIÁLOGO que se fecha
    // sozinho ao confirmar — a tela precisa saber disso, senão o estado "aberto" fica preso. No
    // iOS ele é inline e emite a cada giro da roda; fechar no primeiro evento tiraria o controle
    // da tela antes de o usuário terminar de ajustar.
    if (Platform.OS !== 'ios') {
      onClose();
    }
  }

  if (!isThemeReady) return null;

  const step = isChained ? (chosenDay === null ? 'date' : 'time') : mode;

  return (
    <DateTimePicker
      key={step}
      value={chosenDay ?? value}
      mode={step}
      maximumDate={maximumDate}
      minuteInterval={minuteInterval}
      accessibilityLabel={accessibilityLabel}
      onValueChange={handleValueChange}
      // Cancelar (botão "cancelar", toque fora, botão voltar) também precisa liberar o estado.
      onDismiss={onClose}
    />
  );
}
