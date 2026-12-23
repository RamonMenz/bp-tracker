# Prompt Y3 — "O Aferi em linguagem simples": resumo para leitores e glossário

Destinatário: sessão nova do **Claude Code na nuvem** (Opus 5.5 ou Sonnet 5.5, esforço high), a partir de `staging`. Registro de 23/12/2026; pensado para rodar sem acompanhamento: só PR, sem merge. Atende à crítica da avaliação (relatório técnico demais; E-114, Q-051).

```
Trabalhe de forma autônoma até o fim: não pare para perguntar. Repo RamonMenz/bp-tracker. Leia
docs/pos-disciplina-2026-12.md (seção 3, lições para o TCC), docs/relatorio/README.md, os capítulos de
docs/relatorio/ e, só para conferir fatos, docs/relatorio/decisoes-e-evidencias.md. git fetch; branch
docs/aferi-para-leitores a partir de origin/staging. AUTORIZAÇÃO: commits, push da branch e PR para
staging com dois arquivos novos; NÃO merge.
Escreva, em português do Brasil e para um leitor que não é da área (por exemplo, uma banca de TCC ou um
médico):
1. docs/aferi-em-linguagem-simples.md: até 4 páginas. O problema; o que o Aferi faz; o que foi
   construído no semestre (registro manual, PDF, voz, fotografia experimental); o que funcionou, o que
   não funcionou e por quê, com os números principais explicados em palavras (por exemplo, "em 93
   leituras de campo, 1 número veio errado; por isso a fotografia ainda não é considerada segura");
   como a privacidade foi tratada; o que vem depois. Frases curtas, uma ideia por parágrafo, nenhum
   código interno (sem D-xxx, E-xxx, P0xx, nomes de arquivo ou commits no corpo). Cada número precisa
   bater com o registro; não invente nada e não chame de "validado" o que o registro não chama.
2. docs/glossario.md: os termos técnicos usados no relatório e no código que um leitor leigo não
   conhece (por exemplo, OCR, sete segmentos, flag, Firestore, rules, reconhecimento local, consenso de
   hipóteses, APK, LGPD, WCAG), cada um em uma ou duas frases simples, em ordem alfabética.
No PR, liste as fontes no registro de cada número usado. NÃO edite o relatório entregue, o ledger nem o
tasks.md.
```
