import { useEffect, useRef, useState } from 'react';
import { View, type KeyboardAvoidingViewProps } from 'react-native';

import { coveredBelow, onVisibleAreaChange } from './keyboard-area.web';

/** O `KeyboardAvoidingView` não faz nada na Web. Este reserva embaixo o espaço que o teclado do celular cobre. */
export function KeyboardSpace({ behavior: _behavior, keyboardVerticalOffset: _offset, style, ...props }: KeyboardAvoidingViewProps) {
  const view = useRef<View>(null);
  const [covered, setCovered] = useState(0);

  useEffect(() => {
    const update = () => {
      view.current?.measureInWindow((_x, top, _width, height) => setCovered(Math.round(coveredBelow(top + height))));
    };
    update();
    return onVisibleAreaChange(update);
  }, []);

  return <View ref={view} style={[style, { paddingBottom: covered }]} {...props} />;
}
