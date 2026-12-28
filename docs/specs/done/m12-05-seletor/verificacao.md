# Verificação — m12-05, seletor de motor

> 2026-12-27, no ambiente da [m12-03](../m12-03-ambiente-de-teste/verificacao.md).

## O que mudou

- `shared/src/motores/motor.ts`: `obterMotor("V4" | "V5")`, com as contas agrupadas em `ficha`, `combate` e
  `cena`, e `resumirFicha`. Sai do pacote só por `@contratados-rpg/shared/motores/motor`.
- `TipoMotorEnum` em `shared/src/enums` e os formatos do resumo em `ficha-resumo-motor.dtos.ts`.
- Lint do site: recusa importar `shared/motores/*`. É o único arquivo alterado em `frontend/`.

Nenhum arquivo da API usa o seletor ainda. Nenhuma conta foi copiada ou refeita.

## Provas

| Critério | Resultado |
| --- | --- |
| Funções da V4 são as mesmas de `motores/v4` | conferidas por identidade, uma a uma |
| Resumo de agente, criatura e NPC | mesmos números dos testes do combate, com porte e equipamento |
| Código desconhecido | recusados `""`, `v4`, `V6`, `4.1.4`, `constructor`, `__proto__`, `null` e `undefined` |
| V5 ainda sem contas | as 34 funções (33 contas e o resumo) lançam `MotorSemContaErro`, com o nome da conta |
| Trava do site | arquivo provisório com duas importações do seletor: dois erros. Foi apagado |
| `shared` | 1.443 de 1.443 testes: os 1.427 de antes e 16 novos. Lint sem erro, build ok |
| Site | lint sem erro e build ok |

## Decisões tomadas aqui

- **Os formatos de entrada são os da 4.1.4.** A V5 tem as mesmas funções só para o tipo fechar. Quando a
  ficha 5.0.0 ganhar o próprio formato, a m12-09 ajusta a interface.
- **Vazio é erro no seletor.** Quem lê um registro antigo sem marca resolve isso antes, no SQL (m12-06).
- O `typecheck` do `shared` já acusava três erros em `projetar-pecas-em-regras.spec.ts`, antes desta tarefa.
