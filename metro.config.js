const path = require('node:path');

const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

// O jsPDF (relatório PDF na Web) declara canvg, html2canvas e dompurify como dependências
// OPCIONAIS e os chama por import() só em doc.html()/SVG, que o Aferi não usa — o relatório é
// desenhado por primitivas vetoriais e AutoTable. Sem isto, o Metro empacota os três como chunks
// assíncronos e o bundle Web distribui ~267 KB de código morto. Restrito a imports vindos do
// próprio jsPDF: ninguém mais no projeto depende desses pacotes.
const JSPDF_UNUSED_OPTIONAL_DEPENDENCIES = new Set(['canvg', 'html2canvas', 'dompurify']);
const JSPDF_ORIGIN = /[\\/]node_modules[\\/]jspdf[\\/]/;
// O Zod reexporta as mensagens de erro em dezenas de idiomas (~270 KB na Web). O app não as mostra, e
// o inglês, que é o padrão do Zod, vem de outro import.
const ZOD_LOCALES_INDEX = /^\.\.\/locales\/index\.c?js$/;
const ZOD_ORIGIN = /[\\/]node_modules[\\/]zod[\\/]/;
// O Firestore só usa o re2js (~150 KB) em buscas por expressão regular nas consultas "pipeline", que o app não faz.
const FIRESTORE_ORIGIN = /[\\/]node_modules[\\/]@firebase[\\/]firestore[\\/]/;
const CRASHLYTICS_ENTRY = /[\\/]@react-native-firebase[\\/]crashlytics[\\/](?:dist[\\/]module[\\/]index\.js|lib[\\/]index\.ts)$/;
const upstreamResolveRequest = config.resolver.resolveRequest;

config.resolver.resolveRequest = (context, moduleName, platform) => {
  // Na 26.2.0, o construtor instala os dois hooks mesmo com a geração de erros JS desligada.
  // Mantém o SDK para recordError e desativa as duas instalações no bundle nativo.
  if ((platform === 'android' || platform === 'ios') &&
    (moduleName === './handlers.js' || moduleName === './handlers') &&
    CRASHLYTICS_ENTRY.test(context.originModulePath)) {
    return { type: 'sourceFile', filePath: path.join(__dirname, 'tools/crashlytics/handlers.js') };
  }
  // O export padrão nem inclui a voz ou seu chunk assíncrono no grafo do produto.
  if (moduleName === '@/screens/VoiceEntry' && (
    (platform === 'web' && process.env.EXPO_PUBLIC_WEB_VOICE_ENABLED !== 'true')
    || (platform === 'android' && process.env.EXPO_PUBLIC_ANDROID_VOICE_ENABLED !== 'true')
    || platform === 'ios'
  )) {
    return { type: 'sourceFile', filePath: path.join(__dirname, 'src/screens/VoiceEntry.tsx') };
  }
  // Fotografia EXPERIMENTAL (homologação): só Web e só com 'true' explícito; senão, stub vazio e
  // nem a câmera nem o leitor H-seg entram no grafo (FOT-01).
  if (moduleName === '@/screens/PhotoEntry' && (platform !== 'web' || process.env.EXPO_PUBLIC_WEB_PHOTO_ENABLED !== 'true')) {
    return { type: 'sourceFile', filePath: path.join(__dirname, 'src/screens/PhotoEntry.tsx') };
  }
  if (JSPDF_UNUSED_OPTIONAL_DEPENDENCIES.has(moduleName) && JSPDF_ORIGIN.test(context.originModulePath)) {
    return { type: 'empty' };
  }

  if (ZOD_LOCALES_INDEX.test(moduleName) && ZOD_ORIGIN.test(context.originModulePath)) {
    return { type: 'empty' };
  }

  if (platform === 'web' && moduleName === 're2js' && FIRESTORE_ORIGIN.test(context.originModulePath)) {
    return { type: 'empty' };
  }

  return (upstreamResolveRequest ?? context.resolveRequest)(context, moduleName, platform);
};

// Alinha as medidas em rem do CSS nativo à escala de 16 px do design Web.
module.exports = withNativeWind(config, { input: './global.css', inlineRem: 16 });
