# m15-06-dano.spec.md

> Task 6 do milestone [`m15-campanhas.spec.md`](../backlog/m15-campanhas.spec.md).

## Objetivo

Quem recebe o dano digita o valor e o tipo. O site tira as resistências na ordem do livro e mostra a conta.

## Entregáveis

1. **No cartão de cada combatente do Mestre,** o botão Receber dano. No agente, ele abre a janela de golpe da ficha; no
   inimigo, uma janela própria.
2. **No combate do jogador,** o botão para cada agente dele, em qualquer turno.
3. **A conta à vista,** linha por linha: dano de cada tipo, metade, Fraqueza, resistência ao tipo, resistência a dano e
   reduções.
4. **Resistências do inimigo:** a resistência a dano e uma por tipo, guardadas no combate. Abaixo de zero, o tipo é
   Fraqueza. Elas valem no golpe e no dano das condições.

## Critérios de Aceite

1. Nada muda no site atual nem nos combates 4.1.4.
2. Um combate de quatro agentes contra dois inimigos, do começo ao fim, dá os números do livro.
3. Dois golpes ao mesmo tempo no mesmo alvo descontam os dois.
4. O jogador nunca recebe a Vida nem as resistências de um inimigo, nem escondidas no aviso.
5. As telas funcionam nos quatro tamanhos, sem rolagem para o lado.

## Fora de Escopo

- Quem acertou, a reação e o alcance: são falados na mesa. O site avisa e não proíbe.
- Resultado do ataque chegando ao Mestre, comparação com a reação e efeito entrando na ficha do aliado: esperam a mesa.
- Fichas de criatura (M17), com resistência a subtipo e imunidade.

## Decisões de implementação

- **O motor devolve a conta junto do total** (`DanoRecebidoDto.parcelas`), do mesmo cálculo. As linhas sempre somam o que
  passou: a resistência que sobra conta só até zerar o dano, e a linha diz de quanto ela era.
- **O golpe no agente é sempre resolvido na ficha dele,** aberta pelo Mestre ou pelo jogador, porque lá estão a reação, a
  Fúria, os Amplificadores e a lesão.
- **O que se muda na janela do inimigo vale só naquele golpe.** É assim que se resolve um subtipo até a M17. Para guardar,
  o Mestre usa Mudar inimigo.
- **Dano de condição todo segurado** pela resistência conta como cobrado naquele turno.
- **Sem migration:** as resistências entram no `dados_avulso` da `0052`.

## Dependências

- [`m15-05`](m15-05-iniciativa-e-turno.spec.md).
