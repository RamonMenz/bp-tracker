# Prompt Y1 — Atualizar dependências com correção compatível (sem mudança de versão maior)

Destinatário: sessão nova do **Claude Code na nuvem** (Opus 5.5 ou Sonnet 5.5, esforço high), a partir de `staging`. Registro de 23/12/2026; pensado para rodar sem acompanhamento: só PR, sem merge.

```
Trabalhe de forma autônoma até o fim: não pare para perguntar; quando houver escolha, escolha a opção
mais conservadora e explique no PR. Repo RamonMenz/bp-tracker. Leia CLAUDE.md (§4.1 dependências, §4.2
commits) e docs/auditoria-dependencias-2026-12.md (relatório X12). git fetch; branch
chore/deps-correcoes-compativeis a partir de origin/staging. AUTORIZAÇÃO: commits, push da branch e PR
para staging; NÃO merge.
ESCOPO: aplique só as correções que o relatório marca como compatíveis com o Expo SDK 57 e que cabem
nas faixas já declaradas (atualização de versões transitivas no package-lock.json, sem mudar versões
maiores nem trocar pacotes). Faça em commits separados por área: (1) raiz, código distribuído; (2) raiz,
ferramentas de build e teste; (3) functions/. Não toque em pocs/. Depois de cada área: npm ci, npm run
lint, npm run typecheck, npm test, npm --prefix functions run build quando couber, npx expo export -p web
(confira que o bundle Web continua gerando e anote o tamanho antes e depois) e npm audit (antes e
depois). Se uma atualização quebrar algo e não houver correção simples em duas tentativas, desfaça só
ela e registre. Registre no fim de docs/auditoria-dependencias-2026-12.md uma nota datada com o que foi
aplicado, o que ficou de fora e por quê. NÃO edite o ledger nem o tasks.md.
```
