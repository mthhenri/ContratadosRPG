# combinacoes-v5.spec.md

> Task solta da ficha 5.0.0, pedida em 2027-01-01: as combinações salvas guardavam só um nome e uma fórmula, sem
> encadear nem incluir ataques.

## Objetivo

Uma combinação salva é uma sequência de passos: ataque, teste, rolagem ou habilidade.

## Entregáveis

1. A forma **A, passos à vista**, escolhida pelo autor no [desenho](combinacoes-v5/mockup/index.html): os passos
   empilhados no cartão, o resultado de cada um ali mesmo e a edição no próprio cartão.
2. O dado com os passos em `escolhas.combinacoes`, juntando `rolagensSalvas` e os `combos` de ataque.

## Critérios de Aceite

- Cada passo rola sozinho, quantas vezes quiser, e "Recomeçar" limpa os resultados.
- O ataque usa a arma ou o soco, com as habilidades dele; o teste abre a janela de teste; a rolagem sai da fórmula,
  escrita ou montada no montador; a habilidade só gasta a Energia.
- As combinações com ataque aparecem também no cartão Ataques.
- Nada do que já estava salvo se perde: as listas antigas são lidas como estão e passam para o formato novo na
  primeira mudança.

## Fora de Escopo

- Motor de rolagem e site da 4.1.4.
- Crítico do teste passando ao dano, ataque errado parando a sequência e total por tipo somando os passos.

## Dependências

- [montador-rolagem-v5-melhorias](montador-rolagem-v5-melhorias.spec.md).
