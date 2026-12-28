# m13-site-v5-e-ficha.spec.md

> Guarda-chuva da M13 ([índice](INDEX-contratados-5.md)), passos 23 a 35 do plano. **[APROVADO em 27/12/2026]** o
> primeiro pedaço, "o site novo e quem entra" (m13-01 a m13-04), que é o que está aqui. O restante (como a
> ficha é guardada, as telas e a publicação) está em revisão com o autor e entra neste arquivo quando aprovado.

## Objetivo

Um tester entra no site novo, cria um agente do Contratados 5 e joga com a ficha dele, no computador ou no
celular. O site de hoje continua igual, salvo por um link que só testers e admins veem.

## Vocabulário

- **Site novo:** o site em `frontend-v5/`, que só usa o motor V5.
- **Área desligada:** uma tela que ainda não existe no site novo e que diz isso a quem abre o endereço.

## Decisões do autor

| Tema | Decisão | Data |
| --- | --- | --- |
| Dois sites | O novo nasce como cópia do atual e usa a mesma API | 23/12 |
| Endereço nos testes | `v5-contratados-rpg.pages.dev` | 23/12 |
| Quem entra | Só testers e admins, até o lançamento | 23/12 |
| Como entra | Pelo site atual, já com a pessoa logada | 23/12 |
| Aparência | As cores, fontes e peças do site atual, até o visual novo ser aprovado | 27/12 |
| Fichas do site novo | Avulsas, sem campanha, até a M15 | 27/12 |
| O que cada site lista | O novo mostra só o que é 5.0.0, e o atual, só o que é 4.1.4 | 27/12 |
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

## Entregáveis

| Tarefa | Passo | Entrega | Depende de |
| --- | --- | --- | --- |
| [m13-01](../done/m13-01-site-novo.spec.md) Site novo | 23 | `frontend-v5/` abrindo no ambiente de teste, com login, tema e nomes próprios no navegador | m12-05 |
| [m13-02](../done/m13-02-enderecos-na-api.spec.md) Endereços na API | 24 | Lista de endereços aceitos, nos pedidos e no tempo real | m13-01 |
| [m13-03](../done/m13-03-trava-de-tester.spec.md) Trava de tester | 34 | API recusa 5.0.0 a quem não é tester ou admin, e cada site lista só a sua versão. Acervo, lista da campanha e combate aceitam ficha 5.0.0 antes de a criação abrir | m12-07 |
| [m13-04](../done/m13-04-passagem-entre-os-sites.spec.md) Passagem entre os sites | 33 | O link no site atual e a passagem com código de uso único. Só vai ao ar com a publicação do site novo | m13-02 e m13-03 |

## Critérios de Aceite

1. No `frontend/`, a única mudança é o link. Jogador comum e pessoa sem login não o veem.
2. As suítes do site atual e da API dão o mesmo resultado de antes.
3. O site novo e o atual abertos no mesmo navegador não trocam sessão, tema nem rascunho.
4. Um jogador comum é barrado pelo endereço, pela API e por um link já usado por outra pessoa.
5. O código falha na segunda vez e depois de 1 minuto.
6. Quem deixa de ser tester perde o acesso no pedido seguinte.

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
