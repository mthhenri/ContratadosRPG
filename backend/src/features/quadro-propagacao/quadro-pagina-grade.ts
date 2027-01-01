/**
 * Grade da zona "Do Caderno": onde cai a página que nasce fora do quadro. Funções puras. A migration
 * `0044` usa as mesmas medidas.
 */

export const QUADRO_ZONA_DO_CADERNO = "Do Caderno";
/** Zona onde cai o documento revelado pelo mestre quando não há espaço livre. */
export const QUADRO_ZONA_DO_MESTRE = "Do mestre";

const COLUNAS = 4;
const PASSO_X = 380;
const PASSO_Y = 420;
/** Distância entre a etiqueta da zona e a primeira linha. */
const RECUO_Y = 90;
/** Folga entre a zona nova e o que o quadro já tem. */
const FOLGA_ABAIXO = 480;

interface Ponto {
    readonly posicaoX: number;
    readonly posicaoY: number;
}

/** Onde nasce a zona: abaixo de tudo o que o quadro já tem, alinhada à esquerda. */
export function posicionarZonaDoCaderno(ocupados: readonly Ponto[]): Ponto {
    let esquerda = 0;
    let base = 0;

    for (const [indice, ponto] of ocupados.entries()) {
        esquerda = indice === 0 ? ponto.posicaoX : Math.min(esquerda, ponto.posicaoX);
        base = indice === 0 ? ponto.posicaoY : Math.max(base, ponto.posicaoY);
    }

    const posicao: Ponto = {
        posicaoX: esquerda,
        posicaoY: ocupados.length === 0 ? 0 : base + FOLGA_ABAIXO,
    };

    return posicao;
}

/** O que um item cobre no quadro, em tamanho estimado: o servidor não mede o papel desenhado. */
export interface AreaOcupada extends Ponto {
    readonly largura: number;
    readonly altura: number;
}

/** Tamanho do documento que se quer encaixar, e a folga em volta dele. */
const PAPEL_LARGURA = 270;
const PAPEL_ALTURA = 340;
const FOLGA = 20;
const PASSO = 90;

/** O papel que começasse nesse ponto cobriria alguma área ocupada. */
function cobreAlguma(ponto: Ponto, ocupados: readonly AreaOcupada[]): boolean {
    for (const area of ocupados) {
        const cruzaNaLargura =
            ponto.posicaoX < area.posicaoX + area.largura + FOLGA &&
            ponto.posicaoX + PAPEL_LARGURA + FOLGA > area.posicaoX;
        const cruzaNaAltura =
            ponto.posicaoY < area.posicaoY + area.altura + FOLGA &&
            ponto.posicaoY + PAPEL_ALTURA + FOLGA > area.posicaoY;

        if (cruzaNaLargura && cruzaNaAltura) {
            return true;
        }
    }

    return false;
}

/**
 * Um espaço livre dentro da região que o quadro já ocupa, que é o que "Ver tudo" enquadra: o servidor
 * não sabe o que cada pessoa está vendo. `null` quando nada cabe; quadro vazio usa a origem.
 */
export function escolherAreaLivre(ocupados: readonly AreaOcupada[]): Ponto | null {
    if (ocupados.length === 0) {
        const origem: Ponto = {
            posicaoX: 0,
            posicaoY: 0,
        };

        return origem;
    }

    // Os limites do que já está ocupado.
    let minX = Number.POSITIVE_INFINITY;
    let minY = Number.POSITIVE_INFINITY;
    let maxX = Number.NEGATIVE_INFINITY;
    let maxY = Number.NEGATIVE_INFINITY;

    for (const area of ocupados) {
        minX = Math.min(minX, area.posicaoX);
        minY = Math.min(minY, area.posicaoY);
        maxX = Math.max(maxX, area.posicaoX + area.largura);
        maxY = Math.max(maxY, area.posicaoY + area.altura);
    }

    // A primeira vaga, lendo linha por linha.
    for (let posicaoY = minY; posicaoY + PAPEL_ALTURA <= maxY; posicaoY += PASSO) {
        for (let posicaoX = minX; posicaoX + PAPEL_LARGURA <= maxX; posicaoX += PASSO) {
            const ponto: Ponto = {
                posicaoX: posicaoX,
                posicaoY: posicaoY,
            };

            if (!cobreAlguma(ponto, ocupados)) {
                return ponto;
            }
        }
    }

    return null;
}

/** Já há um lugar sobre essa casa da grade. */
function casaOcupada(casa: Ponto, lugares: readonly Ponto[]): boolean {
    for (const lugar of lugares) {
        const pertoNaLargura = Math.abs(lugar.posicaoX - casa.posicaoX) < PASSO_X / 2;
        const pertoNaAltura = Math.abs(lugar.posicaoY - casa.posicaoY) < PASSO_Y / 2;

        if (pertoNaLargura && pertoNaAltura) {
            return true;
        }
    }

    return false;
}

/** A primeira casa livre da grade, lendo linha por linha. */
export function escolherCasaDaGrade(zona: Ponto, lugares: readonly Ponto[]): Ponto {
    for (let indice = 0; ; indice += 1) {
        const casa: Ponto = {
            posicaoX: zona.posicaoX + (indice % COLUNAS) * PASSO_X,
            posicaoY: zona.posicaoY + RECUO_Y + Math.floor(indice / COLUNAS) * PASSO_Y,
        };

        if (!casaOcupada(casa, lugares)) {
            return casa;
        }
    }
}
