# Medição dos índices

Mostra quais consultas dos repositórios não têm índice que sirva e quais passam do limite de tempo. Rode ao criar um
filtro novo ou mudar uma consulta (SYSTEM.SPEC §10.2, regra 14).

1. Crie um banco local vazio, por exemplo `indices`, e rode nele só as migrations, sem seed:
   `DB_NOME=indices npm run db:migrate --workspace=backend`.
2. Encha com os dados inventados: `psql -d indices -f backend/tools/indices/popular.sql`. Leva uns 15 segundos e recusa um
   banco que já tenha campanhas.
3. Meça: `DB_NOME=indices npm run indices:medir --workspace=backend`. O limite é 4 ms; para outro, acrescente `-- 10`.

`capturar-consultas.ts` chama cada método dos repositórios com uma conexão falsa, que guarda o SQL em vez de executar.
Método novo entra sozinho. O repositório genérico (`backend/src/core/generico/`) ainda não: as consultas dele, hoje só as de
usuário, ficam fora da medição. As gravações rodam e são desfeitas.

O que já se espera ver, medido em 30/12/2026:

- **Sem plano:** `QuadroRepository.contar`, que recebe o nome da tabela.
- **Sem índice:** a lista de usuários da gestão e a importação do livro, em tabelas pequenas.
- **Acima de 4 ms:** o total do histórico público (cerca de 12 ms, numa campanha com 60 mil rolagens) e a importação do
  livro, que só roda ao publicar regras. Entre 4 e 8 ms, algumas entram e saem da lista conforme a máquina.
