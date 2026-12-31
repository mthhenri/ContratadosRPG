import 'reflect-metadata';
import { readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

export interface ConsultaCapturada {
  /** `Repositorio.metodo` que escreveu a consulta. */
  readonly metodo: string;
  readonly sql: string;
}

const RAIZ = resolve(__dirname, '..', '..', 'src');
const TIPOS_ITEM_QUADRO = ['NOTA', 'DOCUMENTO', 'PAGINA'];

/** Tipo de item do quadro que o valor fingido devolve; alguns métodos escolhem a consulta por ele. */
let tipoItem = TIPOS_ITEM_QUADRO[0];

/**
 * Chama cada método de cada repositório com uma conexão falsa, que só guarda o SQL. Nada vai ao banco.
 */
export async function capturarConsultas(): Promise<ConsultaCapturada[]> {
  const consultas: ConsultaCapturada[] = [];
  let metodo = '';
  const conexao = {
    raw: (sql: string) => {
      consultas.push({ metodo, sql });
      return Promise.resolve({ rows: [fingir(1)], rowCount: 0 });
    },
  };

  for (const arquivo of listarRepositorios()) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const modulo = require(arquivo) as Record<string, unknown>;
    for (const [nome, Classe] of Object.entries(modulo)) {
      if (typeof Classe !== 'function' || !nome.endsWith('Repository') || nome === 'BaseRepository') continue;
      const repositorio = new (Classe as new (conexao: unknown) => Record<string, (...a: unknown[]) => unknown>)(conexao);
      for (const nomeMetodo of Object.getOwnPropertyNames(Classe.prototype)) {
        if (nomeMetodo === 'constructor') continue;
        const texto = String(repositorio[nomeMetodo]);
        for (tipoItem of /ITEM|tipoItem/.test(texto) ? TIPOS_ITEM_QUADRO : [TIPOS_ITEM_QUADRO[0]]) {
          metodo = `${nome}.${nomeMetodo}`;
          const antes = consultas.length;
          try {
            await repositorio[nomeMetodo](fingir(), fingir(), fingir());
          } catch (erro) {
            if (consultas.length === antes) console.log(`Sem SQL: ${metodo} (${(erro as Error).message.slice(0, 80)})`);
          }
        }
      }
    }
  }
  return consultas;
}

function listarRepositorios(): string[] {
  return readdirSync(RAIZ, { recursive: true, encoding: 'utf8' })
    .filter((arquivo) => arquivo.endsWith('.repository.ts'))
    .map((arquivo) => join(RAIZ, arquivo))
    .sort();
}

/** Valor que aceita qualquer uso: vira número, texto, lista de um item, função ou objeto. */
function fingir(profundidade = 0): unknown {
  const proximo = () => fingir(profundidade + 1);
  return new Proxy(function () {}, {
    apply: proximo,
    get(_alvo, chave) {
      if (chave === Symbol.toPrimitive) return (tipo: string) => (tipo === 'number' ? 1 : '1');
      if (chave === Symbol.iterator) return function* () { if (profundidade < 3) yield proximo(); };
      switch (chave) {
        case 'then': return undefined;
        case 'toJSON': case 'toString': case 'valueOf': case 'join': return () => '1';
        case 'length': case 'pagina': case 'itensPorPagina': case 'limite': return 1;
        case 'map': case 'flatMap': return (usar: (valor: unknown, posicao: number) => unknown) =>
          chave === 'map' ? [usar(proximo(), 0)] : usar(proximo(), 0);
        case 'filter': return () => [proximo()];
        case 'termo': return 'missao antiga';
        case 'tipoItem': return tipoItem;
        default: return proximo();
      }
    },
  });
}
