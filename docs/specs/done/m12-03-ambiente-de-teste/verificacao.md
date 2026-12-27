# Verificação — m12-03, ambiente de teste

> 2026-12-27, sobre `7cce0e11` (`d0b00f8` mais os três arquivos de spec). Nenhum arquivo de código,
> script ou configuração mudou. Logs, JSON dos testes e capturas ficam em
> `.artifacts/m12-03-ambiente-de-teste/`, só na máquina em que rodou: **não vêm no clone**.

## Máquina

Linux, 4 processadores, 15 GB de memória, Node 22.24.0, Docker 29.10.2, `postgres:16` pelo
`docker-compose.yml`. O PostgreSQL instalado na máquina não foi necessário.

## Roteiro para remontar

```bash
git clone https://github.com/mthhenri/ContratadosRPG && cd ContratadosRPG && git checkout contratados-5
npm ci                                   # também compila o shared
sed "s/^JWT_SECRETO=.*/JWT_SECRETO=$(openssl rand -hex 32)/" .env.example > .env
dockerd &                                # só se o Docker não estiver ligado
npm run db:up
npm run db:migrate
npm run db:seed:dev
npm run regras:importar --workspace=backend -- --usuario=1
npm run backend:dev                      # em outro terminal: localhost:3100
npm run frontend:dev                     # em outro terminal: localhost:4300
```

O `--usuario=1` é o id de `senhor.contratados` num banco recém-criado. A senha dessa conta não faz
parte do seed; use `codex.dev`, mestre da Campanha do Codex, e `jogador.stub.1`. Senhas em
[`DEVELOPMENT.md`](../../../DEVELOPMENT.md#contas-padrão).

Medição, com a API e o site desligados:

```bash
(cd shared && npx vitest run)
(cd backend && npx vitest run)
VITEST_MAX_WORKERS=2 npm run test --workspace=frontend -- --watch=false
(cd backend && TESTAR_POSTGRES_CALENDARIO=1 TESTAR_POSTGRES_QUADRO=1 TESTAR_POSTGRES_LIVRO=1 \
  TESTAR_POSTGRES_FOCO=1 npx vitest run calendario-postgres quadro-postgres livro-postgres \
  importador-postgres cena-documento.repository)
```

Para guardar o resultado por nome de teste, acrescente `--reporter=default --reporter=json
--outputFile.json=<arquivo>` no `shared` e na API, ou `--reporters=default --reporters=json
--output-file=<arquivo>` no site.

## Base de comparação da m12-04

| Suíte | Arquivos | Total | Passaram | Falharam | Não rodaram | Ensaio de 23/12 |
| --- | --- | --- | --- | --- | --- | --- |
| `shared` | 84 | 1.403 | 1.403 | 0 | 0 | 1.403 |
| API | 101 | 1.649 | 1.547 | 0 | 102 | 1.547, com 102 sem rodar |
| Site, regras (`test:regras`) | 8 | 89 | 89 | 0 | 0 | não separado |
| Site, Angular | 342 | 4.144 | 4.141 | 3 | 0 | cerca de 4.130, com 1 arquivo sem terminar |

`shared` e API repetem o ensaio. No site, a diferença é que desta vez os 342 arquivos terminaram. A
suíte levou 9 min 34 s, e a menor memória livre foi de 1,8 GB.

### As três falhas do site

As três passaram quando os dois arquivos rodaram à parte (38 de 38):

- `shared/ui/ficha-termo/ficha-termo.component.spec.ts`: "faixa na cor do tipo; composto divide a
  faixa; compacta sem tipo fica neutra". Passou do limite de 5 segundos.
- `painel-sem-iniciativa-mestre.page.spec.ts`: "com a Biblioteca recolhida, a Mesa põe agentes e
  rolagens lado a lado" e "agentes e rolagens fecham cada um pelo próprio botão e reabrem pela barra".
  O botão esperado não estava na tela. Causa não investigada.

São anteriores a esta task e estão no `PROBLEMS.md`, `P-151`. Na m12-04, uma falha só conta como
regressão se continuar quando o arquivo rodar à parte. A exceção não tratada da `P-144` não apareceu.

### Os 102 testes da API que pedem banco

- **14 rodaram contra o banco de teste e passaram:** livros (10), importador de livros (1),
  calendário (1), quadro (1) e foco da cena (1).
- **88 não rodaram:** transcrição (87), desativada no site e com banco e portas próprios, e pacote de
  livros (1), que exige outro PostgreSQL na porta 5434.

### Lint e build

| Pacote | Lint | Build |
| --- | --- | --- |
| `shared` | 0 erros, 6.388 avisos | compila |
| API | 0 erros, 6.311 avisos | compila |
| Site | 0 erros, 34.080 avisos | compila, com o aviso de tamanho inicial já conhecido (610 kB; `P-004`) |

`npm run repo:test`: 14 de 14.

## O site em uso

Chrome, com o site em modo de desenvolvimento. Duas contas ao mesmo tempo, jogador e mestre da mesma
campanha, na mesma ficha.

| Critério | Resultado |
| --- | --- |
| `GET /health` na API e pelo site | sucesso nos dois, versão 1.14.0 |
| Entrar, abrir a campanha e a ficha | sem erro |
| Reduzir a Vida | de 41 para 40, salvo com resposta 200, e continua 40 depois de recarregar |
| Tempo real | o mestre viu 40 sem recarregar a página |
| Calculadoras | as sete telas de Simulação abrem em `1920×1080` e `360×800`, sem erro nem transbordo |
| Regras | Sistema 4.1.4 e Guia 4.2.0, os da fonte inicial, abrem nos dois tamanhos |
| Erros no navegador ou respostas 4xx/5xx | nenhum |

**Produção:** a API só tinha conexões com o banco local. O navegador só tentou sair da máquina para
buscar fontes no Google Fonts, e o pedido foi bloqueado; por isso as letras das capturas podem diferir
das do site no ar.

## Prévias da Cloudflare

O autor confirmou em 27/12/2026 que desligou as prévias de branch. Só depois disso a `contratados-5`
foi enviada ao GitHub. O commit enviado não recebeu nenhuma verificação da Cloudflare, enquanto o da
`master` tem a dela.

## Limites

- O `docker-compose.yml` publica a porta do banco em todas as interfaces da máquina, não só em
  `localhost`. Aqui a máquina é isolada, e mudar o arquivo está fora do escopo.
- Só Chrome. Não é uma aprovação visual: a conferência foi de funcionamento.
- Uma rodada completa de cada suíte. As falhas intermitentes do site podem ser outras na próxima.
