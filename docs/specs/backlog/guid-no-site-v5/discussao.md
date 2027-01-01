# GUID nas entidades: discussão

> Conversa aberta em 31/12/2026 sobre a [spec](../guid-no-site-v5.spec.md). Nada aqui é implementação. A pedido do autor, as
> decisões da spec **estão abertas a revisão**: só vale o que estiver em "Decisões desta conversa".

## Como está hoje

- A migration `0055` criou a coluna `identificador` (UUID, preenchida pelo banco) em 20 tabelas. Nenhum código a lê.
- Os dois sites usam o ID numérico em tudo: endereço da página, pedidos à API, respostas e avisos em tempo real.
- Cada campanha é de um site só (`tipo_motor_id`). O da 5.0.0 já liga para a campanha no da 4.1.4 quando ela é de lá.

## O que falta pela spec

1. A API trocar GUID por ID na entrada e ID por GUID na saída, para o site da 5.0.0.
2. O tempo real saber de qual site é a conexão.
3. O site da 5.0.0 usar o GUID no link e mostrar os 8 primeiros caracteres.
4. O botão que abre a campanha no outro site pedir a tradução à API.

## O que o código mostrou e a spec não diz

Conferido em 31/12/2026, lendo o código, sem rodar nada.

| Achado | Onde | Por que pesa |
|---|---|---|
| A rota recusa um GUID antes de chegar na service | `ParseIntPipe`, 190 usos nos controllers | trocar só dentro da genérica, como diz a [api-generica](../../active/api-generica.spec.md), não basta para o que vem no endereço |
| Os dois sites usam os mesmos DTOs, com ID numérico | `shared/src/dtos/`, perto de 680 linhas com `id` ou `...Id: number` | o tipo do campo teria de mudar para um site e não para o outro |
| Há ID em vários nomes e níveis, não só no `id` | `fichaId`, `usuarioId`, `campanhaId`, `autorId`... | a troca na saída precisa conhecer cada um |
| O site da 5.0.0 converte o endereço para número | `numberAttribute` nas páginas e `Number()` no guard | um GUID viraria "não é número" |
| O site da 5.0.0 compara o ID do usuário logado | `sessaoService.usuario()?.id` em várias telas | o usuário também teria de ser GUID, em todo lugar de uma vez |
| O token de login leva o ID do usuário | `JwtPayload.sub` | "nenhuma resposta traz um ID" não fecha sem tratar o token |
| O socket não diz de qual site é | `tempo-real.service.ts` manda só o token | confirma o item 3 da spec |
| O cabeçalho usado para decidir o formato é o da versão das regras | `X-Motor-Regras`, que sem valor vale `V4` | junta duas coisas: qual regra calcula e qual formato responde |
| O site da 5.0.0 ainda não mostra código de ficha na tela | só o da 4.1.4 monta `FICHA-JGD-0042` | os 8 caracteres seriam um elemento novo, não uma troca |
| A genérica ainda não vale na maioria das features | no padrão: `usuario` e `impersonacao` | "entra junto com a genérica" deixa o site com ID e GUID misturados até o fim |

## Decisões desta conversa

Do autor, em 31/12/2026:

1. **O GUID complementa o ID, não o substitui.** O ID continua no banco, e a API o usa por dentro. Exemplo: recuperar o
   usuário pelo GUID e gravar o ID dele na ficha.
2. **Motivo:** não mostrar o ID na tela. O GUID é um código único e mais bonito, com cara de protocolo.
3. **A genérica entende o GUID:** dá para recuperar um usuário só com o GUID dele, e a resposta traz o GUID.
4. **A tela do site da 5.0.0 deixa de usar o ID.** Quem usa o site só conhece o GUID.
5. **Formato:** o GUID padrão; na tela, os 8 primeiros caracteres.
6. **Quando:** primeiro terminar de passar as features que faltam para a genérica. Depois a API, e depois a tela. Por
   enquanto é só definição.

7. **O ID não sai da API para o site novo.** Descartado: mandar o ID junto do GUID sem a tela usar.

8. **O GUID é um campo separado**, como na tabela: o ID de um lado, o GUID do outro. Descartado: pôr o GUID no campo `id`.
9. **O que sai para o navegador ganha DTO própria, a "web DTO".** É o padrão de nome de sempre, com `Web` antes do `Dto`:
   `UsuarioCriarDto` é a interna e `UsuarioCriarWebDto` é a de fora.
10. **`Interno` sai do nome.** Sem `Web`, a DTO já é interna. A `CampanhaCriarDto` de hoje, que vem da tela, vira
    `CampanhaCriarWebDto`, e a `CampanhaInternoCriarDto` vira `CampanhaCriarDto`.

Leituras minhas, ainda a confirmar:

- A DTO interna tem o ID e o GUID; a web DTO tem só o GUID, por causa da decisão 7.
- O nome do campo e da coluna segue `identificador`, o da migration `0055`.
- O link usa o GUID inteiro, porque 8 caracteres não garantem um registro só.
- O site da 4.1.4 continua recebendo o ID, como a spec dizia.
- A decisão 7 vale também para o token de login, os avisos em tempo real e os campos que apontam para outro registro.

## Nomenclatura e skills

O autor pediu, na mesma conversa, a revisão das 11 skills. Nada foi alterado nelas: as decisões de nome mudam primeiro
`CLAUDE.md`/`AGENTS.md`, `CONVENTIONS.md` e `PADRAO.md`, depois a skill, combinando com a sessão que padroniza o backend.

| Skill | O que achei desatualizado |
|---|---|
| `dto-conventions` | manda usar spread; diz que recuperar é sempre por `id`; lista 6 módulos, e são 12; não tem as regras do `PADRAO.md` §4 |
| `design-fidelity` | não conhece o `VISUAL.md` do site da 5.0.0 |
| `verify` | não sobe o site da 5.0.0 e usa a porta 4301, que é dele |
| `regras-do-jogo` | não aponta `docs/core/sistema-v5.0.0.md` |
| `convencoes-check` | não confere o `PADRAO.md` nem o `frontend-v5/`; cita exemplos que não existem mais |
| `sql-migrations` | número de migration velho; sem a exceção do `identificador` e sem o repositório genérico |
| `task-flow`, `publicar-versao`, `gerenciamento-de-impacto` | tratam o site como um só |
| `tempo-real` | não cita o `Concluido` do padrão novo |
| `orquestracao` | nada visto; os scripts não foram testados |

Decisão do autor: **revisar todas as skills, uma de cada vez**, começando pela `dto-conventions`.

**Uma skill por tipo de tarefa**, sem uma para tudo (autor, 31/12). Etapa 1, feita no mesmo dia: a `dto-conventions`
virou `dto` e nasceu a `padrao-codigo`; a regra da web DTO foi escrita no `CONVENTIONS.md`. A linha da
`dto-conventions` na tabela acima está resolvida.

Esclarecimento do autor: `Interno` só existia como o contrário de `Web` e **não faz parte do padrão**; só o que vai
para fora se marca. Caiu a leitura de que DTO novo seguiria o nome antigo até a troca.

**Nome de método** (autor, 31/12): sai do nome do DTO. Tira `Dto` e `Web`, passa o verbo para o começo e, na classe
da entidade, tira a entidade. Vale para métodos de fora e internos, e o caminho volta. Escrito no `CONVENTIONS.md`,
"Métodos". Leitura minha, a confirmar: os seis métodos da genérica ficam só com o verbo, seja qual for o DTO.

Reafirmado pelo autor: na classe da própria entidade, o nome dela nunca entra; outra classe que mexa nela declara a
entidade (`criarUsuario`).

No código de referência não seguem a regra: na `UsuarioService`, `excluirAdministrativo` (`UsuarioExcluirDto`) e
`validarLoginLivre` (`UsuarioLoginValidarDto`); no `UsuarioRepository`, `revogarTokens` (`UsuarioTokenRevogarDto`); na
`impersonacao`, `impersonar` e `registrar`. O `registrarUsuario` é da `AutenticacaoService`, fora da entidade: lá o
nome pela regra é `criarUsuario`. Renomear é tarefa própria.

**Etapa 2, `design-fidelity`** (31/12): passou a separar os dois sites, a exigir o primitivo com os inputs e a parar
quando ele falta (antes mandava reaproveitar um padrão local, contra o `CLAUDE.md`), a formatar só o que se tocou e a
apontar telas que existem. Testada por um agente em seis pedidos.

**Etapa 3, `verify`** (31/12): passou a cobrir os dois sites (porta, sessão, cabeçalho, quem entra, rotas), a
proteger o que é do autor (backend no ar, banco, seed que reescreve, `db:reset:dev`) e a corrigir o aviso da porta
4301 e das rotas `/painel`, que não existem mais. Conferida por um agente em cinco tarefas, **só por leitura: não foi
exercitada com a aplicação rodando**, o que o contrato de skill pede.

**Etapa 4, `regras-do-jogo`** (31/12): passou a separar a 4.1.x da 5.0.0 (livro, quem muda o texto, motor, site e
consumidores), a avisar que exportar não muda tabelas nem preços, que atualização de formato ainda não migra ficha
gravada e que o livro em CRLF derruba os testes (`P-154`), e tirou duas armadilhas de problemas já resolvidos.
Conferida por um agente em seis tarefas, só por leitura.

**Etapa 5, `convencoes-check`** (31/12): os comandos não rodavam (usavam `rg`, que não há no PowerShell) e não viam
arquivo novo. Passou a buscar pelos arquivos da tarefa no Git Bash, a cobrar o lint e o `PADRAO.md`, os nomes de DTO e
de método, os dois sites e o cuidado com a outra sessão. As buscas foram provadas contra violações plantadas.

**Etapa 6, `sql-migrations`** (31/12): avisava errado sobre o teste de volta (`db:rollback` desfaz o lote inteiro, no
banco de trabalho). Passou a testar numa cópia, a tratar a API antiga que continua gravando durante a publicação, a
genérica e o `identificador`. Conferida por um agente em quatro tarefas, só por leitura: os comandos da cópia não foram
executados.

**Etapa 7, `task-flow`** (31/12): não conhecia o `frontend-v5`, o build nem a outra sessão na mesma pasta. Passou a
cobrir os quatro workspaces, o relatório de verificação, o bloco do topo do `CONTEXT.md` e o commit só do que é seu.
Conferida por um agente em quatro tarefas, só por leitura: nenhum comando dela foi executado além da numeração.

**Etapa 8, `publicar-versao`** (31/12): mandava abrir PR (as versões saem direto na `master`), não dizia que o push na
`master` também migra e troca a API, não sabia da `contratados-5` nem do botão que limpa o cache. Ensaiada por um agente
num pedido real, só por leitura; build, testes, worktree, commit e push dela não foram executados.

Achados do ensaio fora da skill (nada alterado): o `shared/src/versao.spec.ts` não confere o `frontend-v5`; o
`docs/DEPLOY.md` não cita o botão do cache; a spec `patchnotes-versao-sistema` ainda descreve a publicação local em
trechos que a própria decisão 1 revista derrubou.

**Etapa 9, `gerenciamento-de-impacto`** (31/12): tratava o site como um só e apontava para um `shared/regras` que não é
mais pasta. O script por trás dela tinha três pontos cegos, corrigidos no mesmo dia a pedido do autor. Ensaiada por um
agente em dois pedidos, só por leitura.

**Etapa 10, `tempo-real`** (31/12): descrevia um gateway só e um site só, e mandava seguir uma seção da `verify` que
mudou de lugar. O mapa evento a evento, que envelhece, deu lugar a duas buscas, à escolha do formato do aviso e às
armadilhas. O ensaio achou erros na primeira versão, o pior
uma busca de assinantes que não devolvia nada. Achados fora dela: `P-161` (instâncias), `P-162` (§9 da `SYSTEM.SPEC`) e
`P-163` (sair antes de entrar).

**Etapa 11, `orquestracao`** (31/12), a última: dizia que nenhum subagente consegue delegar (os de uso geral conseguem),
dava dois códigos de saída como dos dois scripts e não falava de várias mãos na mesma pasta. Nesta máquina o `codex` não
está no PATH, então a revisão independente fica com o `revisor`. O ensaio achou que a consulta delegada ao Claude não era só
leitura; corrigido no mesmo dia, a pedido do autor.

Fora das skills, documentos que se contradizem. Oito pontos de texto atrasado foram corrigidos em 31/12, com o ok do
autor (genérica, `?` e `VALUES`, class-validator, número da migration, `usuarioRepository`, livro da 5.0.0, tokens e
celular). Os três que pediam decisão saíram em 01/01: o repositório é um só, o `Custom` da genérica é a exceção do
`A | B` e a §9 da `SYSTEM.SPEC.md` foi completada (`P-162`).

## Questões em aberto

Uma por vez. A ordem pode mudar conforme as respostas.

1. O que o site da 4.1.4, que usa o ID, passa a receber quando houver web DTO.
2. Onde a web DTO vira a interna: na controller, na service ou na genérica.
3. O código de 8 caracteres é só para ler, ou alguém vai citar ou procurar por ele? Ele pode repetir.
3. Quais coisas mostram o código na tela (ficha, campanha, rolagem...).
4. O botão que abre a campanha no site da 4.1.4, que só entende o ID.

## A parte da tela (01/01/2027)

Pedida pelo autor. Conferido lendo o `frontend-v5/`, sem mudar nada.

- **Nenhuma tela do site da 5.0.0 mostra ID hoje.** Os 8 caracteres seriam um elemento novo. O `app-chip` sutil já
  foi desenhado para um código de ficha.
- **Onde o ID aparece para quem usa:** só no endereço (`:id`, `:campanhaId`, `:cenaId`, `:usuarioAlvoId`).
- **O que o site precisa trocar por dentro:** 6 páginas e mais 5 leituras convertem o endereço em número; 55
  navegações e 102 endereços de pedido montam ID; 17 comparações usam o ID do usuário logado.
- **A tela não vai antes da API:** na conversão, os tipos passam de número para texto junto com as respostas. A API
  ainda recusa um GUID no endereço (191 `ParseIntPipe`).
- **O que dá para fazer antes, se o autor quiser:** a API mandar o `identificador` na ficha e na campanha, e a tela
  mostrar o código. O resto fica como está.
- **Sobre a genérica:** o padrão de escrita já vale em todas as features, mas só 3 repositórios usam a genérica
  ([análise da junção](../../active/api-generica/juntar-repositorios.md)).

Recomendação para a questão 3: o código é só para ler e pode repetir; o link leva o GUID inteiro.
