# Prompt X11 — Contraste AA nos temas claro e escuro

Destinatário: Codex (modelo de código mais capaz disponível, esforço alto), a partir de `staging`. Registro de 22/12/2026; roda sem acompanhamento: só PR, sem merge.

```
Tarefa: verificar por teste o contraste WCAG AA (4,5:1 para texto normal; 3:1 para texto grande e para
bordas e ícones informativos) de TODOS os pares de cor usados pelo Aferi nos temas claro e escuro, e
corrigir os que reprovarem (repo RamonMenz/bp-tracker). Leia CLAUDE.md §1 (primária blue-600, regra das
categorias e por que os tons de texto são 700/800) e §4.7, src/theme/colors.ts, src/theme/tokens.ts,
tailwind.config.js e os usos em src/components/. git fetch; branch test/contraste-temas a partir de
origin/staging. AUTORIZAÇÃO: push da branch e PR para staging; NÃO merge.
1. Teste puro (sem rede) que calcula a razão de contraste de cada par texto/fundo, primária com texto
   branco, badges de categoria (emerald, amber, rose) sobre a superfície e o fundo, texto "muted",
   bordas de erro e estados desabilitados, nos dois temas, e falha abaixo do mínimo.
2. Ajuste só os tokens que reprovarem, mantendo a identidade "Medical Clean" (azul primário, vermelho
   reservado a classificação e destrutivo). Refaça a conta da primária se ela mudar (CLAUDE.md §1).
3. Tabela no PR com cada par, a razão antes e depois e o mínimo exigido.
FORA DE ESCOPO: layout, lógica, dependências. Lint, typecheck e testes verdes. Bloqueio persistente após
duas tentativas: pare e reporte.
```
