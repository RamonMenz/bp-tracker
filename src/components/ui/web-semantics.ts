import { Platform } from 'react-native';

/**
 * Marcas que o leitor de tela do navegador usa para se orientar. Existem no react-native-web, mas não nos
 * tipos do React Native. No Android, estas funções só acrescentam algo quando ele tem um equivalente.
 */
type WebProps = Record<string, string | number | boolean>;

const onWeb = (props: WebProps): WebProps => (Platform.OS === 'web' ? props : {});

/** Conteúdo principal da tela, para onde se pula direto. */
export const mainLandmark = (): WebProps => onWeb({ role: 'main' });

/** Aceita o foco dado pelo app, sem virar parada do Tab. */
export const focusTarget = (): WebProps => onWeb({ tabIndex: -1 });

/** Como `focusTarget`, num lugar sem texto próprio: o leitor diz este nome. */
export const namedFocusTarget = (label: string): WebProps => onWeb({ tabIndex: -1, role: 'group', 'aria-label': label });

/**
 * O bloco é lido pelo `accessibilityLabel`, e não pelo texto de dentro ("118 por 76", e não "118/76"). No
 * Android basta `accessible`; no navegador, o rótulo de um elemento sem papel é ignorado.
 */
export const spokenAsLabel = (): WebProps => onWeb({ role: 'img' });

/** 1 é o título da tela; 2, o de uma seção ou diálogo. */
export const headingLevel = (level: 1 | 2): WebProps => onWeb({ 'aria-level': level });

/** Marca o campo como inválido e liga a ele a mensagem com este `id`, lida de novo por quem volta ao campo. */
export const invalidField = (errorId: string, message = ''): WebProps =>
  (Platform.OS === 'web' ? { 'aria-invalid': true, 'aria-describedby': errorId } : { accessibilityHint: message });
