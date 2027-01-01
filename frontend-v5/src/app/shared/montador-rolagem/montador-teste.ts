import { converterAtributoEmDados, ATRIBUTOS_FISICOS, ATRIBUTOS_MENTAIS, type Atributos }
  from "@contratados-rpg/shared/motores/v5/atributos";
import type { AtributoEnum } from "@contratados-rpg/shared/motores/v5/enums";
import {
  escreverSigla, type ExpressaoPecasDto, type PecaExpressaoDto,
} from "@contratados-rpg/shared/motores/v5/rolagem";

// O teste de atributo lido das peças: um atributo, dados a mais, margem, Nível e bônus.

/** Na ordem da ficha: os físicos e depois os mentais. */
export const ATRIBUTOS_MONTADOR: readonly AtributoEnum[] =
  [...ATRIBUTOS_FISICOS, ...ATRIBUTOS_MENTAIS];

export const MARGEM_MAXIMA = 3;

/** O que a ficha soma ao teste de um atributo além do que ele vira em dados. */
export interface AjusteTeste {
  readonly dados: number;
  readonly modificador: number;
}

export type AjustesTeste = Readonly<Partial<Record<AtributoEnum, AjusteTeste>>>;

/** Os números da ficha que a fórmula usa. */
export interface AmbienteMontador {
  readonly atributos: Atributos;
  readonly nivel: number;
  readonly ajustes?: AjustesTeste;
}

export interface TesteMontador {
  readonly atributo: AtributoEnum;
  /** Dados a mais (+) ou a menos (−). */
  readonly extra: number;
  readonly margem: number;
  readonly nivel: boolean;
  readonly bonus: number;
  readonly repeticoes: number;
}

const SEM_AJUSTE: AjusteTeste = { dados: 0, modificador: 0 };

/** Lê as peças como teste de atributo, ou `null` quando não têm essa forma. */
export function lerTesteMontador(
  { pecas: [primeira, ...resto], repeticoes }: ExpressaoPecasDto,
): TesteMontador | null {
  if (primeira?.forma !== "TESTE" || primeira.sinal !== 1 || primeira.dano
    || primeira.margem > MARGEM_MAXIMA) return null;
  const partes = /^([A-Z]{3})([+-]\d+)?$/.exec(primeira.dados);
  const atributo = partes
    && ATRIBUTOS_MONTADOR.find((candidato) => escreverSigla(candidato) === partes[1]);
  if (!partes || !atributo) return null;
  let nivel = false;
  let bonus = 0;
  for (const peca of resto) {
    if (peca.dano) return null;
    if (peca.forma === "NUMERO") {
      bonus += peca.sinal * peca.valor;
    } else if (peca.forma === "FONTE" && peca.fonte === "NIVEL" && peca.sinal === 1 && !nivel
      && peca.multiplicador === undefined && peca.divisor === undefined) {
      nivel = true;
    } else {
      return null;
    }
  }
  return {
    atributo, extra: Number(partes[2] ?? 0), margem: primeira.margem, nivel, bonus, repeticoes,
  };
}

export function escreverTesteMontador(teste: TesteMontador): ExpressaoPecasDto {
  const { atributo, extra, margem, nivel, bonus, repeticoes } = teste;
  const sinalExtra = extra > 0 ? "+" : "";
  const dados = `${escreverSigla(atributo)}${extra === 0 ? "" : `${sinalExtra}${extra}`}`;
  const pecas: PecaExpressaoDto[] = [{ forma: "TESTE", sinal: 1, dados, margem }];
  if (nivel) pecas.push({ forma: "FONTE", sinal: 1, fonte: "NIVEL" });
  if (bonus !== 0) {
    pecas.push({ forma: "NUMERO", sinal: bonus > 0 ? 1 : -1, valor: Math.abs(bonus) });
  }
  return { pecas, repeticoes };
}

export function lerAjuste({ ajustes }: AmbienteMontador, atributo: AtributoEnum): AjusteTeste {
  return ajustes?.[atributo] ?? SEM_AJUSTE;
}

/** Os dados que o atributo vira, sem o que a ficha soma. */
export function dadosDoAtributo({ atributos }: AmbienteMontador, atributo: AtributoEnum): number {
  return converterAtributoEmDados(atributos[atributo]);
}

/**
 * Troca o atributo levando o que a ficha soma: o que ainda é o ajuste do anterior passa a ser o do
 * novo, e o que a pessoa mexeu à mão fica.
 */
export function trocarAtributo(
  teste: TesteMontador, atributo: AtributoEnum, ambiente: AmbienteMontador,
): TesteMontador {
  const antes = lerAjuste(ambiente, teste.atributo);
  const depois = lerAjuste(ambiente, atributo);
  return {
    ...teste,
    atributo,
    extra: teste.extra === antes.dados ? depois.dados : teste.extra,
    bonus: teste.bonus === antes.modificador ? depois.modificador : teste.bonus,
  };
}

/** O teste de partida, já com o que a ficha soma ao atributo. */
export function criarTesteInicial(
  atributo: AtributoEnum, ambiente: AmbienteMontador,
): TesteMontador {
  const { dados, modificador } = lerAjuste(ambiente, atributo);
  return { atributo, extra: dados, margem: 1, nivel: false, bonus: modificador, repeticoes: 1 };
}
