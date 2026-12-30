# Verificação — m12-08, ensaios da publicação

## Ensaio de 2026-12-30

Tudo local, com dados inventados. Nada foi publicado e o banco do site no ar não foi lido. `master` em `d0b00f8` contra a
`contratados-5` em `341bd9b`: migrations da `0048` à `0054`, com a saída da transcrição, os índices, a busca corrigida e a
API sem dependência circular. Imagens feitas com o `Dockerfile` de cada uma, na ordem do `cloudbuild.yaml`.

| Etapa | Resultado |
| --- | --- |
| As sete migrations com a API de hoje em uso | 1,6 s; 756 pedidos no período, nenhum erro, o mais lento em 89 ms |
| Conteúdo de todas as tabelas | 32.223 linhas iguais, fora a ficha que o próprio teste editava |
| Tabelas da transcrição | saem as dez, mesmo com dados dentro |
| Passo dos livros | importa num banco vazio; na segunda vez não altera nada |
| API de hoje sobre o banco novo | 43 ações, nenhuma falha, antes e depois de a API nova gravar |
| API nova | as mesmas 43 ações, nenhuma falha |
| API nova contra a de hoje | 2.472 leituras com quatro usuários, 2.414 iguais; as outras são o campo `motor`, a busca corrigida e o desempate entre campanhas de mesmo nome |
| Tempo real | 51 contagens de avisos, por pessoa e por tipo, iguais nas duas |
| Site da 4.1.4 no navegador com a API nova, compilado da `master` e da `contratados-5` | oito telas em cada um, nenhum erro de rede nem de script; o site da 5.0.0 não foi aberto, porque não é publicado aqui |
| Uma migration que falha no meio | todas as da leva se desfazem; corrigida a causa, as sete entram |
| Volta do banco até a `0047` | esquema igual ao da `master`, conteúdo igual, transcrição vazia; a API de hoje faz as 43 ações |
| Notas de versão (`versao.yml`, simulado) | reenvia as mesmas notas, porque o `package.json` mudou; nenhuma tag nova |

Testes sobre a mesma versão: `shared` 3.327, API 1.680 (78 pulados, os que pedem um banco próprio), site novo 1.803, regras
89 e site de hoje 4.134, todos passando. O lint não tem erro, e os sites da 4.1.4 e da 5.0.0 compilam. A suíte do site de hoje não cabe
de uma vez na memória da máquina do ensaio e rodou em partes. Nessa divisão, três testes de cena e de iniciativa falham
por causa da ordem dos arquivos, igual na `master`, e passam sozinhos; outro estourou o tempo com a máquina cheia e passou
ao repetir.

**Repetição com os scripts do repositório, no mesmo dia.** Os scripts foram para
[`backend/tools/ensaio`](../../../../backend/tools/ensaio/README.md), e a troca do banco com a API de hoje em uso rodou mais
sete vezes. As migrations entraram nas sete. Em duas delas, um pedido devolveu erro 500, de cerca de 4.400 no total: ler e
gravar rolagem trava com a migration que mexe na mesma tabela, e o banco cancelou o pedido. Ele poderia ter cancelado a
migration, o que não aconteceu aqui. Por isso o passo a passo pede um horário sem ninguém jogando.

**Com a migration `0055`, também em 30/12.** A coluna do GUID entrou depois, e as etapas de banco e de API se repetiram com
as oito migrations: 521 pedidos durante a troca, nenhum erro, conteúdo igual. As duas APIs fazem as 41 ações do roteiro sem
falha, nenhuma resposta traz a coluna nova, e as 55 contagens de tempo real são iguais. Numa base com 400 mil rolagens, a
`0055` leva 4 segundos, e a volta deixa o esquema idêntico. Testes da API: 1.686 passando, mais os que pedem banco, todos
passando com a coluna. Os sites não foram abertos de novo, porque o código deles e o da API não mudaram.

Limites: a imagem do ensaio não instala as ferramentas do sistema (`apt-get`), iguais nas duas versões. Se o banco no ar
tiver uma alteração feita à mão, o ensaio não a vê. Achado antigo, igual no site de hoje: pôr um combatente na iniciativa
sem mandar `fichaId` devolve erro 500 em vez de 400; as telas sempre mandam o campo.

## Ensaio de 2026-12-28

> 2026-12-28, tudo local. Nada foi publicado. O roteiro e a saída ficam em `.artifacts/m12-08/`, só na máquina em que
> rodou.

> **Depois deste ensaio** a M13 trouxe outras migrations, a partir da `0049`
> ([m13-04](../../done/m13-04-passagem-entre-os-sites.spec.md)). O ensaio novo é o de cima.
>
> **29/12:** a migration que aqui se chama `0049`, a que tornava a marca obrigatória, foi descartada pelo autor. As linhas
> dela na tabela ficam só como registro do que foi ensaiado.

Banco separado, cópia do banco de desenvolvimento com o esquema que a `master` tem hoje (16 campanhas, 36 fichas, 19
delas excluídas, 2 livros). Imagens feitas com o `Dockerfile` da `master` e da `contratados-5`, na ordem do
`cloudbuild.yaml`.

| Etapa | Resultado |
| --- | --- |
| `0048` com a API de hoje em uso | 28 salvamentos durante a migration, nenhum erro, o mais lento em 12 ms |
| Conteúdo e datas de todas as tabelas | idênticos, fora a ficha salva pelo próprio teste |
| Passo dos livros | não altera nada |
| API de hoje sobre o banco novo | cria campanha e ficha, salva, muda a Vida, duplica e exclui |
| API nova contra a de hoje | 220 leituras com três usuários, respostas iguais fora o campo novo `motor` |
| API nova | cria, salva, muda a Vida, duplica e exclui |
| Volta da primeira | a API de hoje abre e salva o que a nova criou |
| `0049` | marcou as 2 campanhas e 4 fichas que a API de hoje criou no meio, sem mudar conteúdo nem data |
| API nova com a marca obrigatória | funciona; a API de hoje deixa de criar, como esperado |
| Volta da segunda | desfeita a `0049`, a API de hoje volta a criar; desfeita a `0048`, também |
| Site compilado, antes e depois | 217 arquivos: 216 iguais fora os nomes gerados, e 1 em que só mudam nomes curtos de variável |

Testes sobre a mesma versão: na [m12-15](../../done/m12-15-conferencia-geral/verificacao.md).

### Limites

- A instalação das ferramentas de compilação do sistema (`apt-get`) saiu da imagem do ensaio, porque a rede daqui não a
  alcança. Ela é igual na `master`.
- O banco do site no ar não foi consultado. Se houver nele uma alteração feita à mão, o ensaio não a vê.
- O número de campanhas do site no ar é outro; o tempo da migration cresce com ele, mas são duas tabelas pequenas.
