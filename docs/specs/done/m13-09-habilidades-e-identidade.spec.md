# m13-09-habilidades-e-identidade.spec.md

> Task 9 do milestone [`m13-site-v5-e-ficha.spec.md`](../backlog/m13-site-v5-e-ficha.spec.md), passo 27 do plano.

## Objetivo

O agente tem as suas habilidades, a Maestria, a Personalidade e a Origem na ficha, cada uma com o texto do livro, e a
ficha diz o que cada Nível ainda permite escolher.

## Entregáveis

1. **A ficha ganha abas**, como a da 4.1.4: Em jogo, Habilidades e História. No celular e na tela dividida, a coluna da
   esquerda vira a aba Agente.
2. **Habilidades do agente**, separadas por origem (iniciais, de classe, de arquétipo ou subclasse, gerais, de fora e da
   mesa), com o momento, o custo, o texto do livro e os números já calculados, que abrem a conta. Um filtro por momento.
3. **Níveis:** uma linha por Nível, com a melhoria, o que foi escolhido e o que falta ou sobra, já com as trocas.
4. **Lista do livro:** mostra só o que o agente pode ter e diz em que Nível cada uma entra. Aberta por um Nível, só o
   que cabe nele. A busca olha o nome e o texto.
5. **Feitas na mesa:** habilidade escrita à mão, com custo, momento, texto e bônus na ficha; e a Peculiaridade do
   Experimento.
6. **Mutações** do Mutável.
7. **Maestria**, com o texto, o atributo que ela pede e o custo em pontos. O Organismo Teimoso guarda a condição
   escolhida.
8. **Personalidade:** a palavra, o que ela significa e a habilidade em cada Fortificação que o agente tem.
9. **Origem:** nome, Área e Cicatriz, com a Energia que ela devolve. A Cicatriz entra em Medos e Traumas, com a Fobia
   diante do gatilho e o Hábito não atendido.
10. **História:** aparência, história e anotações.
11. **No motor:** os textos das habilidades e das Maestrias, tirados do livro por um roteiro, e a conferência de cada
    Nível.

## Critérios de Aceite

1. Toda habilidade e toda Maestria do livro pode ser posta, e o texto é igual ao do livro. Um teste acusa a diferença.
2. Uma habilidade nova entra sozinha no primeiro Nível em que cabe. Se não cabe em nenhum, entra e a ficha avisa.
3. As trocas valem: uma de classe por duas gerais, e a Fortificação por uma de classe ou duas gerais.
4. Mudar a classe ou baixar o Nível não apaga nada: o que ficou de fora aparece com aviso.
5. Trocar a Fortificação por habilidade tira um estágio da Personalidade, e a ficha avisa se ele continuar escrito.
6. Bônus de uma habilidade da mesa muda os números, e a conta diz o nome dela.
7. A história e as anotações não chegam a quem só visualiza.
8. Quem só visualiza vê e não muda. Funciona por teclado e nos quatro tamanhos, sem rolagem para o lado.

## Fora de Escopo

- Usar a habilidade, gastar a Energia dela, os efeitos que duram e o +1 dado da Área: são da m13-12.
- Escolher tudo num passo a passo: m13-13.

## Decisões de implementação

- **Análogo visual:** as abas de `ficha-visualizacao`, `ficha-habilidades` e `ficha-habilidade-seletor` da 4.1.4.
- **Os textos são gerados.** `npm run regras:textos-v5` lê `docs/core/sistema-v5.0.0.md` e grava
  `shared/src/motores/v5/textos/`. Não se editam à mão.
- **A personalizada pode fechar um Nível.** Ela vale por qualquer escolha, porque quem decide é a mesa.
- **O campo `habilidade` da Personalidade passa a ser `significado`**, a frase do livro. Só existiam fichas de teste.

## Dependências

- [`m13-08`](m13-08-ficha-principal.spec.md).

## Riscos e Mitigação

| Risco | Como evitar |
| --- | --- |
| Lista longa demais no celular | Grupos por origem, filtro por momento e texto recolhido depois de poucas linhas |
| O livro mudar e o texto da ficha ficar velho | O teste compara com o livro e diz qual comando rodar |
