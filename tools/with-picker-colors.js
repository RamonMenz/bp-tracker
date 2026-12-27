const { AndroidConfig, withAndroidColors, withAndroidColorsNight, withAndroidStyles } = require('expo/config-plugins');

const ACCENT = 'aferi_picker_accent';
const STYLE = { name: 'AferiPickerDialog', parent: 'Theme.AppCompat.DayNight.Dialog.Alert' };

/**
 * Calendário e relógio do Android no azul do app, em vez do verde de fábrica. O complemento que vem
 * com o @react-native-community/datetimepicker não serve: deixa os dois sempre no tema claro.
 *
 * As cores são a `primary` de `src/theme/colors.ts`, em cada tema.
 */
function withPickerColors(config) {
  config = withAndroidColors(config, mod => {
    mod.modResults = AndroidConfig.Colors.assignColorValue(mod.modResults, { name: ACCENT, value: withPickerColors.ACCENT.light });
    return mod;
  });
  config = withAndroidColorsNight(config, mod => {
    mod.modResults = AndroidConfig.Colors.assignColorValue(mod.modResults, { name: ACCENT, value: withPickerColors.ACCENT.dark });
    return mod;
  });
  return withAndroidStyles(config, mod => {
    const add = (parent, name, value) => {
      mod.modResults = AndroidConfig.Styles.assignStylesValue(mod.modResults, { add: true, parent, name, value });
    };
    add(STYLE, 'colorAccent', `@color/${ACCENT}`);
    add(AndroidConfig.Styles.getAppThemeGroup(), 'android:datePickerDialogTheme', `@style/${STYLE.name}`);
    add(AndroidConfig.Styles.getAppThemeGroup(), 'android:timePickerDialogTheme', `@style/${STYLE.name}`);
    return mod;
  });
}

withPickerColors.ACCENT = { light: '#2563EB', dark: '#60A5FA' };

module.exports = withPickerColors;
