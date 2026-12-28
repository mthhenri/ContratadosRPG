# m13-05-formato-e-gravacao.spec.md

> Task 5 do milestone [`m13-site-v5-e-ficha.spec.md`](../backlog/m13-site-v5-e-ficha.spec.md), passo 25 do plano.

## Objetivo

Um tester cria uma ficha 5.0.0 e a muda aos pedaços. Duas pessoas ao mesmo tempo não apagam o trabalho uma da outra,
cada mudança fica registrada e a ficha volta a um ponto anterior.

## Vocabulário

- **Parte:** um pedaço da ficha com endereço, como `estado.vidaAtual` ou `escolhas.itens`.
- **Mudança:** uma operação numa parte. **Revisão:** as mudanças de uma gravação, com número de ordem.

## Entregáveis

1. **O formato** (`shared/src/motores/v5/gravacao/`): `escolhas`, `estado`, `ajustes` e `textos`. Cada item, habilidade,
   fragmento, condição, lesão e afins tem código próprio. Nenhum total é guardado. Habilidade e item inventados levam
   o texto, os números e os bônus na própria ficha, em `personalizado`.
2. **Conferência do formato.** Campo desconhecido, código fora das listas do motor, texto longo demais ou número fora
   do intervalo são recusados, com o endereço do problema. Regra de jogo não é conferida: a ficha avisa, não proíbe.
3. **As mudanças**, em funções puras que o site e a API usam:

   | Operação | O que faz |
   | --- | --- |
   | `DEFINIR` | troca o valor de uma parte |
   | `SOMAR` | soma uma diferença a um número: "tirou 12". Vida e Energia partem do valor em jogo e respeitam a máxima |
   | `POR`, `ALTERAR`, `TIRAR`, `ORDENAR` | mexem em um elemento de uma lista, pelo código dele |

4. **A gravação na API** (`backend/src/modules/ficha-agente/`): criar, abrir, mudar, listar as revisões que faltam, ler
   o histórico e voltar a uma revisão. A ficha é travada no banco enquanto a mudança é aplicada, e a resposta traz o
   que mudou desde a revisão de quem pediu, com o resumo calculado.
5. **O registro** (migration `0050`): tabela `ficha_mudanca`, com quem mudou, quando, as mudanças e como desfazê-las. O
   código da gravação é único por ficha: o mesmo envio repetido não conta duas vezes.
6. **Voltar a um ponto anterior** é uma revisão nova, feita com as diferenças entre a ficha de hoje e a daquele ponto.
   Nada some do registro, e voltar também pode ser desfeito.
7. **O ajuste** tem um por número. O autor e a data são postos pela API, e o que o navegador mandar neles é ignorado.
8. **As rotas da 4.1.4 recusam a ficha 5.0.0** com aviso, em vez de entregar um formato que a tela não entende.

## Critérios de Aceite

1. As 24 fichas de prova, guardadas no formato e lidas de volta, dão os 1.406 números.
2. Dois golpes ao mesmo tempo, no banco real, descontam os dois. Mudanças em partes diferentes ficam as duas.
3. O mesmo envio repetido, até ao mesmo tempo, vale uma vez.
4. Para qualquer sequência sorteada de mudanças, voltar a cada revisão devolve a ficha idêntica à daquele ponto.
5. Mudar classe, Nível, item ou condição não apaga ajuste.
6. Mudar a Vida manda e recebe menos de 1 KB.
7. Quem só visualiza não recebe `textos.historia` nem `textos.anotacoes`, nem em revisão, e não vê o histórico.
8. Jogador comum é recusado em todas as rotas. Tester não mexe na ficha de outro.
9. A migration sobe, desce e sobe. A 4.1.4 responde igual.

## Fora de Escopo

- Avisos em tempo real, fila sem conexão e telas (m13-06 em diante).
- Avisos de limite de habilidades, peso e pontos (cada tela traz os seus).
- Ficha 5.0.0 em campanha (M15).

## Decisões de implementação

- **O resumo das listas não é guardado.** O pedaço aprovado previa uma cópia refeita a cada gravação. Desde a m13-03 a
  API calcula o resumo na leitura, e ele nunca fica velho, nem quando uma conta do motor é corrigida.
- **O registro guarda como desfazer**, e não uma cópia da ficha por mudança, que teria de 14 a 22 KB cada.
- **Os contratos ficam em `motores/v5`**, com as listas da 5.0.0, porque a trava de lint impede `shared/src/dtos` de
  importá-las.

## Dependências

- [`m13-03`](m13-03-trava-de-tester.spec.md) e [`m12-15`](m12-15-conferencia-geral.spec.md).

## Riscos e Mitigação

| Risco | Como evitar |
| --- | --- |
| O formato crescer nas próximas tarefas e quebrar ficha antiga | Parte ausente recebe o valor de uma ficha vazia ao ser lida |
| Mudança em elemento que outra pessoa tirou | Ela não vale, e quem mandou recebe o aviso |
| Site e API com versões diferentes calcularem diferente | A resposta traz o resumo da API, e o site compara |
