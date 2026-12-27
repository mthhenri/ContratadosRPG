# m12-03-ambiente-de-teste.spec.md

> **[APROVADO e concluído em 27/12/2026]** [Verificação](m12-03-ambiente-de-teste/verificacao.md). Task 3/15 do milestone
> [`m12-motores-e-contas.spec.md`](../backlog/m12-motores-e-contas.spec.md), passo 3 do plano.

## Objetivo

Ter o site atual, a API e um banco de teste rodando juntos numa máquina isolada, sem tocar em
produção, e medir todos os testes antes de qualquer mudança. Esses números são a base de comparação
da m12-04, que move as contas da 4.1.4 de pasta.

## Entregáveis

> Relatório: `m12-03-ambiente-de-teste/verificacao.md`, ao lado desta spec. Capturas e saídas brutas:
> `.artifacts/m12-03-ambiente-de-teste/` (local, ignorada).

1. **Banco de teste.** PostgreSQL 16 próprio da task, só em `localhost`, com as 47 migrations
   aplicadas e as contas, campanhas e fichas fictícias de `npm run db:seed:dev`. O serviço do
   `docker-compose.yml` é a primeira opção. Se o Docker não subir na máquina, usa-se o PostgreSQL 16
   instalado nela, com o mesmo nome de banco, usuário e porta.
2. **Livros de teste.** Sistema e Guia importados no banco de teste pela fonte inicial que já está no
   repositório (`npm run regras:importar --workspace=backend -- --usuario=<id>`), para a página de Regras abrir. É só
   massa de teste: não substitui a versão publicada e não gera arquivo em `docs/core/`.
3. **API e site.** API em `localhost:3100` e site em `localhost:4300`, no modo de desenvolvimento. O
   `.env` é local, ignorado pelo Git, com segredo gerado na hora e imagens guardadas em disco.
4. **Medição de base**, sem mudar código, sobre o commit `d0b00f8` mais os arquivos de spec:
   - as suítes de `shared`, `backend` e `frontend`, com total, aprovados, falhas e não executados;
   - no `frontend`, `VITEST_MAX_WORKERS=2`, por causa da memória;
   - lint dos três pacotes e build do `shared`, da API e do site;
   - a lista de cada teste que falhou ou não rodou, pelo nome, com o resultado dele rodado à parte.
5. **Testes que precisam de banco.** Uma rodada separada com os que usam o banco de desenvolvimento
   comum: calendário, quadro, livros, importador de livros e foco da cena. Os da transcrição e o do
   pacote de livros ficam de fora, com o motivo no relatório: exigem outros bancos e portas, e a
   transcrição está desativada no site.
6. **Roteiro para repetir.** O relatório traz os comandos exatos, na ordem, para remontar o ambiente
   do zero. A máquina é temporária, e as próximas tasks vão precisar dele.
7. **Prévias da Cloudflare.** O relatório registra quando o autor confirmar que as prévias de branch
   estão desligadas. Quem desliga é o autor, no painel.

## Critérios de Aceite

1. `GET /health` responde com sucesso em `localhost:3100` e também pelo site, em `localhost:4300`.
2. No navegador, uma conta de teste entra, abre a campanha, abre uma ficha de agente, muda a Vida
   atual, e o valor continua lá depois de recarregar.
3. Com duas contas na mesma ficha, a mudança de uma aparece na outra sem recarregar.
4. As calculadoras e a página de Regras abrem. As telas dos itens 2 e 4 são vistas em `1920×1080` e
   `360×800`. Não há mudança visual a aprovar: a conferência é só de funcionamento.
5. Durante a conferência, o navegador e a API não chamam nenhum endereço de produção: banco em
   `localhost`, imagens em disco e nenhuma requisição ao endereço público da API.
6. O relatório traz os números das três suítes ao lado dos do ensaio de 23/12 (1.403 no `shared`;
   1.547 na API, com 102 não executados; cerca de 4.130 no site) e explica cada diferença.
7. `git status` mostra só documentação: nenhum arquivo de `shared/`, `backend/`, `frontend/` ou
   `scripts/` muda.
8. `npm run repo:test` e `npm run repo:verificar` passam.

A task só vai para `done/` com o item 7 dos entregáveis confirmado. Até lá, não há push. Os commits
locais e a m12-04 não dependem dele, só do sim do autor.

## Fora de Escopo

- Mover, renomear ou corrigir qualquer conta. É da m12-04 em diante.
- Consertar teste que já falha hoje. Falha antiga ainda não registrada vai para o `PROBLEMS.md`.
- Mudar `docker-compose.yml`, scripts, CI ou configuração para acomodar esta máquina.
- Usar o banco, as imagens, os segredos ou o endereço de produção, inclusive para leitura.
- Trazer fichas reais. Os dados são os fictícios do seed.
- Publicar o ambiente num endereço da internet. O autor acompanha por capturas de tela.
- Push, pull request ou qualquer mudança na `master`.

## Dependências

- Sim do autor para montar o ambiente (exigido pelo milestone).
- [`docs/DEVELOPMENT.md`](../../DEVELOPMENT.md) e a skill `verify`, para subir e conferir a aplicação.
- Não depende da m12-01 nem da m12-02.

## Riscos e Mitigação

| Risco | Como evitar |
| --- | --- |
| O site compilado para produção traz o endereço público da API | O build só mede se compila. O que abre no navegador é o modo de desenvolvimento, que fala só com `localhost` |
| Faltar memória na suíte do site, como no ensaio | Dois processos por vez, sem o site e a API ligados durante a medição |
| Um teste que falha às vezes parecer defeito da m12-04 | O relatório guarda os nomes, não só o total, e o resultado de cada falha rodada à parte |
| A máquina ser desligada no meio | Cópia dos commits fora dela depois de cada commit, e o roteiro do entregável 6 |
