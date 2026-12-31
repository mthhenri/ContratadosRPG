import { Client } from 'pg';
import configuracao from '../../knexfile';
import { capturarConsultas } from './capturar-consultas';

/** Valores que existem no banco de `popular.sql`; o resto recebe um valor simples do tipo pedido. */
const VALORES: Record<string, string> = {
  campanhaId: '2', fichaId: '301', usuarioId: '8', usuarioAtivoId: '8', usuarioAutorId: '8',
  quadro: 'JOGADOR', organizacao: 'MESTRE', motor: 'V4', codigo: 'sistema', tipoJogador: 'JOGADOR',
  papelMestre: 'MESTRE', papelJogador: 'JOGADOR', papelEspectador: 'ESPECTADOR', visibilidadePublica: 'PUBLICA',
  ehMestre: 'true', incluirCenaPlanejada: 'true', incluirCenaEncerrada: 'true', apenasRevelados: 'false',
  statusEncerrado: 'ENCERRADO', statusAtiva: 'ATIVA', statusCenaAtiva: 'ATIVA',
  statusCenaPlanejada: 'PLANEJADA', statusCenaEncerrada: 'ENCERRADA',
  itensPorPagina: '20', limite: '20', deslocamento: '0', trechoMaximo: '400',
  inicioData: '2026-01-01', fimData: '2026-12-31', inicio: '2026-01-01', fim: '2026-12-31',
};
const LIMITE_MS = Number(process.argv[2] ?? 4);

interface Plano { 'Node Type': string; 'Relation Name'?: string; Filter?: string; Plans?: Plano[] }
interface Consulta { metodo: string; sql: string; parametros: string[] }

/**
 * Lista as consultas dos repositórios que não têm índice que sirva e as que passam do limite de tempo.
 * Uso, com o banco de `popular.sql`: `npm run indices:medir -- [limite em ms]`.
 */
async function main(): Promise<void> {
  const { host } = configuracao.connection as { host?: string };
  if (host !== 'localhost' && host !== '127.0.0.1') {
    throw new Error(`Medida recusada: DB_HOST deve apontar para esta máquina (veio "${host}").`);
  }
  const consultas = new Map<string, Consulta>();
  for (const { metodo, sql } of await capturarConsultas()) {
    const { texto, parametros } = numerarParametros(sql);
    if (!consultas.has(texto)) consultas.set(texto, { metodo, sql: texto, parametros });
  }
  const banco = new Client(configuracao.connection as ConstructorParameters<typeof Client>[0]);
  await banco.connect();
  try {
    await listarSemIndice(banco, [...consultas.values()]);
    await medirTempos(banco, [...consultas.values()]);
  } finally {
    await banco.end();
  }
}

/** Troca `:nome` por `$1`, `$2`… sem tocar no que está entre aspas nem nas conversões `::tipo`. */
function numerarParametros(sql: string): { texto: string; parametros: string[] } {
  const parametros: string[] = [];
  const texto = sql.replace(/('(?:[^']|'')*')|(?<![:\w]):([a-zA-Z_]\w*)/g, (tudo, aspas, nome: string) => {
    if (aspas) return tudo;
    if (!parametros.includes(nome)) parametros.push(nome);
    return `$${parametros.indexOf(nome) + 1}`;
  });
  return { texto, parametros };
}

/** Com a leitura de tabela inteira desligada, só a usa quem não tem índice nenhum. */
async function listarSemIndice(banco: Client, consultas: Consulta[]): Promise<void> {
  await banco.query('SET enable_seqscan = off');
  const semIndice: string[] = [];
  let semPlano = 0;
  for (const { metodo, sql } of consultas) {
    try {
      const { rows } = await banco.query(`EXPLAIN (GENERIC_PLAN, FORMAT JSON) ${sql}`);
      for (const { tabela, filtro } of acharLeiturasInteiras(rows[0]['QUERY PLAN'][0].Plan)) {
        semIndice.push(`  ${tabela} em ${metodo}: ${filtro.slice(0, 160)}`);
      }
    } catch (erro) {
      semPlano++;
      console.log(`Sem plano: ${metodo} (${(erro as Error).message})`);
    }
  }
  await banco.query('RESET enable_seqscan');
  console.log(`${consultas.length} consultas diferentes, ${semPlano} sem plano.`);
  console.log(`Sem índice que sirva: ${semIndice.length}`);
  semIndice.sort().forEach((linha) => console.log(linha));
}

/** As `tipo_*` ficam de fora: têm poucas linhas, e ler tudo é o caminho mais rápido. */
function acharLeiturasInteiras(plano: Plano): { tabela: string; filtro: string }[] {
  const tabela = plano['Relation Name'] ?? '';
  const esta = plano['Node Type'] === 'Seq Scan' && !tabela.startsWith('tipo_')
    ? [{ tabela, filtro: plano.Filter ?? 'sem filtro' }] : [];
  return [...esta, ...(plano.Plans ?? []).flatMap(acharLeiturasInteiras)];
}

/** Roda cada consulta três vezes dentro de uma transação desfeita e fica com o tempo do meio. */
async function medirTempos(banco: Client, consultas: Consulta[]): Promise<void> {
  const tempos: { metodo: string; ms: number }[] = [];
  let recusadas = 0;
  for (const [posicao, { metodo, sql, parametros }] of consultas.entries()) {
    const nome = `consulta_${posicao}`;
    await banco.query('BEGIN');
    try {
      await banco.query(`PREPARE ${nome} AS ${sql}`);
      const { rows } = await banco.query(
        `SELECT parameter_types::text[] AS tipos FROM pg_prepared_statements WHERE name = '${nome}'`);
      const valores = parametros.map((parametro, i) => escolherValor(parametro, rows[0].tipos[i]));
      const executar = `EXECUTE ${nome}${valores.length ? `(${valores.join(', ')})` : ''}`;
      const medidas: number[] = [];
      for (let vez = 0; vez < 3; vez++) {
        await banco.query('SAVEPOINT vez');
        const plano = await banco.query(`EXPLAIN (ANALYZE, FORMAT JSON) ${executar}`);
        medidas.push(plano.rows[0]['QUERY PLAN'][0]['Execution Time']);
        await banco.query('ROLLBACK TO vez');
      }
      tempos.push({ metodo, ms: medidas.sort((a, b) => a - b)[1] });
    } catch {
      recusadas++;
    } finally {
      await banco.query('ROLLBACK');
    }
  }
  const lentas = tempos.filter(({ ms }) => ms > LIMITE_MS).sort((a, b) => b.ms - a.ms);
  console.log(`${tempos.length} medidas, ${recusadas} gravações que os dados inventados não aceitam.`);
  console.log(`Acima de ${LIMITE_MS} ms: ${lentas.length}`);
  lentas.forEach(({ metodo, ms }) => console.log(`  ${ms.toFixed(1)} ms ${metodo}`));
}

function escolherValor(parametro: string, tipo: string): string {
  const escolher = (): string => {
    if (parametro in VALORES) return VALORES[parametro];
    if (/termo|consulta|busca/i.test(parametro)) return 'missao';
    if (/^(integer|bigint|smallint|numeric|double precision)$/.test(tipo)) return '1';
    if (tipo === 'boolean') return 'false';
    if (tipo === 'date' || tipo.startsWith('timestamp')) return '2026-05-01';
    if (tipo === 'uuid') return '00000000-0000-0000-0000-000000000000';
    if (tipo === 'jsonb' || tipo.endsWith('[]')) return '{}';
    return tipo === 'bytea' ? '\\x00' : 'x';
  };
  return `'${escolher()}'`;
}

void main();
