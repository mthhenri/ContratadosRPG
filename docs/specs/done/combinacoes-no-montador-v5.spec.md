# combinacoes-no-montador-v5.spec.md

> Task solta da ficha 5.0.0, pedida em 2027-01-01: montar a combinação num formulário dentro do cartão ficou
> estranho; era para ser pelo montador de rolagem.

## Objetivo

A combinação salva é montada dentro do montador de rolagem, passo a passo.

## Entregáveis

1. A forma **B, coluna de passos**, do [desenho](combinacoes-no-montador-v5/mockup/index.html), escolhida pelo autor.
2. Habilidades escolhidas em **todo** tipo de passo (teste de atributo, ataque e dados livres), como o autor
   pediu em 2027-01-01, e não só no ataque.

## Critérios de Aceite

- "Nova combinação" e "Editar", nos cartões Combinações e Ataques, abrem a janela do montador; o formulário
  dentro do cartão sai.
- À esquerda, o nome e a lista numerada dos passos, com subir, descer e tirar, e "+ Passo" (até 10). À direita,
  o tipo do passo, o visor e o editor do passo escolhido. No telefone, a lista vai para cima.
- Teste: atributo, dados a mais ou a menos, bônus fixo, DT, habilidades.
- Ataque: arma da mochila, habilidades, dados a mais ou a menos.
- Dados livres: os controles do montador e habilidades. Nela a habilidade só gasta a Energia.
- Habilidade: o passo de usar uma sozinha, como já existia.
- "Testar passo" rola sem gastar nada. "Guardar combinação" exige nome e fórmulas que se leem.
- Rodar o passo no cartão entra com as habilidades guardadas, cobra por elas e mostra o resultado ali.
- O montador aberto sozinho continua como é.
- Conferido em 1920×1080, 1366×768, 960×1080 e 360×800.

## Relatório (2027-01-01)

Todos os critérios acima atendidos.

- **Verificado:** testes do site (1937), das regras (3366) e da API (1731); build e lint do site; no site rodando,
  em 360×800, 960×1080, 1366×768 e 1920×1080: montar teste, ataque e rolagem com habilidade, testar, guardar,
  recarregar, rodar o passo, reabrir para editar; sem rolagem para o lado. Antes do commit, a janela e o "+ Combo" foram
  conferidos de novo, também em 1920×890. Capturas em `.artifacts/combinacoes-no-montador-v5/`, fora do Git.
- **Diferente do desenho:** os botões de subir, descer e tirar ficam embaixo do nome do passo, e não ao lado, para o
  nome ter a largura da coluna; o teste e a rolagem seguem com o nome opcional, que já existia; os dados livres usam
  os controles do montador de verdade (peças, tipos de dano, contas), mais ricos que os do desenho.
- **Não conferido:** tema claro; a janela com habilidade de contador (Esforço Extra, Musculatura) na tela.

## Fora de Escopo

- O visual do cartão das combinações já prontas, que o autor aprovou.
- O site da 4.1.4 e o motor de rolagem.

## Dependências

- [combinacoes-v5](../done/combinacoes-v5.spec.md).
