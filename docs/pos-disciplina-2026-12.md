# Aferi depois da disciplina — avaliação, lições para o TCC e próximos passos

Registro de 21/12/2026, feito a pedido do autor. Complementa as entradas E-114 a E-115, D-044 e D-045 e
as pendências Q-050 e Q-051 do [registro de decisões e evidências](relatorio/decisoes-e-evidencias.md).
As falas da orientadora estão **parafraseadas** a partir do relato do autor; não são citações.

## 1. A avaliação

- **Nota:** 8 de 10 na entrega de 01/12/2026 (código `1ad16dd`, relatório técnico final e pitch narrado).
- **Comentários na plataforma:** a apresentação não teria narração; o relatório está muito técnico e de
  difícil leitura.
- **Conversa posterior:** a orientadora reconheceu que a entrega trazia o vídeo narrado (link do YouTube),
  mas manteve a nota. Sobre o relatório, disse que estava técnico demais até para um TCC e que termos
  técnicos devem ser explicados ao leitor.

## 2. Leitura do assistente

- **Narração:** o fato estava a favor do autor, e a própria orientadora reconheceu o vídeo. Manter a nota
  é prerrogativa dela; depois de uma conversa, não vale insistir. A lição prática é **tornar óbvio o que
  foi pedido**: link do vídeo na primeira linha da entrega e no primeiro slide, com um nome como
  "Apresentação narrada (vídeo)".
- **Relatório técnico demais:** a crítica é justa, e parte dela é do método de redação usado com o
  assistente. O relatório foi escrito para a **rastreabilidade** (códigos D-, E-, Q- e P0xx no meio do
  texto, termos como flag, rules, consenso de hipóteses e H-seg, cerca de 80 páginas de evidência). Isso
  protegeu a honestidade dos resultados, mas cansa quem lê de fora. "Formato livre, quanto mais completo
  melhor" não significa "mais denso": completo para o leitor é explicar bem, não registrar tudo no corpo.

## 3. Lições para o TCC (escrever para o leitor)

1. **Resumo em linguagem simples** no começo: problema, o que foi feito, o que deu certo, o que não deu.
2. **Termos técnicos explicados** na primeira vez que aparecem, mais um **glossário**.
3. **Corpo do texto conta a história**; códigos do registro, tabelas de evidência, commits e detalhes
   de engenharia vão para **apêndices**.
4. **Uma ideia por parágrafo**, frases curtas, menos siglas; figuras e tabelas só quando ajudam a
   entender.
5. **Manter o rigor sem expor a maquinaria:** o registro continua no repositório, e o texto cita só o que
   o leitor precisa para confiar no resultado.
6. **Pesquisa com pessoas:** testes de usabilidade com participantes, sobretudo idosos, e com dados de
   saúde costumam exigir aprovação de um **comitê de ética em pesquisa (CEP)**. Planejar cedo, porque leva
   tempo.

## 4. Próximos passos do Aferi (decisões do autor em 21/12/2026)

| Ordem | Frente | Situação |
|---|---|---|
| 1 | **Arrumação rápida:** arquivar a entrega em `docs/entrega/` (Q-050), levar a documentação da `staging` para a `main`, apagar branches já mescladas | Em andamento |
| 2 | **Exclusão de conta sem Functions** (E-101): o app diz que apagou as medições, mas sem o gatilho do servidor os dados ficam; dado de saúde, LGPD | Próxima prioridade |
| 3 | **Lembretes:** no Android já existe agendamento **local** no aparelho, que não depende do servidor (E-115), mas não foi verificado em aparelho; na Web, os lembretes dependem de push pelo servidor, que não está implantado | Depois da exclusão |
| — | **Flags de homologação** (fotografia e voz) seguem ligadas: o autor é o único usuário (D-044) | Decidido |

Depois disso, o caminho para o TCC: validar a fotografia com fotos novas e uma rodada pré-registrada com a
luz de apoio; mais aparelhos e TalkBack; planejar testes com pessoas (CEP); escrever desde o início "para
o leitor".

## 5. Uso do Codex antes do fim da assinatura

Prompts prontos em [docs/prompts](prompts/) (`x1` a `x4`), pensados para rodar em paralelo com pouca
sobreposição de arquivos; o assistente principal revisa cada PR antes do merge:

| Ordem | Prompt | Frente | Situação em 21/12 |
|---|---|---|---|
| 1 | [X1](prompts/x1-exclusao-de-conta.md) | Exclusão de conta sem Functions | Mesclado (#141) |
| 1 | [X3](prompts/x3-divergencias-ux.md) | Divergências de mensagens e UX da voz e da fotografia | Mesclado (#140) |
| 2 | [X5](prompts/x5-crashlytics-handlers.md) | Handlers globais do Crashlytics (Q-022) | Mesclado (#144) |
| 2 | [X6](prompts/x6-offline-pendente.md) | Offline: salvar sem travar e medição pendente visível (M4, E-094) | Mesclado (#145) |
| 3 | [X1-R](prompts/x1r-revisao-adversarial-x1.md) | Revisão adversarial da exclusão de conta | Mesclado (#147); mudou as rules |
| 3 | [X2](prompts/x2-lembretes.md) | Lembretes: Android local verificável e Web honesta; cancelar notificações na exclusão | Mesclado (#146) |
| 4 | [X4](prompts/x4-tipografia-m5.md) | Rótulos de 13 px (M5) e textos de documentação | Em execução no Codex |

Depois do X4: publicar as rules do #147 (Q-052), release `staging` → `main`, APK novo e roteiro em aparelho (Q-053). Registro completo em E-117 a E-123.
