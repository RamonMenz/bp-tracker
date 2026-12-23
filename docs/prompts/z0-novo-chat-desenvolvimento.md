# Prompt Z0 — Abrir um chat novo de desenvolvimento do Aferi

Destinatário: sessão nova do **Claude Code na nuvem** no repositório `RamonMenz/bp-tracker`, branch `staging`. Modelo **Opus 5.5**, esforço **high**, modo de permissão padrão (o primeiro turno só lê). Registro de 23/12/2026. Este chat (o de revisão e testes) continua sendo o lugar para o roteiro em aparelho e a consolidação dos testes.

```
Você vai continuar o desenvolvimento do Aferi (repo RamonMenz/bp-tracker), um app de registro de
pressão arterial em Expo/React Native para Android e Web, com Firebase. Sou o autor único. O projeto
foi a disciplina "Projeto - Ciência e Tecnologia" da Feevale (entregue em 01/12/2026, nota 8) e deve
continuar no meu TCC. Responda sempre em português do Brasil.

NESTE PRIMEIRO TURNO, NÃO ALTERE NENHUM ARQUIVO, não crie branch nem PR. Só leia e analise.

1. Entenda o projeto lendo, nesta ordem: CLAUDE.md (regras obrigatórias), PLAN.md, tasks.md,
   docs/pos-disciplina-2026-12.md, docs/aferi-em-linguagem-simples.md, docs/glossario.md,
   docs/relatorio/README.md, as pendências abertas (linhas Q-xxx e suas transições) em
   docs/relatorio/decisoes-e-evidencias.md, docs/auditoria-dependencias-2026-12.md,
   docs/roteiro-aparelho-2026-12-22.md, docs/tcc/plano-estudo-com-pessoas.md e os prompts em
   docs/prompts/ (mostram o que já foi feito em dezembro). Confira no código o que for relevante;
   não confie só nos documentos.
2. Contexto que você precisa respeitar:
   - Produção no plano Spark do Firebase: sem Cloud Functions implantadas. Lembretes no Android são
     notificações locais; a Web não tem lembretes. Qualquer caminho que exija o plano Blaze, a Play
     Store ou outro custo deve dizer isso.
   - Eu sou o único usuário; as flags de homologação continuam ligadas (D-044).
   - Testes em aparelho estão PENDENTES e eu não vou conseguir fazê-los por um tempo. Um APK novo
     será gerado da main (perfil standalone-teste). Marque o que depende de aparelho para validar.
   - Dado de pressão é dado sensível (LGPD): nada de dados reais, logs com valores ou serviços de
     terceiros.
   - Fluxo de trabalho: branch a partir de staging, PR para staging, eu reviso e mesclo; release
     staging → main por PR. O ledger docs/relatorio/decisoes-e-evidencias.md é só de acréscimo; os
     últimos IDs são D-047, E-136, Q-055 e M-007.
3. Entregue uma lista de CAMINHOS possíveis para seguir, cobrindo pelo menos: produto e UX,
   lembretes (inclusive push com FCM e o que exige Blaze), voz, fotografia, acessibilidade,
   qualidade e testes (e2e no CI, cobertura), segurança e privacidade (App Check, LGPD, exclusão de
   conta), dependências e atualizações de versão maior, publicação (Play Store, política de
   SCHEDULE_EXACT_ALARM em Q-054), observabilidade (Crashlytics), documentação e preparação do TCC.
   Inclua caminhos que você ache importantes e que eu não listei.
   Para cada caminho, uma linha de tabela com: nome; o que é (uma frase); por que importa;
   dificuldade (baixa, média ou alta); importância (baixa, média ou alta); risco; depende de
   aparelho? (sim/não); depende de custo ou conta externa? (qual); valor para o TCC (baixo, médio ou
   alto); tamanho estimado (em sessões de trabalho do Claude Code); pendências do ledger ligadas.
4. Depois da tabela: (a) as 3 a 5 frentes que você recomenda começar agora, sem depender de
   aparelho, com a ordem e o motivo; (b) o que NÃO vale fazer agora e por quê; (c) perguntas que
   só eu posso responder para decidir entre caminhos.
Seja honesto sobre incertezas: quando algo não estiver claro no código ou no registro, diga.
```
