import type { ComponentType } from 'react';

import type { PhotoEntryProps } from './PhotoEntry.types';

export type { PhotoEntryProps } from './PhotoEntry.types';

// Stub do build padrão: com EXPO_PUBLIC_WEB_PHOTO_ENABLED ausente, ou fora da Web, o Metro
// resolve @/screens/PhotoEntry para este arquivo e nada da fotografia entra no bundle (FOT-01).
export const PhotoEntry: ComponentType<PhotoEntryProps> = () => null;
