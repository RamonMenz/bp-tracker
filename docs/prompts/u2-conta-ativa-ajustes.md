# Prompt U2 — Indicar a conta ativa em Ajustes (Claude Code ou Codex)

Registro do prompt de 30/11/2026. Destinatário: sessão do Claude Code (nuvem, Sonnet 5.5 em high) ou
Codex, com este repositório, a partir de `staging`.

**Motivação (relato de defeito de usabilidade, 30/11/2026).** Ao tentar conferir, no Chrome do
celular, com qual conta estava logado (checagem S0 do [plano de testes](../plano-de-testes-aceite.md)
§3.2), o autor viu que o card "Conta" em Ajustes só mostra "Sair" e "Excluir minha conta", sem indicar
qual conta está ativa. O autor só soube que era a conta de teste pelo conteúdo do histórico. Risco:
gravar dado de teste na conta principal ou o contrário. É uma observação do autor, não uma avaliação de
usabilidade com participantes.

**Origem.** Texto redigido pelo assistente na sessão de planejamento; o autor pode tê-lo alterado antes
de enviar.

---

```
Tarefa: mostrar em Ajustes QUAL CONTA ESTÁ ATIVA, sem expor o e-mail inteiro (repo
RamonMenz/bp-tracker). Leia CLAUDE.md (§1, §3, §4.3, §4.4, §4.5, §4.7), constitution.md,
app/(app)/settings.tsx (card "Conta"), src/features/auth/useSession.ts e o schema/modelo do usuário
(src/features/auth, src/types/models.ts). git fetch; branch feat/conta-ativa-ajustes a partir de
origin/staging. Plano em até 10 linhas. AUTORIZAÇÃO: push da branch e PR para staging; NÃO merge.

PROBLEMA: o card "Conta" de Ajustes só tem "Sair" e "Excluir minha conta". Quem usa duas contas (uma de
teste e a principal) não consegue conferir a conta ativa antes de gravar. A checagem S0 do plano de
testes exige essa conferência.

ESCOPO (só apresentação; nenhuma mudança de dados, rules, schema ou índices)
1. No card "Conta", antes das ações, mostrar uma linha com a conta conectada: o nome de exibição do
   provedor, se existir, e o e-mail PARCIALMENTE MASCARADO (dois primeiros caracteres + "•••" + o
   domínio, ex.: "ab•••@exemplo.com"). Se faltar nome ou e-mail, mostrar só o que houver; se nenhum, texto
   fixo "Conta conectada". Rótulo curto como "Conta conectada". A máscara fica em uma função PURA em
   src/lib/ (ex.: mask-email.ts), com testes de borda (e-mail curto, sem "@", vazio, nulo, domínio
   composto, caracteres especiais).
2. Acessibilidade: texto ≥ 16 px, contraste AA em claro e escuro, quebra de linha sem corte com fonte
   ampliada (200%), nada só por cor; accessibilityLabel que não leia "bullet" (ex.: "Conta conectada,
   e-mail começa com ab, do domínio exemplo.com"); sem allowFontScaling desligado.
3. Privacidade (LGPD): o dado só é exibido ao próprio usuário, na tela; NÃO vai para log, Sentry,
   Crashlytics, analytics, estado persistente, URL, nome de arquivo, testID com valor real nem para o
   contexto de logError. Dados de teste dos testes: use e-mails fictícios de exemplo.
4. Testes de comportamento com @testing-library/react-native: com nome e e-mail; só e-mail; só nome;
   nenhum; troca de sessão (a linha muda para a nova conta); a linha não aparece com sessão encerrada;
   o e-mail inteiro NUNCA aparece no texto, no accessibilityLabel nem em props. Suítes existentes de
   Ajustes continuam verdes.
5. app/ só composição; se precisar de lógica, ela vai para um hook em src/features/auth; exports nomeados;
   alias @/; sem any; sem console.log; sem dependências novas.

FORA DE ESCOPO: Web/Android específico de fotografia ou voz, Home/Registrar (a home é o formulário e
não ganha elemento novo), exclusão de conta, rules, functions, documentos (exceto uma nota curta e datada
em docs/ux-registro-assistido.md se achar útil), tasks.md, ledger. Lint, typecheck e testes verdes
(npm run lint && npm run typecheck && npm test). Bloqueio persistente após duas tentativas: pare e
reporte.

ENTREGA: Conventional Commits (feat(ui)), push da branch e PR para staging, descrição curta com o que
mudou, o que NÃO foi verificado (aparelho real, leitor de tela) e o que o autor deve conferir no celular.
```
