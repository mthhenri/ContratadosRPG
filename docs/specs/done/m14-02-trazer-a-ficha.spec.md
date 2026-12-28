# m14-02-trazer-a-ficha.spec.md

> Task 2 do milestone [`m14-migracao-de-ficha.spec.md`](../backlog/m14-migracao-de-ficha.spec.md), passo 37 do plano.

## Objetivo

Na lista de fichas do site novo, um botão cria a cópia 5.0.0 de uma ficha da 4.1.4, com o que é igual nos dois sistemas já
preenchido. A original não muda em nada.

## Entregáveis

1. **Migration `0051`:** `ficha.ficha_origem_id`, com a ficha de onde a cópia veio. O dia é o `created_date` da cópia. Um
   índice único garante uma cópia ativa por original.
2. **`motores/trazer-ficha.ts`:** a função pura que lê uma ficha de jogador da 4.1.4 e devolve a ficha 5.0.0. Só a API a
   usa, como o seletor de motor.
3. **`POST /ficha/agente/copias`** `{ fichaId }`: traz a ficha. A foto é copiada para outro arquivo.
4. **`GET /ficha/agente/originais`:** as fichas de jogador da 4.1.4 de quem pediu, cada uma com a cópia dela, se houver.
5. **`GET /ficha/agente/copias`:** as cópias dos agentes das campanhas em que quem pediu é o Mestre.
6. **Permissão:** o Mestre da campanha em que a original está vê e edita a cópia, também no tempo real.
7. **Lista de fichas do site novo:** a seção "Suas fichas da 4.1.4", com o botão, a confirmação que diz o que vem e o que
   não vem, a cópia que já existe e o caminho para apagá-la. Para o Mestre, a seção "Cópias dos seus jogadores".

## Critérios de Aceite

1. A linha da original no banco é idêntica antes e depois de trazer, editar e apagar a cópia, e o arquivo da foto dela
   continua lá quando a foto da cópia muda.
2. A cópia não aparece em nenhuma lista do site atual nem na campanha.
3. Vêm preenchidos: nome, foto, cor, história, anotações, Nível, Prestígio com a Patente dele, atributos, dinheiro, classe e
   arquétipo. A Vida e a Energia vêm cheias pela regra nova.
4. Habilidades, itens, amplificadores, fragmentos, Maestria, Personalidade, Origem, lesões, Sequelas e Traumas vêm vazios.
5. Só o dono traz a ficha. Criatura, NPC, Civil e ficha 5.0.0 são recusados, com o motivo.
6. Dois cliques ao mesmo tempo criam uma cópia só. Depois de apagada, ela pode ser trazida de novo e lê a original daquele
   momento.
7. O Mestre da campanha original abre, edita e recebe as mudanças da cópia. Outro jogador da campanha não. Quem deixa de ser
   Mestre dela perde o acesso.
8. Jogador comum é recusado em todas as rotas.
9. A migration sobe, desce e sobe. A 4.1.4 responde igual.

## Fora de Escopo

- A ficha antiga ao lado, o selo no topo da ficha e o aviso do que falta: m14-03.
- Converter o que não é igual, e calcular devolução.

## Decisões de implementação

- **Uma cópia ativa por original.** "Apagar e trazer de novo" são os dois passos que a pessoa já conhece. Duas cópias ao
  mesmo tempo só confundiriam qual delas é a boa.
- **A origem é coluna, e não parte do documento:** ela decide permissão, e o documento é conteúdo de jogo.
- **O Mestre é o de agora**, lido pela campanha em que a original está. Se ela sai da campanha ou é excluída, a cópia fica
  só com o dono.
- **A ficha da 4.1.4 não tem um campo de descrição do agente.** A aparência da cópia nasce vazia. A descrição da Origem
  antiga é lida na m14-03.
- **Lesões não vêm:** elas não estão na lista aprovada, e os graus mudaram na 5.0.0.
- **Análogo visual:** a própria lista de fichas, com o mesmo cartão, os mesmos botões e o mesmo menu.

## Dependências

- [`m13-05`](m13-05-formato-e-gravacao.spec.md), [`m13-06`](m13-06-tempo-real-da-ficha.spec.md) e
  [`m13-08`](m13-08-ficha-principal.spec.md).

## Riscos e Mitigação

| Risco | Como evitar |
| --- | --- |
| A foto da cópia apagar o arquivo da original | Cada ficha tem o seu arquivo, copiado ao trazer |
| Uma ficha antiga com um valor que a 5.0.0 não aceita | A tradução arredonda e corta no limite, e a ficha pronta passa pela conferência |
