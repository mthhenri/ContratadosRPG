import type { ParcelaDto } from "@contratados-rpg/shared/motores/v5/comum";

/** Um pedaço da barra. `parcela` diz a cor; o que foi tirado aparece vazado, no fim. */
export interface PedacoBarra {
  readonly parcela: number;
  readonly tamanho: number;
  readonly tirado: boolean;
}

/**
 * A conta em pedaços proporcionais. O que tira valor encurta o fim dos positivos e aparece vazado
 * depois deles: a parte cheia da barra é o total.
 */
export function montarBarra(parcelas: readonly ParcelaDto[]): readonly PedacoBarra[] {
  let aCortar = parcelas.reduce((soma, { valor }) => soma + Math.max(0, -valor), 0);
  const cheios = parcelas
    .map(({ valor }, parcela) => ({ parcela, tamanho: Math.max(0, valor), tirado: false }))
    .reverse()
    .map((pedaco) => {
      const corte = Math.min(aCortar, pedaco.tamanho);
      aCortar -= corte;
      return { ...pedaco, tamanho: pedaco.tamanho - corte };
    })
    .reverse();
  const vazados = parcelas
    .map(({ valor }, parcela) => ({ parcela, tamanho: Math.max(0, -valor), tirado: true }));
  return [...cheios, ...vazados].filter(({ tamanho }) => tamanho > 0);
}
