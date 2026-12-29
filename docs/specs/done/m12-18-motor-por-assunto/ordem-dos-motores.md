# Ordem dos motores

Lista fechada pelo autor em 28/12/2026. Ele ainda pode trocar um nome ou um lugar quando chegar a vez do motor.

Cada linha usa só o que está acima dela. As pastas são de `shared/src/motores/v5/`.

| Ordem | Motor | Objetivo | De onde sai hoje |
| --- | --- | --- | --- |
| 0 | Conta aberta | As parcelas de um número, com bônus e ajuste. Já existe e não se reescreve | `comum/conta.ts` |
| 1 | `CalculadorAtributos` | Quanto vale cada atributo, quantos dados ele rola e os pontos | `atributos/`, `estado/lesoes.ts` |
| 2 | Lesões | O efeito de cada lesão e as próteses. Até a vez dele, o motor 1 chama as funções de hoje | `estado/lesoes.ts` |
| 3 | `LeitorExpressao` | Lê o texto e devolve os passos, sem rolar | Não existia |
| 4 | `RoladorDados` | Segue os passos e sorteia | `rolagem/`, `comum/` |
| 5 | `CalculadorTestes` | Dados, valor fixo, DT, crítico e percepção | `testes/` |
| 6 | `CalculadorDeslocamento` | Quanto o agente anda | `testes/` |
| 7 | `CalculadorDefesa`, `CalculadorDano` | Defesa, reações, resistências e o que passa de um golpe | `defesa/` |
| 8 | `LeitorClasse` | Arquétipo, subclasse e a tabela de Vida e Energia por classe | `classes/` |
| 9 | `CalculadorVida`, `CalculadorEnergia` | Máximos, limite de gasto e Energia negativa | `saude/` |
| 10 | `CalculadorCondicoes`, `CalculadorMorrendo`, `CalculadorSanidade` | O que cada estado tira do agente e o que ele ainda pode fazer | `estado/` |
| 11 | Tabela de patentes | O limite de modificações de cada patente. O resto da Carreira fica na linha 16 | `carreira/patentes.ts` |
| 12 | Itens e Inventário: `LeitorModificacoes`, `CalculadorPreco`, `CalculadorInventario`, `CalculadorEquipamento` e `ConferidorEquipamento` | Modificações, preço, reparo, usos e peso | `equipamento/` |
| 13 | Habilidades: `LeitorHabilidades`, `ConferidorMelhorias`, `CalculadorHabilidade`, `CalculadorPassivas`, `CalculadorEfeito` e `CalculadorEfeitosAtaque`. Fragmentos: `LeitorDom`, `CalculadorDoms`, `CalculadorFragmentos` e `ConferidorFragmentos`. Maestrias e Amplificadores, em funções soltas | O que pode ter, o custo e o efeito em números | Pastas de mesmo nome |
| 14 | Ataque e Explosivo: `LeitorArma`, `CalculadorAtaque`, `CalculadorExplosivo` e `CalculadorAtaqueAgente` | Teste, dano, alcance e área | `dano/`, `ficha/ataque.ts` |
| 15 | Motor da ficha: `PreparadorFicha`, `ConferidorRegras`, `LeitorFicha`, `CalculadorFicha`, `LeitorBonus`, `CalculadorNumerosItem`, `CalculadorNumerosFragmento`, `CalculadorCriacao`, `ConferidorCriacao` e `ConferidorAtributos`. Personalidade, Origem e Cicatriz, em funções soltas | Conferir uma ficha e calcular todos os números dela. Ver [motor-da-ficha.md](motor-da-ficha.md) | `gravacao/`, `criacao/`, `identidade/`, `ficha/` |
| 16 | Combate: `CalculadorIniciativa`, `AplicadorGolpe` e `AplicadorTurno`. Cenas: `CalculadorFurtividade`, `CalculadorBusca`, `CalculadorPerseguicao`, `CalculadorResistencia`, `CalculadorConversa` e `AplicadorFimCena`. Descanso: `CalculadorDescanso`, `CalculadorCura` e `AplicadorDescanso`. Carreira: `CalculadorCarreira`, `CalculadorNovoAgente` e `CalculadorAposentadoria` | As contas de cada assunto e o que muda na ficha depois delas | `combate/`, `cena/`, `recuperacao/`, `carreira/`, `testes/`, `gravacao/` |
| 17 | Criatura: `CalculadorCriatura`, `ConferidorCriatura`, `CalculadorResistencias`, `CalculadorDanoCriatura`, `CalculadorAtaqueCriatura` e `CalculadorCaca`. NPC e Bando: `CalculadorNpc`, `CalculadorAtaqueNpc` e `CalculadorBando` | As contas do Guia de Mestre | Não existiam |
| 18 | Prova geral: `combate/combate-inteiro.spec.ts` | Um combate inteiro só pelo motor | Não existia |

`efeitos/` se divide entre os motores de cada assunto. `enums/` e `textos/` ficam como estão.

## A primeira parte

O motor 1, `CalculadorAtributos`. É pequeno, está escrito na amostra e mostra o ganho: hoje o valor de um atributo é
calculado no arquivo das lesões.

1. Levar `amostra/calculador-atributos.ts` para `atributos/`, com um teste próprio.
2. Fazer `calcularAtributo`, `converterAtributoEmDados` e `contarPontosAtributo` só chamarem o motor. Cuidado com importação
   em círculo entre `atributos/` e `estado/`.
3. Rodar as fichas de prova.
4. Parar e mostrar ao autor.

## O que o leitor de expressão lê

O leitor da amostra não lia tudo. O autor decidiu o que faltava em 28/12/2026:

- `LUTd20` rola tantos D20 quanto a Luta e soma. O teste vai entre chaves: `{LUT}d20`, ou `{LUT+1}d20` com um dado a mais.
- Entram tipo e subtipo de dano, margem de crítico, dado que explode, repetição e os sinais ×, ÷ e − do livro.

O leitor não limita quantos dados uma expressão pede. Quem limita é o `RoladorDados`: até 100 em cada passo.
