# m12-05-seletor.spec.md

> **[APROVADO e concluído em 27/12/2026]** [Verificação](m12-05-seletor/verificacao.md). Task 5/15 do milestone
> [`m12-motores-e-contas.spec.md`](../backlog/m12-motores-e-contas.spec.md), passo 5 do plano. O autor
> aprovou de uma vez as tarefas m12-05 a m12-07.

## Objetivo

Criar o arquivo que entrega as contas certas para a versão pedida, `V4` (4.1.4) ou `V5` (5.0.0). A API
passa a usá-lo na m12-07. Aqui nada muda para quem usa o site.

## Entregáveis

1. **`TipoMotorEnum`** em `shared/src/enums`, com `V4` e `V5`.
2. **`shared/src/motores/motor.ts`**, o seletor. `obterMotor(codigo)` devolve um motor com:
   - `codigo` e `versaoRegras` (`4.1.4` ou `5.0.0`), para os avisos;
   - `ficha`, `combate` e `cena`: as funções das contas que a API usa hoje, com as mesmas entradas e
     saídas. A V4 aponta para as funções que já existem; nenhuma conta é copiada ou refeita;
   - `resumirFicha`: nome, Nível, Vida, Energia e Defesa de agente, criatura e NPC, com os bônus de
     equipamento e porte que a lista e o combate já mostram.
3. **Código desconhecido é erro**, inclusive vazio. O seletor nunca devolve a 4.1.4 por descuido.
4. **A V5 existe e avisa que ainda não calcula.** Cada função dela lança `MotorSemContaErro`, com a
   versão e o nome da conta. A m12-09 em diante troca função por função.
5. **Só a API usa o seletor.** Ele sai do pacote por `@contratados-rpg/shared/motores/motor` e não entra
   em `shared/src/index.ts`. No `shared`, a trava da m12-04 já barra. No site atual, o lint recusa
   qualquer importação de `shared/motores/*`, para o navegador não carregar as duas regras.

## Critérios de Aceite

1. Cada função da V4 no seletor é a mesma função de `motores/v4`, conferida por identidade.
2. `resumirFicha` dá os mesmos números que a lista e o combate mostram hoje, nos três tipos de ficha.
3. `obterMotor` recusa código desconhecido, vazio, minúsculo e nome herdado de objeto.
4. Toda função da V5 lança `MotorSemContaErro`.
5. O lint do site recusa um arquivo provisório que importa o seletor, e passa sem ele.
6. Testes, lint e build do `shared`; build e lint do site.

## Fora de Escopo

- Trocar as importações da API. É da m12-07.
- Qualquer conta da 5.0.0. Começa na m12-09, que também fecha os formatos de entrada da V5.
- Mudar conta, tela, serviço ou teste da 4.1.4.

## Dependências

- [`m12-04-mover-as-contas`](../done/m12-04-mover-as-contas.spec.md).
