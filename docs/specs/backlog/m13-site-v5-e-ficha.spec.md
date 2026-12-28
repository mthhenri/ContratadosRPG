# m13-site-v5-e-ficha.spec.md

> Guarda-chuva da M13 ([índice](INDEX-contratados-5.md)), passos 23 a 35 do plano. **[APROVADO]** pelo autor em
> pedaços: "o site novo e quem entra" (m13-01 a m13-04) em 27/12/2026; "como a ficha é guardada e salva" (m13-05 e
> m13-06), "conta aberta e ficha principal" (m13-07 e m13-08) e "habilidades, loja, fragmentos, rolagens e criação"
> (m13-09 a m13-13) e "celular, conferência final e o que depende do autor" (m13-14 e m13-15) em 28/12/2026. A
> m13-15, a publicação, só anda com autorização do autor na hora, e depois da m12-08.

## Objetivo

Um tester entra no site novo, cria um agente do Contratados 5 e joga com a ficha dele, no computador ou no
celular. O site de hoje continua igual, salvo por um link que só testers e admins veem.

## Vocabulário

- **Site novo:** o site em `frontend-v5/`, que só usa o motor V5.
- **Ajuste:** a diferença que alguém pôs na mão sobre um número da regra.
- **Conta aberta:** o detalhe de um número, com cada parte e a sua origem.
- **Revisão:** o número de ordem de uma ficha, que sobe a cada mudança salva.
- **Área desligada:** uma tela que ainda não existe no site novo e que diz isso a quem abre o endereço.

## Decisões do autor

| Tema | Decisão | Data |
| --- | --- | --- |
| Dois sites | O novo nasce como cópia do atual e usa a mesma API | 23/12 |
| Endereço nos testes | `v5-contratados-rpg.pages.dev` | 23/12 |
| Quem entra | Só testers e admins, até o lançamento | 23/12 |
| Como entra | Pelo site atual, já com a pessoa logada | 23/12 |
| Aparência | As cores, fontes e peças do site atual, até o visual novo ser aprovado | 27/12 |
| Celular | No computador, tudo. No celular, dá para jogar sem problema, e só luxos ficam de fora, em uma lista curta que o autor aprova | 23/12 e 28/12 |
| Guias de ajuda nas telas | Uma tarefa própria, depois das telas prontas | 28/12 |
| Fichas do site novo | Avulsas, sem campanha, até a M15 | 27/12 |
| O que cada site lista | O novo mostra só o que é 5.0.0, e o atual, só o que é 4.1.4 | 27/12 |
| Ajuste na mão | Guarda a diferença e entra por cima da regra | 27/12 |
| Velocidade | O site é rápido, e a conta aparece de forma visual | 27/12 |
| Tempo real | WebSocket, com avisos só do que mudou e número de ordem | 27/12 |
| Celular | Dá para jogar sem problema; só luxos podem ficar de fora | 23/12 |
| Entrada e trava | Código de uso único, que vale 1 minuto, e conferência de tester ou admin na API em cada pedido | 27/12 |

## Modelagem

- `frontend-v5/` é um workspace separado. As telas que dependem de regra começam desligadas e voltam uma a uma.
- O que ele guarda no navegador tem nome próprio, com `v5` no começo. No lançamento os dois sites trocam de
  endereço, e nomes iguais misturariam os dados.
- A versão vem da configuração do site novo e vai em todo pedido. Sem ela, a API entende 4.1.4 (m12-07).
- A API aceita uma lista de endereços, em vez de um só, nos pedidos e no tempo real.
- **Passagem entre os sites:** o site atual pede à API um código de uso único, que vale 1 minuto, e abre o site novo
  com ele. O site novo troca o código por uma sessão própria e o apaga do endereço. A sessão nunca viaja no link.
- **Trava:** a API confere no banco se a pessoa é tester ou admin a cada criação e abertura de algo 5.0.0.

### Como a ficha é guardada

| Parte | O que guarda | Exemplo |
| --- | --- | --- |
| Escolhas | O que o jogador decidiu | Classe, atributos, habilidades, itens, fragmentos |
| Estado | O que muda no jogo | Vida atual, Energia atual, condições, lesões, D$ |
| Ajustes | A diferença posta na mão, com motivo, autor e data | Vida máxima −10, “ferida antiga” |

- **Nenhum total é guardado como verdade.** O resumo das listas (nome, Nível, Vida, Energia, Defesa) é uma cópia que a
  API refaz a cada gravação.
- **Cada item tem identidade.** Todo item, habilidade, fragmento, condição e rolagem salva ganha um código próprio.
  Hoje a lista inteira é uma coisa só: se duas pessoas mexem no inventário ao mesmo tempo, uma apaga o trabalho da
  outra.
- **O livro não é copiado para a ficha.** Ela guarda o código da habilidade, e o texto vem do motor V5. Texto
  corrigido no livro aparece corrigido em todas as fichas.
- **Conteúdo inventado na mesa continua possível.** Item e habilidade feitos à mão guardam o texto e os números na
  própria ficha, marcados como personalizados.

### Como a ficha é salva

1. A pessoa muda algo. O navegador refaz as contas e mostra o resultado na hora.
2. Ele manda só a mudança, com a revisão que tinha.
3. A API confere a permissão, aplica a mudança, refaz as contas e grava com a revisão seguinte.
4. Quem está com a ficha aberta recebe só a mudança e a revisão nova.
5. Se faltar uma revisão no meio, o navegador busca só o que perdeu.

Duas pessoas em partes diferentes da ficha não se atrapalham. Na mesma parte, vale a última mudança, e a tela de quem
perdeu avisa. Vida e Energia vão como “tirou 12”, e não como “ficou 40”: dois golpes ao mesmo tempo somam, e nenhum
some.

Se a internet cair, a ficha continua na tela, mostra “sem conexão” e manda o que ficou parado quando voltar. O que
está escondido de alguém nunca sai da API para ele, nem em aviso.

Cada mudança fica registrada com a sua revisão, e dá para voltar a ficha a um ponto anterior.

### A conta aberta

- Tocar em um número calculado abre a conta: cada parte, o valor e a origem.
- Ao lado do total aparece o ajuste, quando existe: “90 (100 − 10)”. Zerar volta ao número da regra.
- O ajuste fica por último e vale para o que depende dele. Um ajuste na Defesa muda também Esquivar, Bloquear e
  Resistir.
- Recebem ajuste: atributos, Vida e Energia máximas, limite de gasto, Defesa, cada reação, cada resistência,
  deslocamento, inventário e as DTs.

### As telas

| Tela | O que faz |
| --- | --- |
| Ficha principal | Atributos, Vida, Energia, limite do turno, Defesa e reações, resistências, condições, lesões e Sanidade |
| Habilidades e identidade | Habilidades por origem, trocas, Maestria, Personalidade e Origem, com as quantidades de cada Nível |
| Inventário e loja | Itens, modificações, munição, peso, compra e venda, com bloqueios e limites da Patente |
| Fragmentos e Amplificadores | Instalar, consumir, usar e remover, com aviso do que é permanente |
| Rolagens e reações | Testes, ataques, reações e combos, com o limite de gasto do turno descontado |
| Criação de agente | Passo a passo do Nível 0 a qualquer Nível, com novo agente e Bônus Monetário |

- **Condições agem sozinhas nas contas**, e a conta aberta mostra o efeito. Marcar Exposto já tira 2 da Defesa.
- **A ficha avisa, não proíbe.** Passar do limite de habilidades, do peso ou dos pontos mostra um aviso, e a mesa
  decide. Só a trava de quem é tester proíbe.
- **O Nível da criatura nunca aparece para o jogador.** Classificação de Campo, Enciclopédia Viva e extração mostram a
  conta “15 + Nível dela” e pedem o resultado ao Mestre.

## Entregáveis

| Tarefa | Passo | Entrega | Depende de |
| --- | --- | --- | --- |
| [m13-01](../done/m13-01-site-novo.spec.md) Site novo | 23 | `frontend-v5/` abrindo no ambiente de teste, com login, tema e nomes próprios no navegador | m12-05 |
| [m13-02](../done/m13-02-enderecos-na-api.spec.md) Endereços na API | 24 | Lista de endereços aceitos, nos pedidos e no tempo real | m13-01 |
| [m13-03](../done/m13-03-trava-de-tester.spec.md) Trava de tester | 34 | API recusa 5.0.0 a quem não é tester ou admin, e cada site lista só a sua versão. Acervo, lista da campanha e combate aceitam ficha 5.0.0 antes de a criação abrir | m12-07 |
| [m13-04](../done/m13-04-passagem-entre-os-sites.spec.md) Passagem entre os sites | 33 | O link no site atual e a passagem com código de uso único. Só vai ao ar com a publicação do site novo | m13-02 e m13-03 |

### Fazer a ficha funcionar

| Tarefa | Passo | Entrega | Depende de |
| --- | --- | --- | --- |
| [m13-05](../done/m13-05-formato-e-gravacao.spec.md) Formato e gravação | 25 | Escolhas, estado e ajustes; mudança por partes; revisão; conta refeita na API | m13-03 e m12-15 |
| [m13-06](../done/m13-06-tempo-real-da-ficha.spec.md) Tempo real da ficha | 25 | Avisos só do que mudou, recuperação do que se perdeu e fila sem conexão | m13-05 |
| [m13-07](../done/m13-07-conta-aberta-e-ajuste.spec.md) Conta aberta e ajuste | 26 | A peça que abre qualquer número, usada por todas as telas | m13-05 |

### As telas da ficha

| Tarefa | Passo | Entrega | Depende de |
| --- | --- | --- | --- |
| [m13-08](../done/m13-08-ficha-principal.spec.md) Ficha principal | 26 | Atributos, Vida, Energia, Defesa, condições, lesões e Sanidade | m13-07 |
| [m13-09](../done/m13-09-habilidades-e-identidade.spec.md) Habilidades e identidade | 27 | Habilidades, trocas, Maestria, Personalidade e Origem | m13-08 |
| [m13-10](../done/m13-10-inventario-e-loja.spec.md) Inventário e loja | 28 | Itens, modificações, peso, compra e venda | m13-08 |
| [m13-11](../done/m13-11-fragmentos-e-amplificadores.spec.md) Fragmentos e Amplificadores | 29 | Instalar, consumir, usar e remover. Forjado em par Akimbo só volta a ser um item em descanso longo | m13-10 |
| [m13-12](../done/m13-12-rolagens-e-reacoes.spec.md) Rolagens e reações | 30 | Testes, ataques, reações e combos, com os efeitos que só existem na hora da rolagem (lista na verificação da m12-15) | m13-09 e m13-10 |
| [m13-13](../done/m13-13-criacao-de-agente.spec.md) Criação de agente | 31 | O passo a passo com as regras novas | m13-09 a m13-11 |
| [m13-14](../done/m13-14-celular-e-computador.spec.md) Celular e computador | 32 | Um turno completo jogado nos dois | m13-08 a m13-13 |

## Critérios de Aceite

1. No `frontend/`, a única mudança é o link. Jogador comum e pessoa sem login não o veem.
2. As suítes do site atual e da API dão o mesmo resultado de antes.
3. O site novo e o atual abertos no mesmo navegador não trocam sessão, tema nem rascunho.
4. Um jogador comum é barrado pelo endereço, pela API e por um link já usado por outra pessoa.
5. O código falha na segunda vez e depois de 1 minuto.
6. Quem deixa de ser tester perde o acesso no pedido seguinte.
7. As 24 fichas de prova, montadas pela tela, dão os números esperados.
8. Todo número calculado abre a conta, e a soma das partes é igual ao total.
9. Mudar classe, Nível, item ou condição não apaga ajuste nenhum.
10. Comprar um equipamento completo dá o preço, o peso e o dano do livro.
11. Toda habilidade, item e fragmento do livro pode ser posto em uma ficha.
12. O número muda na tela antes de qualquer resposta da API, e mudar a Vida manda menos de 1 KB.
13. Dois navegadores mudam partes diferentes da mesma ficha ao mesmo tempo, e as duas mudanças ficam. Dois golpes
    simultâneos descontam os dois.
14. Com a internet cortada por 1 minuto no meio de uma edição, nada se perde.
15. Um turno completo (Iniciativa, movimento, ataque com habilidade, dano, uma reação e o fim do turno) é jogado em
    1920×1080 e em 360×800, sem rolagem para o lado. O que ficar só no computador entra em uma lista curta, aprovada
    pelo autor.

## Fora de Escopo

- Campanhas, cenas, combate em grupo, livro e calculadoras (M15), criaturas e NPCs (M17), trazer ficha da
  4.1.4 (M14).
- O visual novo e a correção de telas do site de hoje.
- Publicar: o projeto do site novo na Cloudflare só é criado com autorização do autor.

## Dependências

- [M12](m12-motores-e-contas.spec.md).

## Riscos e Mitigação

| Risco | Como evitar |
| --- | --- |
| Copiar as telas grandes e herdar os erros | Só o que não depende de regra é copiado. As telas da ficha são refeitas em peças menores |
| Um defeito fora da ficha precisar de conserto nos dois sites | Registrar no `PROBLEMS.md` com os dois sites marcados, até a 4.1.4 sair |
