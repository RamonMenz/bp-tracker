# Prompt X7 — Cortes com fonte a 200% (sistólica de 3 dígitos e seletor de período do PDF)

Destinatário: Codex (modelo de código mais capaz disponível, esforço alto), com este repositório, a partir de `staging` (depois do merge do #149). Registro de 22/12/2026; pode rodar sem acompanhamento: só PR, sem merge.

```
Tarefa: eliminar os cortes de texto com fonte ampliada a 200% registrados em docs/ux-registro-assistido.md
§8 (repo RamonMenz/bp-tracker): (a) valor sistólico de três dígitos cortado a 360 px de largura no
registro manual; (b) seletor de período do relatório PDF cortado a 200% em 360x640 e 412x915. Leia
CLAUDE.md (§1, §3.4, §4.7), docs/ux-registro-assistido.md (§8 e a medição com Playwright),
src/components/bp/BpNumberInput.tsx, src/components/bp/ReadingForm.tsx, src/components/bp/ExportPdfDialog.tsx
e componentes ui usados. git fetch; branch fix/cortes-fonte-200 a partir de origin/staging. Plano em até
10 linhas. AUTORIZAÇÃO: push da branch e PR para staging; NÃO merge.
ESCOPO: menor mudança de layout que elimina os cortes (quebra de linha, empilhar em coluna abaixo de uma
largura, largura mínima adequada ao número de dígitos), mantendo alvos ≥ 48x48dp, texto ≥ 16 px,
allowFontScaling ligado, teclado numérico e a meta da home (registro em ≤ 4 toques). MEÇA antes e depois
com o mesmo método do §8 (Playwright do container, 360x640 e 412x915, claro e escuro, 100% e 200%) e
registre a tabela numa nota datada no §8. Testes de comportamento existentes verdes; acrescente teste
quando couber. FORA DE ESCOPO: lógica, schema, rules, outras telas, dependências. Lint, typecheck e testes
verdes. Bloqueio persistente após duas tentativas: pare e reporte.
```
