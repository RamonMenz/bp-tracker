# Prompt X5 — Privacidade dos handlers globais do Crashlytics (Q-022)

Destinatário: Codex (modelo de código mais capaz disponível, esforço alto), com este repositório, a partir de `staging`. Registro de 21/12/2026; contexto em [pos-disciplina-2026-12.md](../pos-disciplina-2026-12.md). Pode rodar **já**, em paralelo.

```
Tarefa: impedir que os HANDLERS GLOBAIS do @react-native-firebase/crashlytics enviem mensagens de erro
cruas (que podem conter dado de saúde ou pessoal) ao Crashlytics, sem passar pelo adaptador redigido do
projeto (repo RamonMenz/bp-tracker). Leia CLAUDE.md (§4.4, §4.5), constitution.md (§2),
docs/sentry-privacidade.md (nota sobre o lado nativo/Crashlytics), src/services/crashReporter.native.ts,
src/services/crashReporter.web.ts, src/lib/logger.ts, firebase.json, app.config.ts e o registro (E-038,
Q-022, D-039). Confira no código da biblioteca instalada (node_modules/@react-native-firebase/crashlytics)
como os handlers são instalados e como desligá-los. git fetch; branch fix/crashlytics-handlers-globais a
partir de origin/staging. Plano em até 15 linhas. AUTORIZAÇÃO: push da branch e PR para staging; NÃO merge.

ESCOPO
1. Escolha e justifique a menor mudança segura: desligar os handlers automáticos pela configuração
   suportada (por exemplo, a chave de firebase.json que a versão instalada documenta) e, se necessário,
   instalar um handler próprio que encaminhe ao logger do projeto só o nome do erro, o escopo e o uid,
   nunca error.message nem a pilha com valores. Confirme a chave pelo código da versão instalada; não
   invente opção.
2. Comportamento de crash nativo e de erro JS fatal: o app continua reportando a ocorrência (sem conteúdo
   sensível) e não perde o tratamento padrão de encerramento.
3. Testes com sentinelas sensíveis (ex.: "PA 120/80", um e-mail fictício) provando que nada disso sai pelo
   caminho global; testes existentes do logger e do Sentry verdes.
4. Documente em docs/sentry-privacidade.md (nota datada) o que mudou, o que exige build nativo novo para
   valer no APK e como o autor confere. NÃO edite o ledger nem o tasks.md.
FORA DE ESCOPO: Sentry Web (já tratado), outras telas, dependências novas. Lint, typecheck e testes verdes.
Bloqueio persistente após duas tentativas: pare e reporte.
```
