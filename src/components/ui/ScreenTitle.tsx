import { useRef, type ReactNode } from 'react';
import { View } from 'react-native';

import { Text } from './Text';
import { useFocusOnArrival } from './useFocusOnArrival';
import { focusTarget } from './web-semantics';

export interface ScreenTitleProps {
  children: ReactNode;
  className?: string;
}

/** Título de uma tela aberta a partir de outra: na Web, recebe o foco na chegada. */
export function ScreenTitle({ children, className }: ScreenTitleProps) {
  const title = useRef<View>(null);
  useFocusOnArrival(title);

  return (
    <View ref={title} {...focusTarget()}>
      <Text variant="title" accessibilityRole="header" className={className}>{children}</Text>
    </View>
  );
}
