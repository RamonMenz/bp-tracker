const { mkdirSync, writeFileSync } = require('node:fs');
const path = require('node:path');

const { AndroidConfig, withAndroidManifest, withDangerousMod } = require('expo/config-plugins');

const DOMAINS = [
  'root', 'file', 'database', 'sharedpref', 'external',
  'device_root', 'device_file', 'device_database', 'device_sharedpref',
];
const exclusions = DOMAINS.map((domain) => `    <exclude domain="${domain}" path="." />`).join('\n');
const RULES = `<?xml version="1.0" encoding="utf-8"?>
<data-extraction-rules>
  <cloud-backup>
${exclusions}
  </cloud-backup>
  <device-transfer>
${exclusions}
  </device-transfer>
</data-extraction-rules>
`;

/**
 * Do Android 12 em diante, `allowBackup: false` impede a cópia na nuvem, mas pode não impedir a passagem direta de um
 * celular para outro. Aqui, nenhum arquivo do app entra em nenhuma das duas.
 */
module.exports = function withPrivateData(config) {
  const withRules = withDangerousMod(config, [
    'android',
    (mod) => {
      const folder = path.join(mod.modRequest.platformProjectRoot, 'app/src/main/res/xml');
      mkdirSync(folder, { recursive: true });
      writeFileSync(path.join(folder, 'data_extraction_rules.xml'), RULES);
      return mod;
    },
  ]);
  return withAndroidManifest(withRules, (mod) => {
    const application = AndroidConfig.Manifest.getMainApplicationOrThrow(mod.modResults);
    application.$['android:dataExtractionRules'] = '@xml/data_extraction_rules';
    return mod;
  });
};
