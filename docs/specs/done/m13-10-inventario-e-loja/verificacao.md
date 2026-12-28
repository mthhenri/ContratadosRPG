# Verificação — m13-10, inventário e loja

> 2026-12-28, no ambiente da [m12-03](../m12-03-ambiente-de-teste/verificacao.md). Só banco local.

## Na tela, com a API de verdade

Um roteiro fez o caminho inteiro e apagou a ficha que criou.

| Situação | Resultado |
| --- | --- |
| Comprar Pistola, 9mm duas vezes, Colete e Mochila | o dinheiro cai de 4.200 para 2.700, a munição junta na mesma linha e entra na Pistola, e o resto já vai vestido |
| Pôr Potência, que começa em 2 | o botão pula do 0 ao 2 e volta do 2 ao 0; avisa que passa da Patente e deixa aplicar |
| Potência e Akimbo juntos | custa D$ 1.250, e a conta abre por cima da janela |
| Gastar munição num par | saem 2 cenas por toque, e a unidade que acaba passa o resto para a outra |
| Duas telas mexendo em dois itens ao mesmo tempo | as duas mudanças ficam, e as telas terminam iguais |
| Vender numa tela o item aberto na outra | a janela da outra fecha sozinha |
| Usar um item só pelo teclado | funciona |
| Quem só visualiza | vê tudo, abre as contas e não tem o que tocar |

## Comparação com o análogo

Análogos: a aba Inventário e a janela "Adicionar itens" da 4.1.4, na aplicação. Mesma barra fina de peso, o botão
vermelho da loja e o de item próprio, linha com categoria pequena, nome, números e ações à direita, "2 de 3 cenas" com
o botão de gastar e preço em amarelo. Mudou de propósito: os itens se separam entre em uso e guardados, os números
abrem a conta, e as categorias da loja são um seletor. Vistos 1920×1080, 1366×768, 960×1080 e 360×800, sem rolagem para
o lado. No celular os botões têm 44 px. Os campos de texto têm 42 px, que é a altura do campo do site.

Corrigido ao olhar: buracos entre cartões de alturas diferentes, a janela de modificar comprida demais, com o preço
fora da tela, e o nome do livro no título em vez do apelido.

## Testes

- `shared`: 2.488 de 2.488. Site novo: 928 de 928. API: 1.706 passaram; 122 pedem banco e ficam de fora.
- `motores/v5/textos` compara o texto de cada item e de cada modificação com `docs/core/sistema-v5.0.0.md`.
- `calcularNumerosItem` responde para os itens todos, dentro e fora da ficha.
- A loja inteira abre em cerca de 0,2 s.
- O site da 4.1.4 não mudou nenhum arquivo, e a suíte dele não rodou de novo.

## O que fica para depois

- Item Forjado: m13-11.
- Rolar ataque e cura, o efeito de um item tomado, montar um Explosivo e o teste de Reparo: m13-12.
- O equipamento inicial guiado: m13-13.
