# Prompt Y2 — Testes ponta a ponta da Web com emulador (automatizar parte do roteiro em aparelho)

Destinatário: sessão nova do **Claude Code na nuvem** (Opus 5.5 ou Sonnet 5.5, esforço high), a partir de `staging`. Registro de 23/12/2026; pensado para rodar sem acompanhamento: só PR, sem merge.

```
Trabalhe de forma autônoma até o fim: não pare para perguntar; quando houver escolha, escolha a opção
mais simples que funcione e explique no PR. Repo RamonMenz/bp-tracker. Leia CLAUDE.md,
docs/roteiro-aparelho-2026-12-22.md (passos W1 a W7), tools/fotografia-produto/e2e/ e tools/ux-registro/
(harness existentes com Playwright e câmera simulada), firebase.json, jest.rules.config.js e o script
test:rules do package.json (emulador do Firestore, projeto demo-*). git fetch; branch test/e2e-web a
partir de origin/staging. AUTORIZAÇÃO: commits, push da branch e PR para staging; NÃO merge.
OBJETIVO: um conjunto de testes ponta a ponta da Web, rodando localmente com Playwright (Chromium já
instalado no container) contra o app exportado ou o servidor de desenvolvimento, usando os emuladores
do Firebase (Auth e Firestore, projeto demo-*, sem nenhum contato com produção) e dados sintéticos, que
cubra: W1/W2 (salvar offline aparece como pendente e sincroniza sem duplicar, simulando a rede pelo
Playwright), W3 (fotografia sem números mostra só a mensagem de nada lido), W4 (aviso de lembretes na
Web), W6 (primeira abertura da fotografia sem rede) e a exclusão de conta de ponta a ponta (dados
apagados no emulador, marcador accountDeletions criado). Se o login Google não puder ser simulado no
emulador, use o mecanismo de teste suportado pelo emulador de Auth e documente. Script npm próprio
(por exemplo, test:e2e:web), atualize a seção de comandos do CLAUDE.md no mesmo commit (regra do
próprio CLAUDE.md) e um README curto em tools/. Não ligue o e2e ao CI se ele for lento ou instável;
diga no PR. Sem dados reais, sem segredos, sem produção. Bloqueio persistente após duas tentativas num
item: pule-o, registre e siga com os demais.
```
