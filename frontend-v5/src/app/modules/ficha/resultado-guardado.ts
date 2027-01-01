import type { RolagemResumoDto } from "@contratados-rpg/shared/dtos/rolagem";
import type { TipoDanoEnum } from "@contratados-rpg/shared/motores/v5/enums";
import type {
  DadoRoladoDto, FormulaRoladaDto, TesteRoladoDto,
} from "@contratados-rpg/shared/motores/v5/rolagem";

/** Uma rolagem como o histórico da campanha a guarda. A API usa o mesmo formato nas duas versões. */
export type ResultadoGuardado = RolagemResumoDto["resultado"];

/** Num teste, só um dos dados vale. */
export function guardarTeste(
  { rolados, dado, valorFixo, total, critico }: TesteRoladoDto,
): ResultadoGuardado {
  return {
    dados: [{ sinal: 1, faces: 20, valores: rolados, mantidos: [dado], subtotal: dado }],
    atributos: [], constante: valorFixo, total, ...(critico && { critico }),
  };
}

/** Uma parte do que foi rolado; com `dano`, os dados dela são desse tipo. */
type ParteGuardada = FormulaRoladaDto & { readonly dano?: TipoDanoEnum };

/** Dano, cura e o que mais soma todos os dados, em uma ou mais partes. */
export function guardarFormula(...partes: readonly ParteGuardada[]): ResultadoGuardado {
  const total = partes.reduce((soma, parte) => soma + parte.total, 0);
  const dados = juntarPorFaces(partes.flatMap(({ dano, dados }) =>
    dados.map((dado) => ({ ...dado, dano }))));
  return {
    dados, atributos: [], total,
    constante: partes.reduce((soma, parte) => soma + parte.fixo, 0),
    ...(partes.some(({ maximizada }) => maximizada) && { critico: true }),
  };
}

/** Um dado só, sem mais nada na conta. */
export function guardarDado(faces: number, valor: number): ResultadoGuardado {
  return guardarFormula({ dados: [{ faces, valor }], fixo: 0, total: valor });
}

function juntarPorFaces(
  dados: readonly (DadoRoladoDto & { readonly dano?: TipoDanoEnum })[],
): ResultadoGuardado["dados"] {
  const grupos = new Map<string, { faces: number; dano?: TipoDanoEnum; valores: number[] }>();
  for (const { faces, valor, dano } of dados) {
    const chave = `${faces} ${dano ?? ""}`;
    const grupo = grupos.get(chave) ?? { faces, dano, valores: [] };
    grupo.valores.push(valor);
    grupos.set(chave, grupo);
  }
  return [...grupos.values()].map(({ faces, dano, valores }) => ({
    sinal: 1, faces, valores, subtotal: valores.reduce((soma, valor) => soma + valor, 0),
    ...(dano && { codigoDano: dano }),
  }));
}
