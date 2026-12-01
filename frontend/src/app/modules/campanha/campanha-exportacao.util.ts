import { TipoFichaEnum } from '@contratados-rpg/shared/enums';

import { type FichaArquivo, nomeArquivoFichaExportada } from '../ficha/ficha-arquivo-json';

const PASTA: Record<FichaArquivo['tipo'], string> = {
  [TipoFichaEnum.JOGADOR]: 'agentes',
  [TipoFichaEnum.CRIATURA]: 'criaturas',
  [TipoFichaEnum.NPC]: 'npcs',
};

/** Caminho dentro do ZIP → ficha. Nome repetido na mesma pasta ganha `-2`, `-3`… */
export function montarEntradasZipFichas(
  fichas: readonly FichaArquivo[],
): Record<string, FichaArquivo> {
  const entradas: Record<string, FichaArquivo> = {};
  for (const ficha of fichas) {
    const base = `${PASTA[ficha.tipo]}/${nomeArquivoFichaExportada(ficha).replace(/\.json$/, '')}`;
    let caminho = `${base}.json`;
    for (let sufixo = 2; caminho in entradas; sufixo++) {
      caminho = `${base}-${sufixo}.json`;
    }
    entradas[caminho] = ficha;
  }
  return entradas;
}

/** `campanha-<nome>-<AAAA-MM-DD>.zip`, com a data local de quem exporta. */
export function nomeArquivoCampanhaZip(nomeNormalizado: string, data: Date): string {
  const doisDigitos = (valor: number) => String(valor).padStart(2, '0');
  const dia = `${data.getFullYear()}-${doisDigitos(data.getMonth() + 1)}-${doisDigitos(data.getDate())}`;
  return `campanha-${nomeNormalizado}-${dia}.zip`;
}
