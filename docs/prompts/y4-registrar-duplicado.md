# Prompt Y4 — Corrigir a tela Registrar montada duas vezes depois de "Pular" (Q-055)

Destinatário: sessão nova do **Claude Code na nuvem**, a partir de `staging`. Registro de 23/12/2026; pensado para rodar sem acompanhamento: só PR, sem merge. Modelo sugerido: Sonnet 5.5, esforço high.

```
Trabalhe de forma autônoma até o fim: não pare para perguntar; quando houver escolha, escolha a menor
mudança e explique no PR. Repo RamonMenz/bp-tracker. Leia CLAUDE.md (§3.4 React, §4.6 "corrigiu um bug?
escreva o teste que falha antes"), app/_layout.tsx, app/index.tsx, app/onboarding.tsx, app/consent.tsx,
app/(app)/_layout.tsx e tools/e2e-web/ (README e e2e.mjs: o teste recarrega a página depois das
boas-vindas por causa deste defeito). git fetch; branch fix/registrar-duplicado a partir de
origin/staging. AUTORIZAÇÃO: commits, push da branch e PR para staging; NÃO merge.
DEFEITO: depois de tocar em "Pular" nas boas-vindas, a tela Registrar fica montada duas vezes (uma com
display: none) até recarregar a página. Faça: (1) reproduza e encontre a causa (provável navegação com
push em vez de replace, ou redirecionamento duplo entre index, onboarding e o grupo (app)); (2) escreva
primeiro um teste que falha (Jest com expo-router/testing-library, ou o e2e da Web); (3) corrija com a
menor mudança; (4) confira que o mesmo não acontece no fim do consentimento nem no login; (5) remova
do e2e o recarregamento que contornava o defeito e rode npm run test:e2e:web (exige Java 21+; se não
houver, registre). Verifique também o botão Voltar do Android/navegador depois de "Pular" (não pode
voltar às boas-vindas). Lint, typecheck e testes verdes. NÃO edite o ledger nem o tasks.md.
```
