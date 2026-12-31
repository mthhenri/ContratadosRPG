import { readFileSync, writeFileSync } from 'node:fs';
import { abrirBancoLocal } from './banco';

/** Por tabela: as colunas lidas e o resumo de cada linha, pelo ID. */
type Foto = Record<string, { colunas: string[]; linhas: Record<string, string> }>;

/**
 * Guarda um resumo de cada linha do banco e compara com uma foto anterior, para mostrar o que as
 * migrations mudaram no conteúdo. Uso: `ts-node tools/rehearsal/fotografar-banco.ts <nova.json> [anterior.json]`.
 */
async function main(): Promise<void> {
  const [destino, anterior] = process.argv.slice(2);
  if (!destino) throw new Error('Informe o arquivo da foto.');
  const referencia: Foto | null = anterior ? (JSON.parse(readFileSync(anterior, 'utf8')) as Foto) : null;
  const foto = await fotografar(referencia);
  writeFileSync(destino, JSON.stringify(foto));
  if (referencia) comparar(referencia, foto);
}

/** Com referência, lê só as colunas que ela tinha: coluna nova não conta como mudança. */
async function fotografar(referencia: Foto | null): Promise<Foto> {
  const banco = abrirBancoLocal();
  try {
    const { rows } = await banco.raw(`
      SELECT table_name AS tabela, array_agg(column_name::text ORDER BY ordinal_position) AS colunas
        FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name NOT LIKE 'knex%'
       GROUP BY table_name ORDER BY table_name`);
    const foto: Foto = {};
    for (const { tabela, colunas: atuais } of rows as { tabela: string; colunas: string[] }[]) {
      const colunas = (referencia?.[tabela]?.colunas ?? atuais).filter((coluna) => atuais.includes(coluna));
      const lista = colunas.map((coluna) => `"${coluna}"`).join(', ');
      const linhas = await banco.raw(`SELECT id, md5(ROW(${lista})::text) AS resumo FROM "${tabela}"`);
      foto[tabela] = {
        colunas,
        linhas: Object.fromEntries(linhas.rows.map((linha) => [linha.id, linha.resumo])),
      };
    }
    return foto;
  } finally {
    await banco.destroy();
  }
}

function comparar(antes: Foto, depois: Foto): void {
  const listar = (nomes: string[]) => nomes.join(', ') || 'nenhuma';
  console.log('Tabelas que saíram:', listar(Object.keys(antes).filter((tabela) => !depois[tabela])));
  console.log('Tabelas novas:', listar(Object.keys(depois).filter((tabela) => !antes[tabela])));
  let comparadas = 0;
  for (const [tabela, { colunas, linhas }] of Object.entries(antes)) {
    if (!depois[tabela]) continue;
    const novas = depois[tabela].linhas;
    const sumiu = colunas.filter((coluna) => !depois[tabela].colunas.includes(coluna));
    const ids = Object.keys(linhas);
    comparadas += ids.length;
    const perdidas = ids.filter((id) => !(id in novas));
    const mudadas = ids.filter((id) => id in novas && novas[id] !== linhas[id]);
    const criadas = Object.keys(novas).filter((id) => !(id in linhas));
    if (sumiu.length) console.log(`${tabela}: colunas que saíram: ${sumiu.join(', ')}`);
    if (perdidas.length || mudadas.length || criadas.length) {
      console.log(
        `${tabela}: ${mudadas.length} mudadas (${mudadas.slice(0, 5).join(', ')}), ` +
          `${perdidas.length} perdidas, ${criadas.length} criadas`,
      );
    }
  }
  console.log(`${comparadas} linhas comparadas.`);
}

void main();
