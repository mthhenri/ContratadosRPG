import { QuadroAncoraTipoEnum } from '../enums';

/**
 * Limites do quadro de investigação, compartilhados pelas camadas: o cliente valida antes de enviar,
 * o backend valida de verdade e a migration `0042` espelha os textos.
 */
export const QUADRO_NOTA_TITULO_MAXIMO = 120;
export const QUADRO_NOTA_CONTEUDO_MAXIMO = 10_000;
export const QUADRO_CATEGORIA_NOME_MAXIMO = 40;
export const QUADRO_ZONA_NOME_MAXIMO = 60;
export const QUADRO_FIO_ROTULO_MAXIMO = 60;
/** Começo do texto de um documento mostrado no papel. */
export const QUADRO_DOCUMENTO_TRECHO_MAXIMO = 280;

/** Limites por quadro. */
export const QUADRO_LUGARES_MAXIMO = 500;
export const QUADRO_FIOS_MAXIMO = 1_000;
export const QUADRO_ZONAS_MAXIMO = 50;
export const QUADRO_CATEGORIAS_MAXIMO = 20;

/** Rotação do papel, em graus, para cada lado. */
export const QUADRO_ROTACAO_MAXIMA = 3;
/** Posições vão de −limite a +limite, em pixels do quadro. */
export const QUADRO_POSICAO_LIMITE = 100_000;
/** Largura do papel por forma; o servidor a atribui ao prender o item. */
export const QUADRO_LUGAR_LARGURAS = {
  NOTA: 250,
  DOCUMENTO: 270,
  FOTO: 250,
  PAGINA: 340,
} as const;
/** Faixa da largura de uma zona (usada pela linha do tempo). */
export const QUADRO_ZONA_LARGURA_MINIMA = 200;
export const QUADRO_ZONA_LARGURA_MAXIMA = 10_000;

export const QUADRO_ANCORA_CITACAO_MAXIMA = 500;
export const QUADRO_ANCORA_INDICE_MAXIMO = 10_000;
export const QUADRO_ANCORA_ROTULO_MAXIMO = 40;

function ehTexto(valor: unknown, maximo: number): boolean {
  return typeof valor === 'string' && valor.length <= maximo;
}

function ehFracao(valor: unknown): boolean {
  return typeof valor === 'number' && Number.isFinite(valor) && valor >= 0 && valor <= 1;
}

/**
 * Forma da âncora de um fio (colunas `ancora_origem` e `ancora_destino`). `TRECHO` aponta para um
 * pedaço de página (a citação mais o índice do bloco, ver `quadro.trecho.ts`); `PONTO`, para um
 * ponto normalizado sobre a imagem de uma foto, preenchido pela `quadro-05`.
 */
export function validarQuadroAncora(valor: unknown): boolean {
  if (typeof valor !== 'object' || valor === null) {
    return false;
  }
  const ancora = valor as Record<string, unknown>;
  if (ancora['tipo'] === QuadroAncoraTipoEnum.TRECHO) {
    const indiceBloco = ancora['indiceBloco'];
    return (
      ehTexto(ancora['citacao'], QUADRO_ANCORA_CITACAO_MAXIMA) &&
      // Meio emoji faz o PostgreSQL recusar o JSONB.
      !/\p{Surrogate}/u.test(ancora['citacao'] as string) &&
      (ancora['citacao'] as string).trim().length > 0 &&
      Number.isInteger(indiceBloco) &&
      (indiceBloco as number) >= 0 &&
      (indiceBloco as number) <= QUADRO_ANCORA_INDICE_MAXIMO
    );
  }
  if (ancora['tipo'] === QuadroAncoraTipoEnum.PONTO) {
    const rotulo = ancora['rotulo'];
    return (
      ehFracao(ancora['x']) &&
      ehFracao(ancora['y']) &&
      (rotulo === null ||
        (ehTexto(rotulo, QUADRO_ANCORA_ROTULO_MAXIMO) && !/\p{Surrogate}/u.test(rotulo as string)))
    );
  }
  return false;
}
