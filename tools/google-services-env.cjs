// Tira do google-services.json do "Teste Aferi" as variáveis que o app.config.ts exige e as passa aos
// próximos passos do GitHub Actions. Com um arquivo só, não há como misturar valores de dois projetos.
const { appendFileSync, readFileSync } = require('node:fs');

const TEST_PACKAGE = 'com.ramonmenz.bptracker.teste';
// Chave padrão do modelo do Expo, que é pública. Serve só para o projeto de teste.
const TEST_KEY_SHA1 = '5e8f16062ea3cd2c4a0d547876baa6f38cabf625';

function readGoogleServices(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    // A mensagem do JSON.parse traz um trecho do arquivo, e isto sai no log.
    throw new Error('O google-services.json está incompleto. Copie o arquivo inteiro de novo.');
  }
}

function toFirebaseEnv({ project_info: project, client: clients = [] }) {
  const client = clients.find(({ client_info: info }) => info.android_client_info?.package_name === TEST_PACKAGE);
  if (!client) {
    throw new Error(`O google-services.json não tem o app Android ${TEST_PACKAGE}.`);
  }

  // Sem estes dois, o APK compila, mas o login com o Google falha no celular sem dizer o motivo.
  const oauthClients = client.oauth_client ?? [];
  if (!oauthClients.some(({ android_info: info }) => info?.certificate_hash?.toLowerCase() === TEST_KEY_SHA1)) {
    throw new Error('O google-services.json não tem a impressão SHA-1 da chave de teste. Cadastre-a e baixe o arquivo de novo.');
  }
  const webClient = oauthClients.find(({ client_type: type }) => type === 3);
  if (!webClient) {
    throw new Error('O google-services.json não tem o cliente da Web. Ligue o login com o Google e baixe o arquivo de novo.');
  }

  return {
    EXPO_PUBLIC_FIREBASE_API_KEY: client.api_key[0].current_key,
    EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN: `${project.project_id}.firebaseapp.com`,
    EXPO_PUBLIC_FIREBASE_PROJECT_ID: project.project_id,
    EXPO_PUBLIC_FIREBASE_APP_ID: client.client_info.mobilesdk_app_id,
    EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: project.project_number,
    EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID: webClient.client_id,
  };
}

module.exports = { readGoogleServices, toFirebaseEnv };

if (require.main === module) {
  try {
    const env = toFirebaseEnv(readGoogleServices(process.argv[2]));
    process.stdout.write(`::add-mask::${env.EXPO_PUBLIC_FIREBASE_API_KEY}\n`);
    appendFileSync(process.env.GITHUB_ENV, Object.entries(env).map(([name, value]) => `${name}=${value}\n`).join(''));
  } catch (error) {
    process.stdout.write(`::error::${error.message}\n`);
    process.exitCode = 1;
  }
}
