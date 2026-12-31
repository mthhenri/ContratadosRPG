import { acharMesa, ClienteApi, entrar, exigirApiLocal, LOGINS } from './api';

/**
 * Lê e grava sem parar, para rodar junto com as migrations e mostrar se alguém sentiria a troca.
 * Uso: `ts-node tools/rehearsal/carregar-api.ts <api> <segundos>`.
 */
async function main(): Promise<void> {
  const base = exigirApiLocal(process.argv[2]);
  const mestre = new ClienteApi(base, await entrar(base, LOGINS[0]));
  const { campanhaId, fichaId } = await acharMesa(mestre);
  const fim = Date.now() + Number(process.argv[3] ?? 10) * 1000;
  let maisLento = { ms: 0, caminho: '' };

  const medir = async (metodo: string, caminho: string, corpo?: unknown) => {
    const inicio = performance.now();
    await mestre.pedir(metodo, caminho, corpo);
    const ms = Math.round(performance.now() - inicio);
    if (ms > maisLento.ms) maisLento = { ms, caminho };
  };

  for (let volta = 0; Date.now() < fim; volta++) {
    await medir('PATCH', `/ficha/${fichaId}/vitalidade`, { vidaAtual: 5 + (volta % 5) });
    await medir('GET', `/campanha/${campanhaId}/rolagem`);
    await medir('POST', `/ficha/${fichaId}/rolagem`, {
      rotulo: 'Durante a troca', formula: '1d6', visibilidade: 'PUBLICA', resultado: { total: 1, dados: [] },
    });
    await new Promise((seguir) => setTimeout(seguir, 25));
  }
  console.log(`${mestre.ok} pedidos certos, ${mestre.falhas} com erro.`);
  console.log(`Mais lento: ${maisLento.ms} ms em ${maisLento.caminho}. Ficha mexida: ${fichaId}.`);
  process.exitCode = mestre.falhas ? 1 : 0;
}

void main();
