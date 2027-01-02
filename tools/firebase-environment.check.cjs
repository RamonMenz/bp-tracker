/* global __dirname */
const { readFileSync } = require('node:fs');
const path = require('node:path');

// Fonte única do projeto de produção, onde estão os dados reais: o apelido `producao` do .firebaserc.
const { projects } = JSON.parse(readFileSync(path.join(__dirname, '..', '.firebaserc'), 'utf8'));

/** A homologação nunca usa o banco de produção, e o site de produção nunca usa outro. */
function assertFirebaseEnvironment(env) {
  const usesProduction = env.EXPO_PUBLIC_FIREBASE_PROJECT_ID === projects.producao;

  if ((env.VERCEL_ENV === 'preview' || env.APP_VARIANT === 'teste') && usesProduction) {
    throw new Error(
      `A homologação não pode usar o projeto Firebase de produção (${projects.producao}). `
      + 'Troque as variáveis pelas do projeto de teste: docs/ambiente-de-teste.md.',
    );
  }

  if (env.VERCEL_ENV === 'production' && !usesProduction) {
    throw new Error(
      `O site de produção tem de usar o projeto Firebase ${projects.producao}. `
      + 'Confira as variáveis marcadas como Production na Vercel: docs/ambiente-de-teste.md.',
    );
  }
}

module.exports = { assertFirebaseEnvironment };
