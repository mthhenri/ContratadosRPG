import { abrirBancoLocal } from './banco';
import { entrar, exigirApiLocal, LOGINS, type Resposta } from './api';

/** Rotas de leitura que o ensaio não cobre: saíram, gravam sessão ou leem arquivo de fora do banco. */
const ROTAS_FORA = /transcri|impersona|passagem|patchnote|\/health/;
const TERMOS = ['quarentena', 'munições', 'relatório'];

/**
 * Faz as mesmas leituras nas duas APIs, com as quatro contas do seed, e lista o que veio diferente.
 * As rotas saem do OpenAPI da API de hoje. Uso: `ts-node tools/rehearsal/comparar-apis.ts <api de hoje> <api nova>`.
 */
async function main(): Promise<void> {
  const [hoje, nova] = [exigirApiLocal(process.argv[2]), exigirApiLocal(process.argv[3])];
  const caminhos = await montarCaminhos(hoje);
  const diferencas = new Map<string, { vezes: number; exemplo: string }>();
  let leituras = 0;
  let iguais = 0;

  for (const login of LOGINS) {
    const [tokenHoje, tokenNova] = [await entrar(hoje, login), await entrar(nova, login)];
    for (let i = 0; i < caminhos.length; i += 8) {
      await Promise.all(
        caminhos.slice(i, i + 8).map(async (caminho) => {
          const [a, b] = await Promise.all([ler(hoje, tokenHoje, caminho), ler(nova, tokenNova, caminho)]);
          const achadas = diferir(a, b);
          leituras++;
          if (!achadas.length) iguais++;
          for (const achada of achadas) {
            const chave = `${caminho.replace(/\d+/g, 'N').replace(/\?.*/, '')} ${achada}`;
            const vezes = (diferencas.get(chave)?.vezes ?? 0) + 1;
            diferencas.set(chave, { vezes, exemplo: `${caminho} com ${login}` });
          }
        }),
      );
    }
  }
  for (const [chave, { vezes, exemplo }] of diferencas) console.log(`${vezes}x ${chave} (${exemplo})`);
  console.log(`${leituras} leituras, ${iguais} iguais por completo.`);
}

async function ler(base: string, token: string, caminho: string): Promise<Resposta> {
  const resposta = await fetch(base + caminho, { headers: { authorization: `Bearer ${token}` } });
  return { situacao: resposta.status, corpo: await resposta.json().catch(() => null) };
}

/** Preenche cada rota com os IDs que existem no banco. */
async function montarCaminhos(base: string): Promise<string[]> {
  const especificacao = (await (await fetch(`${base}/api/docs-json`)).json()) as Resposta;
  const banco = abrirBancoLocal();
  const listarIds = async (tabela: string): Promise<number[]> =>
    (await banco(tabela).select('id').orderBy('id')).map(({ id }) => id as number);
  const listarFichas = async (tipo: string): Promise<number[]> =>
    (await banco('ficha as f').join('tipo_ficha as t', 't.id', 'f.tipo_ficha_id').where('t.codigo', tipo)
      .select('f.id')).map(({ id }) => id as number);
  try {
    const usuarios = await listarIds('usuario');
    const campanhas = await listarIds('campanha');
    const ids: Record<string, (string | number)[]> = {
      '/ficha/criatura': await listarFichas('CRIATURA'),
      '/ficha/npc': await listarFichas('NPC'),
      '/ficha': await listarFichas('JOGADOR'),
      '/campanha': campanhas,
      '/cena': await listarIds('cena'),
      '/encontro': await listarIds('encontro'),
      '/documento': await listarIds('documento'),
      '/pagina-caderno': await listarIds('pagina_caderno'),
      '/usuario': usuarios,
      '/livros': ['sistema'],
    };
    const caminhos: string[] = [];
    for (const [rota, metodos] of Object.entries<Resposta>(especificacao.paths)) {
      if (!metodos.get || ROTAS_FORA.test(rota)) continue;
      const donos = Object.keys(ids).find((prefixo) => rota.startsWith(`${prefixo}/`));
      if (rota.includes('{') && donos === undefined) {
        console.log('Fora da comparação:', rota);
        continue;
      }
      // O primeiro parâmetro é o dono da rota; um segundo, nas prévias, é sempre uma pessoa.
      const comDono = donos !== undefined && rota.includes('{') ? ids[donos].map((id) => rota.replace(/\{\w+\}/, String(id))) : [rota];
      const completas = comDono.flatMap((caminho) =>
        caminho.includes('{') ? usuarios.map((id) => caminho.replace(/\{\w+\}/, String(id))) : [caminho]);
      caminhos.push(...completas.flatMap((caminho) => comFiltros(caminho, campanhas)));
    }
    return caminhos;
  } finally {
    await banco.destroy();
  }
}

function comFiltros(caminho: string, campanhas: number[]): string[] {
  if (caminho.endsWith('/busca')) return TERMOS.map((termo) => `${caminho}?termo=${encodeURIComponent(termo)}`);
  if (caminho === '/ficha' || caminho.includes('medias')) return campanhas.map((id) => `${caminho}?campanhaId=${id}`);
  if (caminho.endsWith('/calendario')) {
    const ano = new Date().getFullYear();
    return [caminho, `${caminho}?inicio=${ano}-01-01&fim=${ano}-12-31`];
  }
  return [caminho];
}

function diferir(a: Resposta, b: Resposta, onde = ''): string[] {
  const simples = (valor: Resposta) => valor === null || typeof valor !== 'object';
  if (simples(a) || simples(b)) {
    return a === b ? [] : [`${onde}: ${JSON.stringify(a)?.slice(0, 60)} virou ${JSON.stringify(b)?.slice(0, 60)}`];
  }
  if (Array.isArray(a) && a.length !== b.length) return [`${onde}: ${a.length} itens viraram ${b.length}`];
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap((chave) => {
    const ondeChave = `${onde}.${Array.isArray(a) ? '*' : chave}`;
    if (!(chave in a)) return [`${ondeChave}: campo novo`];
    if (!(chave in b)) return [`${ondeChave}: campo que saiu`];
    return diferir(a[chave], b[chave], ondeChave);
  });
}

void main();
