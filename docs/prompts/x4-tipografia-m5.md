# Prompt X4 — Rótulos de 13 px (M5) e alinhamento de documentação

Destinatário: Codex (modelo de código mais capaz disponível, esforço alto), com este repositório, a partir de `staging`. Registro de 21/12/2026; contexto em [pos-disciplina-2026-12.md](../pos-disciplina-2026-12.md). Rodar **por último** (toca muitas telas).

```
Tarefa: (A) resolver o achado M5 de docs/ux-registro-assistido.md (variantes de texto "label" e "caption"
com 13 px, abaixo do mínimo de CLAUDE.md §4.7 para texto que o usuário precisa ler) e (B) alinhar
documentos a divergências observadas (E-094). Repo RamonMenz/bp-tracker. Leia CLAUDE.md (§1, §4.7),
src/theme/, src/components/ui/Text.tsx e onde as variantes são usadas, docs/ux-registro-assistido.md,
docs/plano-de-testes-aceite.md, docs/pdf-android.md §9 e docs/roteiro-homologacao-2026-11-29.md. git fetch;
branch fix/tipografia-m5 a partir de origin/staging. Plano em até 15 linhas. AUTORIZAÇÃO: push da branch e
PR para staging; NÃO merge.
(A) Proponha e aplique a menor mudança que deixa texto informativo com no mínimo 16 px (ou justifique,
com WCAG, por que algum rótulo pode ficar menor), sem quebrar layout: meça antes e depois em 360x640 e
412x915 com fonte em 200%, claro e escuro (Playwright do container). Não desligue allowFontScaling.
(B) Documentos: a observação tem limite de 280 caracteres (não "mais de 600"); "Exportar CSV" fica abaixo
do botão do PDF; "aguardando sincronização" só aparece com a rede de volta. Notas datadas, sem reescrever
histórico. FORA DE ESCOPO: lógica, motores, rules, dependências. Lint, typecheck e testes verdes. Bloqueio
persistente após duas tentativas: pare e reporte.
```
