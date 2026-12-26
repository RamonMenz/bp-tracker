const { AndroidConfig, withAndroidManifest } = require('expo/config-plugins');

/**
 * Desliga o GWP-ASan, verificador de memória que o Android 14+ liga em cerca de 1% das aberturas.
 * Ele falha ao percorrer a pilha do Hermes enquanto segura a trava do alocador; o Crashlytics, ao
 * tratar essa falha, espera pela mesma trava, e o app congela até ser fechado (E-189).
 */
module.exports = function withGwpAsanOff(config) {
  return withAndroidManifest(config, mod => {
    AndroidConfig.Manifest.getMainApplicationOrThrow(mod.modResults).$['android:gwpAsanMode'] = 'never';
    return mod;
  });
};
