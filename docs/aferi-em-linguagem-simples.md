# O Aferi em linguagem simples

*Texto para quem não é da área de computação. Situação em 23 de dezembro de 2026. Os termos técnicos estão explicados no [glossário](glossario.md).*

## Em poucas palavras

O Aferi é um aplicativo para anotar a pressão arterial medida em casa. Funciona no celular Android e no navegador de internet.

No segundo semestre de 2026, o projeto tentou facilitar essa anotação de duas formas: falando os números ou fotografando o visor do aparelho de pressão. Também criou um relatório em PDF para levar à consulta.

O relatório em PDF é a parte mais madura. A voz funciona, mas ainda falha em frases curtas no celular. A fotografia não atingiu o nível de segurança exigido e continua experimental.

## O problema

Acompanhar a pressão em casa depende de duas coisas: medir com regularidade e anotar o número certo.

Digitar os números dá trabalho e abre espaço para erro. Para quem enxerga pouco, tem tremor ou artrite, pode ser uma barreira.

Há ainda a hora da consulta. O aplicativo já exportava uma planilha simples, mas esse formato é pouco prático para mostrar ao médico.

## O que o Aferi faz

A pessoa mede a pressão no próprio aparelho, abre o Aferi e registra três números: a pressão máxima (sistólica), a mínima (diastólica) e, se quiser, o pulso. O aplicativo guarda o histórico e mostra um gráfico.

O Aferi registra e organiza. Ele não faz diagnóstico, não indica tratamento e não substitui o médico.

## O que foi construído no semestre

**Registro manual.** Já existia antes do semestre e foi mantido. É o caminho principal e continua disponível quando a voz ou a fotografia falham.

**Relatório em PDF.** A pessoa escolhe um período e recebe um documento com médias, gráfico e tabela.

**Registro por voz.** A pessoa diz, por exemplo, "doze por oito", e o aplicativo entende 120 por 80. Os números aparecem na tela para conferência.

**Registro por fotografia, experimental.** A pessoa fotografa o visor e o aplicativo tenta ler os números. Existe apenas na versão para navegador.

Uma regra vale para a voz e para a fotografia: nada é salvo sozinho. A pessoa confere, corrige se for preciso e só então confirma.

O código e os documentos foram produzidos, em sua maior parte, por assistentes de inteligência artificial, sob a direção do autor. O autor tomou as decisões e fez os testes nos aparelhos.

## O que funcionou, o que não funcionou e por quê

Quase todos os testes de uso foram feitos por uma só pessoa, o autor, com um celular e um computador. Eles mostram o que aconteceu naquelas condições. Não permitem dizer como o aplicativo se sairia com outras pessoas e outros aparelhos.

### Relatório em PDF: a parte mais madura

Na versão para navegador, o autor gerou o relatório com seu próprio histórico, de 53 registros. Conferiu os cinco primeiros e os cinco últimos, testou períodos diferentes e imprimiu em cores e em cinza. Os resultados bateram.

Por isso, o registro do projeto considera essa versão "validada pelo autor". É menos do que uma validação completa: falta, por exemplo, testar com um leitor de tela, o programa que lê a tela em voz alta para pessoas cegas.

No celular Android, o relatório foi usado pela primeira vez em 30 de novembro. Onze itens verificados se comportaram como esperado. O projeto trata isso como uma demonstração, não como uma validação.

### Voz: funciona, com falhas conhecidas

No primeiro teste com contagem, no celular, as frases curtas falharam em todas as 10 tentativas. As mesmas frases, quando terminavam com o pulso, deram certo nas 6 tentativas.

A causa provável é que o celular devolvia mais de uma versão escrita da mesma fala, e o aplicativo recusava tudo. A regra mudou: agora ele compara os números entendidos, e não a grafia.

Depois da mudança, o celular acertou de primeira 2 de 4 frases. No computador, foram 4 de 4. É pouco para calcular uma taxa de acerto, e a comparação não é justa, porque os microfones e os programas são diferentes.

Nas frases confusas usadas no teste, o aplicativo deixou os números em branco ou impediu a confirmação. Cancelar ou interromper a fala não salvou nada.

No navegador do celular testado, a voz não funciona. Esse navegador informou que não consegue reconhecer português no próprio aparelho. O projeto preferiu aceitar esse limite a enviar a voz para um serviço na internet.

### Fotografia: ainda não é segura

Os números do visor são formados por pequenos traços, como num relógio digital. Os programas comuns de leitura de texto foram feitos para letras impressas e tiveram dificuldade com esses traços.

Isso apareceu num teste com 7 fotografias separadas para a avaliação. Havia 21 números para ler, e o programa comum não acertou nenhum.

O projeto então criou outro método, que verifica quais traços estão acesos. Nas mesmas 7 fotografias, ele acertou 16 dos 21 números e não mostrou nenhum errado. Os outros 5 ficaram em branco.

O passo seguinte foi testar uma versão ajustada desse método ao vivo. A regra foi escrita antes: um único número errado, mostrado como se estivesse certo, bastaria para reprovar.

Foram 31 tentativas com o visor ligado, cada uma com três números a ler: 93 no total. O aplicativo acertou 48, deixou 44 em branco e **errou 1**. Por isso, o resultado registrado foi "não funcionou", e a fotografia ainda não é considerada segura.

Um erro em 93 é cerca de 1%. Como o teste foi pequeno, a taxa real naquelas condições poderia ser bem menor ou chegar a perto de 6%. Um número errado no histórico pode confundir quem o lê, e uma pessoa com pressa pode confirmar sem conferir.

O número errado apareceu na tela para conferência e não foi salvo. A etapa de confirmação cumpriu seu papel.

A luz pesou no resultado. Com lâmpada, a máxima e a mínima saíram certas nas 6 tentativas. Perto da janela, isso ocorreu em 1 de 7, e foi ali, com reflexo no visor, que surgiu o erro.

Depois, o projeto acrescentou a opção de ligar a luz do celular. Em 5 fotografias, com 15 números, houve 12 acertos, nenhum erro e 3 em branco. É um bom sinal, mas o teste foi pequeno demais para provar a melhora.

### O que ficou faltando no estudo

O plano previa comparar formas diferentes de reconhecer imagem e voz com um conjunto maior de exemplos. Essa comparação não foi feita como planejada. Na fotografia, houve apenas a comparação pequena descrita acima.

Algumas etapas também terminaram depois do prazo. E as mudanças feitas após 6 de outubro, inclusive o novo método de leitura da fotografia, não foram submetidas à orientadora, por decisão do autor.

## Como a privacidade foi tratada

A pressão arterial é um dado de saúde, e a lei brasileira de proteção de dados exige cuidado especial com ele.

**As medições ficam na conta da pessoa.** Elas são guardadas num banco de dados na internet, com acesso por login. As regras do banco impedem que uma conta leia os dados de outra.

**Fotos e áudios não são guardados pelo aplicativo.** Ele foi projetado para usar a imagem ou a fala só durante a leitura, e para fazer essa leitura no próprio aparelho.

**Há um limite importante.** O projeto não verificou o que os serviços de voz do celular e do navegador fazem por dentro. Portanto, não pode garantir que eles não guardem nem enviem nada.

**As fotografias de estudo tiveram outro caminho.** O autor enviou 20 fotografias de visores ao assistente de inteligência artificial usado no desenvolvimento. Elas não foram publicadas com o código.

**Uma falha grave foi encontrada na exclusão de conta.** Na versão entregue em 1º de dezembro, o aplicativo dizia ter apagado as medições. A leitura do código mostrou que elas continuariam guardadas. O código foi corrigido em dezembro, mas ainda não há registro de teste dessa correção em uso real.

## O que vem depois

1. **Testar as correções de dezembro** em uso real, começando pela exclusão de conta e pelos lembretes no celular.
2. **Repetir o teste da fotografia** com imagens novas, com a luz de apoio e com a regra de aprovação escrita antes.
3. **Testar em mais aparelhos** e com leitor de tela.
4. **Planejar testes com outras pessoas**, sobretudo idosas. Esse tipo de pesquisa costuma exigir aprovação de um comitê de ética.

O autor pretende continuar o trabalho no TCC. Até lá, o registro manual segue como o caminho principal, e a fotografia segue como experimento.
