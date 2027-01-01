# caixas-lesao-medo.spec.md

> Task solta do `frontend-v5`, pedida pelo autor em 01/01/2027. Está esperando a escolha do desenho.

## Objetivo

Melhorar as janelas "Adicionar lesão" e "Adicionar Medo ou Trauma" da ficha da 5.0.0.

## Entregáveis

1. [PROPOSTA] Três desenhos em [mockup/](caixas-lesao-medo/mockup/index.html), cada um com as duas janelas,
   no PC e no celular: **A** (tudo à vista em botões), **B** (a janela é uma frase) e **C** (laudo com carimbo).
2. Depois da escolha, aplicar o desenho em `frontend-v5`, nos componentes `lesoes` e `sanidade`.

## Critérios de Aceite

1. O autor escolhe um desenho antes de o site mudar.
2. Testes, lint e build do `frontend-v5` sem erro, e conferência visual em `1920×1080` e `360×800`.
3. Os dados gravados continuam os mesmos: nenhum campo novo.

## Fora de Escopo

- A lista de lesões e a de Medos e Traumas, a janela de Prótese e a de mudar um Medo já salvo.
- Regra do jogo, `shared/`, API e banco.

## Dependências

Nenhuma. Os textos e números dos desenhos vêm de `docs/core/sistema-v5.0.0.md` (Lesões e Sanidade).

## Fecho (01/01/2027)

- Desenho A nas duas janelas, com `app-opcao` (sem mudar o primitivo) no lugar das listas que abriam. A janela de
  mudar um Medo já salvo ficou como era.
- Análogo: os cartões de opção da Gestão (`app-opcao`, formato `cartao`) dentro do `app-modal` da ficha.
- Testes do `frontend-v5` (1924) e build passaram; lint sem erro. O build mantém o aviso de orçamento do pacote inicial.
- Ao vivo em `1920×1080` e `360×800`, numa ficha de teste e sem gravar: sem corte nem rolagem dentro das duas
  janelas, cartões com 44px ou mais, sem erro no console. Tema claro não conferido.
