# m12-07-api-com-dois-motores.spec.md

> **[APROVADO em 27/12/2026, concluído em 28/12/2026]** [Verificação](m12-07-api-com-dois-motores/verificacao.md). Task 7/15 do milestone
> [`m12-motores-e-contas.spec.md`](../backlog/m12-motores-e-contas.spec.md), passos 7 e 8 do plano.

## Objetivo

A API calcula cada ficha, combate e cena com as contas da versão marcada, e recusa misturar versões. Com
o site de hoje, tudo continua igual.

## Entregáveis

1. **O site informa a versão** no cabeçalho HTTP `X-Motor-Regras`, com `V4` ou `V5`. Sem cabeçalho, o
   pedido vale como `V4`, fixo no código. Valor desconhecido é recusado com aviso. O site atual não muda
   e não manda nada.
2. **Cinco arquivos usam o motor da marca**, pelo seletor, e deixam de importar as contas da 4.1.4:
   `ficha.service.ts`, `ficha-npc-validacao.util.ts`, `encontro-combatente.mapper.ts`,
   `encontro.service.ts` e `cena.service.ts`. Vale a marca da ficha para a ficha e para o combatente, e a
   da campanha para rodada, condições, cena e médias.
3. **Recusas**, sempre depois da conferência de permissão, para não contar nada a quem não pode ver:
   - criar, salvar, duplicar, excluir, trocar imagem, Vida, Energia ou item, e mover ficha por um site de
     outra versão;
   - criar ficha em campanha de outra versão, ou movê-la para lá;
   - importar arquivo de outra versão;
   - criar campanha ou ficha 5.0.0, de qualquer pessoa, até a M13.
4. O aviso diz a versão da ficha ou da campanha e o que fazer.
5. A documentação OpenAPI mostra o cabeçalho.

Ler continua permitido pelos dois lados, e a resposta traz a marca. O que cada site mostra de uma ficha da
outra versão é da M13.

## Critérios de Aceite

1. Os testes atuais da API passam sem mudar nenhum valor esperado das contas.
2. Nenhum arquivo dos cinco importa `shared/regras`, e um teste cobra isso.
3. Com a API real: cada recusa do item 3 acontece com aviso claro, e a mesma operação sem o cabeçalho
   funciona. Uma ficha marcada `V5` direto no banco de teste é usada para as recusas do outro lado.
4. O site aberto, com jogador e mestre, faz o mesmo roteiro da m12-03 e da m12-04, com as mesmas telas.
5. Testes, lint e builds dos três pacotes.

## Fora de Escopo

- Calcular qualquer coisa da 5.0.0 e liberar a criação.
- Recusar edição da campanha, do inventário do esquadrão ou do Caderno por site da outra versão. É da
  M15, que trata de campanhas 5.0.0.
- Formato da ficha 5.0.0 e o recorte da lista para ela. São da M13.
- Qualquer mudança no site atual.

## Dependências

- [`m12-06-marca-no-banco`](../done/m12-06-marca-no-banco.spec.md).

## Riscos e Mitigação

| Risco | Como evitar |
| --- | --- |
| Uma conta da 4.1.4 mudar na troca | O motor V4 aponta para as mesmas funções, e os testes atuais não mudam |
| Um pedido do site atual ser recusado | Sem cabeçalho é `V4`, e o site é usado de verdade no fim |
| O aviso revelar uma ficha a quem não pode ver | A permissão é conferida antes da versão |
