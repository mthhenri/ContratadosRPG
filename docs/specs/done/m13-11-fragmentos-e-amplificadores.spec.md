# m13-11-fragmentos-e-amplificadores.spec.md

> Task 11 do milestone [`m13-site-v5-e-ficha.spec.md`](../backlog/m13-site-v5-e-ficha.spec.md), passo 29 do plano.

## Objetivo

O agente põe, impõe, desperta e tira os seus Fragmentos, e instala, usa e remove os seus Amplificadores. A ficha mostra o
que cada um faz nas contas dele e avisa do que é permanente.

## Entregáveis

1. **Fragmentos, na aba Inventário:** cada um com o Módulo, a forma, onde está, quanto tira da Energia máxima, os
   números do Dom, a Fome, a Exigência e o texto do molde.
2. **Pôr um fragmento:** extraído de uma criatura, comprado no LDA ou sem pagar. Escolhe Módulo, forma, moldes (dois do
   III em diante) e a opção de cada um. Mostra os números antes de pôr e diz o que não muda depois.
3. **Impor e tirar:** na carne, com a Rejeição Biológica ao arrancar; acoplado num item; e guardado num Estojo.
4. **Forjado:** o fragmento vira uma arma ou Proteção da loja, de graça. Os dois entram e saem juntos. O par Akimbo só
   volta a ser um item em descanso longo.
5. **Fome e Exigência:** despertar, adormecer e esperar o descanso longo.
6. **Anomalia Biológica:** só aparece quando os fragmentos tiram metade da Energia máxima, e pede confirmação.
7. **Usos do Dom na cena:** o Fenômeno conta os usos, e o gatilho do Sustento Mental liga o efeito.
8. **Vender e tirar** um fragmento, com o preço do LDA.
9. **Amplificadores:** instalar, pagando ou não, usar, desligar e remover. Repetir na cena pede o 1D6 e põe a condição.
10. **Fim da cena e descanso:** terminam o que é da cena, adormecem os fragmentos, refazem o Forjado Quebrado e separam
    os pares.
11. **No motor:** os textos dos moldes e dos Amplificadores, tirados do livro; os números de um fragmento e se cada Dom
    vale agora; e o que muda na ficha no fim da cena e no descanso.

## Critérios de Aceite

1. Os dez moldes, em todos os Módulos e opções, e os treze Amplificadores podem ser postos. Os textos são iguais aos do
   livro, e um teste acusa a diferença.
2. Um Dom muda os números da ficha na hora. Solto, no Estojo, em item guardado ou Quebrado, ou mais fraco que outro
   igual, não muda, e a ficha diz por quê.
3. O custo bate com a Energia máxima em todos os casos: forma natural, par Forjado, habilidade Anomalia e Estojo.
4. Abaixo do piso de Energia, sem Patente, sem dinheiro e acima do limite avisam e deixam fazer.
5. Tirar o item de um fragmento acoplado deixa o fragmento solto. Tirar um Forjado tira o item.
6. O primeiro uso de um Amplificador na cena é livre. O seguinte põe a condição do 1D6, que sai no fim da cena. Uma
   condição que o agente já tem manda rolar de novo.
7. A Fome só volta a valer depois do descanso longo que segue uma Exigência quebrada.
8. Duas telas mexendo em fragmentos diferentes guardam as duas mudanças.
9. Quem só visualiza vê e não muda. Funciona por teclado e nos quatro tamanhos, sem rolagem para o lado.

## Fora de Escopo

- Rolar a extração, o dano e a cura de um Dom, e aplicar o efeito de um Amplificador em um teste ou golpe: m13-12.
- Recuperar Vida e Energia no descanso: m13-12.
- A Metamorfose e a criatura que ela deixa: M15 e M17.
- Fragmento acoplado num item inventado na mesa: as contas do Dom dependem de um item do livro.

## Decisões de implementação

- **Análogo visual:** as partes Fragmentos e Amplificadores da aba Inventário da ficha 4.1.4 e, na 5.0.0, a lista do
  Inventário, a janela da loja e a do item da mesa.
- **Sem aba nova.** São dois cartões abaixo do Inventário: um fragmento mora num item, e no celular as abas já não cabem
  todas.
- **Campos novos num fragmento gravado:** `nome`, `forma` (a escolhida na extração, que não muda), `efeito`, `fome`,
  `exigencia`, `exigenciaQuebrada` e `usosCena`. No Amplificador, `usosCena`. Na condição, `ateFimDaCena`. No estado,
  `rejeicaoBiologica`.
- **O Mestre diz o Módulo que saiu.** A ficha mostra a conta “15 + Nível dela” e não pede o Nível.
- **A forma não se edita.** Módulo, moldes e textos podem ser corrigidos, com o aviso de que não mudam no jogo.
- **O 1D6 é rolado na mesa ou no site.** O resultado é escolhido na janela, e o site só sorteia um dos seis.
- **Fim da cena e descanso** são contas puras no motor, para a m13-12 completar com o resto do que eles fazem.

## Dependências

- [`m13-10`](../done/m13-10-inventario-e-loja.spec.md).

## Riscos e Mitigação

| Risco | Como evitar |
| --- | --- |
| Fragmento sem item, ou item Forjado sem fragmento | O item e o fragmento entram e saem no mesmo envio |
| Formulário longo no celular | Só aparece a opção que o molde escolhido tem |
| Condição da cena esquecida na ficha | Ela guarda que é da cena e sai com o resto |
