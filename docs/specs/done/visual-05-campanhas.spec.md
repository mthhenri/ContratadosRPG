# visual-05-campanhas.spec.md

> Parte 5 de [visual-site-v5](../backlog/visual-site-v5.spec.md). Depende das partes 1 a 4. A referência é a
> cópia (`js/telas/campanha.js` e a lista em `inicio.js`), em `docs/design/examples/site-v5/copia/`.

## Objetivo

Vestir a lista de campanhas e a página de uma campanha, do Mestre, do jogador e de quem assiste, com o visual
aprovado, sem perder nada do que fazem.

## Entregáveis

Três cortes, cada um com comparação e commit próprios, nesta ordem.

### 5a. Lista

1. Título em estêncil, com a frase de quantas você mestra e em quantas joga.
2. Entrar por código e "Criar campanha" ao lado do título; no celular, no fim da lista.
3. Um cartão por campanha: o seu papel, há quanto tempo mudou, nome, missão, membros e fichas,
   "Abrir campanha" e, para o Mestre, o convite com o copiar.

### 5b. A campanha do Mestre

1. Selo, nome, situação (na base ou em missão) e missão no topo.
2. Partes em forma de pasta.
3. A parte Mesa reúne a cena no ar, o esquadrão e as rolagens sem trocar de tela.
4. O convite só aparece para o Mestre.

### 5c. Jogador, quem assiste e prévia

1. A mesma página pelos olhos do jogador, com a ficha dele em destaque.
2. Espectador e "ver como o jogador" usam as mesmas peças, com a faixa que diz o que se está vendo.

## Critérios de Aceite

- Nada que a lista e a página da campanha fazem hoje se perde.
- Conferido em `1920×1080`, `1366×700` e `360×800`, nos dois temas, ao lado da cópia.
- O convite não aparece para jogador nem para espectador.
- Sem rolagem lateral e sem rolagem dupla.

## Fora de Escopo

- API, banco, motores, regras e automação que o site não tem.
- A tela de combate e a de cenas (parte 6).
- Quadro, Calendário, Biblioteca e Caderno por dentro (parte 8).

## Dependências

[visual-04-fichas](../done/visual-04-fichas.spec.md).

## Perguntar ao autor

Uma de cada vez, quando o corte chegar.

- [DECIDIDO pelo autor] 5a: os quatro números do alto da lista viram a frase embaixo do título, como na cópia; o
  alerta de ficha em estado crítico continua no cartão da campanha.
- [DECIDIDO pelo autor] 5a: a lista da API não traz a cena no ar, então o cartão fica sem ela e sem "Ir para o
  combate". Pendente para quando a API puder mudar.
- [DECIDIDO pelo autor] 5b: a coluna de ações sai, como na cópia. Os lugares ficam na barra lateral, e o resto
  vai para o menu ao lado do nome e para as partes.
- [DECIDIDO pelo autor] 5b: "Criaturas e NPCs", "Inventário" e a chave "Na base / Em missão" ficam de fora; o selo
  entra. Na cópia ele é o emblema da marca, apagado, atrás do nome. Pendentes para quando o site as tiver.
- [DECIDIDO pelo autor] 5c: a ficha do jogador aparece na página como resumo, e "Abrir ficha" abre a janela com a
  ficha inteira.
