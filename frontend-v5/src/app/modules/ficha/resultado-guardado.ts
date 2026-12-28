import type { RolagemResumoDto } from "@contratados-rpg/shared/dtos/rolagem";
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

/** Dano, cura e o que mais soma todos os dados, em uma ou mais partes. */
export function guardarFormula(...partes: readonly FormulaRoladaDto[]): ResultadoGuardado {
  const total = partes.reduce((soma, parte) => soma + parte.total, 0);
  const dados = juntarPorFaces(partes.flatMap((parte) => parte.dados));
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

function juntarPorFaces(dados: readonly DadoRoladoDto[]): ResultadoGuardado["dados"] {
  const porFaces = new Map<number, number[]>();
  for (const { faces, valor } of dados) {
    porFaces.set(faces, [...(porFaces.get(faces) ?? []), valor]);
  }
  return [...porFaces].map(([faces, valores]) => ({
    sinal: 1, faces, valores, subtotal: valores.reduce((soma, valor) => soma + valor, 0),
  }));
}
