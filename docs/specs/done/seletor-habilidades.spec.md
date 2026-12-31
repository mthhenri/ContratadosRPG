# seletor-habilidades.spec.md

> Ajuste do seletor de habilidades do `frontend-v5`. Mockup aprovado pelo autor em 31/12/2026; concluído; o autor viu no site e mandou fechar em 31/12/2026.

## Objetivo

Deixar fácil achar e escolher uma habilidade. Hoje a janela abre em "Todas as listas", em várias colunas e
com o texto de todas à mostra.

## Proposta (aprovada)

- Janela com a cara do site: concreto, faixa de perigo, título em estêncil e placas de canto cortado.
  Segunda versão, depois de o autor achar a primeira simples e genérica.
- A faixa é preta com a cor da ficha.
- Sem linha de retrato e nome (pedido do autor depois de ver no site). Aberta por um Nível, uma frase diz a regra
  inteira daquele Nível, que não muda conforme se escolhe; aberta por "+ Do livro", não há frase.
- Aba "De fora", quando a ficha alcança listas de outra classe ou arquétipo: fica fora das abas próprias.
- Primeira aba "Todas", com ícone de lista: todas as habilidades, separadas por lista e em ordem
  alfabética dentro de cada uma. Depois a classe, o arquétipo e as Gerais, também em ordem alfabética.
- Um cartão por habilidade: marcar e desmarcar, custo, texto (tocar abre inteiro), tipo e Nível em que entra.
- "Na ficha" ao lado no computador (no celular, num botão ao pé), com tirar em cada linha.
- A busca vale só dentro da aba aberta, e cada aba guarda a sua. Na "Todas", procura em tudo.
- A escolha por Nível mostra o que aquele Nível aceita. Quando não há mais vaga, o que sobra fica travado com o aviso
  "Não cabe mais neste Nível". A janela só fecha no "Pronto" ou no X (pedido do autor).

## Material

- [Mockup](seletor-habilidades/mockup/) (computador e celular).

## O que mudou em peças usadas por outras telas

- `app-modal` ganhou `forma="pasta"` (padrão continua `janela`) e a variável `--faixa-cor`.
- `app-icone` ganhou `lista`.

## Verificação

- Testes do `shared` (3327) e do `frontend-v5` (1846) aprovados; lint sem erros. Os testes do `frontend-v5` pedem
  `NODE_OPTIONS=--no-experimental-webstorage` no Node 26.
- No app, com ficha de teste, em 1920×1080 e 360×800: abas, "De fora", busca vazia, marcar, tirar, "Ver ficha",
  frase por Nível e faixa numa ficha verde. Sem erro no console. Não conferido em Firefox e Edge.

## Fora de Escopo

- Regras, motores, API e a janela de outras listas do site.
