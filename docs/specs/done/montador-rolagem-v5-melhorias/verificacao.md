# Verificação — montador em Fita (2027-01-01)

**Referência:** opção A do [desenho](mockup/index.html), com os primitivos de `shared/ui` já usados pelo montador.

## Comandos

- `npm run build --workspace=frontend-v5`: passou.
- `NODE_OPTIONS=--no-experimental-webstorage npm run test --workspace=frontend-v5`: 231 arquivos, 1904 testes.
- `eslint` nas pastas do montador: sem erros.
- `npm run repo:verificar`: passou na árvore local, que tem também mudanças de outras sessões.

## Na tela

Aplicação real, ficha de teste, em 1366×768, 360×800, 960×1080, 1920×1080 e 1920×890. Estados: vazio, dano,
subtipo, atributo escolhido, rolado, conta, linha do nome, fita cheia, texto, fórmula inválida, teste, livre, e
combinação nova e aberta da lista.

- Sem erro no console e sem rolagem horizontal da página.
- 1366×768: bandeja e rodapé presos; a peça escolhida, com subtipo e "dados que ficam", aparece inteira.
- 360×800: nenhum botão abaixo de 40 px; a gaveta rola por dentro e o Teste rola 57 px.

Os últimos ajustes (letra da fita e atributo preenchido) foram revistos em 1366×768 e 960×1080.

## O que difere do desenho

- O texto da fórmula continua acessível pelo lápis ao lado da fita.
- "Repetir" fica na bandeja; no telefone, no fim da gaveta.
- No telefone, "+ Atributo" ocupa a vaga ao lado do d20 e "Remover" vira só a lixeira.

Não conferido: o tema claro e a janela redimensionada à mão.
