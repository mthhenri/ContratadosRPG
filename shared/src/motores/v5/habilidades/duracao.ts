import { AtributoEnum, HabilidadeEnum, MaestriaEnum } from "../enums";
import type { DuracaoEfeitoDto, EfeitoAtivoDto } from "./habilidades.dtos";

const TURNOS_EXOESQUELETO = 3;

/** Efeitos que duram tantos turnos quanto um atributo de quem usou a habilidade. */
const TURNOS_POR_ATRIBUTO: Readonly<Partial<Record<EfeitoAtivoDto["efeito"], AtributoEnum>>> = {
    [HabilidadeEnum.RESISTIR_A_DOR]: AtributoEnum.VIGOR,
    [HabilidadeEnum.EXTRAIR_POTENCIAL]: AtributoEnum.INTELECTO,
    [HabilidadeEnum.ANALISE_TATICA]: AtributoEnum.INTELECTO,
};
/** Os que duram até o fim da cena, ou até alguém os tirar. */
const DA_CENA: readonly EfeitoAtivoDto["efeito"][] = [
    HabilidadeEnum.REFORCO, HabilidadeEnum.VEM_PRA_CIMA, HabilidadeEnum.MURALHA,
];

/** Os efeitos que ficam na ficha por um tempo, do próprio agente ou de um aliado. */
export const EFEITOS_COM_TEMPO: readonly EfeitoAtivoDto["efeito"][] = [
    HabilidadeEnum.ANALISE_TATICA, HabilidadeEnum.EXOESQUELETO, HabilidadeEnum.EXTRAIR_POTENCIAL,
    HabilidadeEnum.INSPIRADOR_NATO, HabilidadeEnum.MURALHA, HabilidadeEnum.MUSCULATURA_DE_IMPACTO,
    HabilidadeEnum.RECUAR, HabilidadeEnum.REFORCO, HabilidadeEnum.RESISTIR_A_DOR,
    HabilidadeEnum.VEM_PRA_CIMA, MaestriaEnum.CURATIVO_REFORCADO, MaestriaEnum.FOGO_DE_COBERTURA,
];

/** Os que um aliado pode pôr na ficha de outro. */
export const EFEITOS_DE_ALIADO: readonly EfeitoAtivoDto["efeito"][] = EFEITOS_COM_TEMPO.filter(
    (efeito) => efeito !== HabilidadeEnum.EXOESQUELETO && efeito !== HabilidadeEnum.RESISTIR_A_DOR
        && efeito !== HabilidadeEnum.MUSCULATURA_DE_IMPACTO,
);

/**
 * Quanto um efeito dura, em inícios de turno de quem o recebe. "Até o início do seu próximo turno"
 * é 1, e o que não diz quanto dura também (autor, 28/12/2026).
 *
 * Fonte: docs/core/sistema-v5.0.0.md — a descrição de cada habilidade e "Maestrias".
 */
export function calcularDuracaoEfeito(
    { autor, efeito }: Pick<EfeitoAtivoDto, "autor" | "efeito">,
): DuracaoEfeitoDto {
    if (DA_CENA.includes(efeito)) return { turnos: null, cansado: 0 };
    if (efeito === HabilidadeEnum.EXOESQUELETO) {
        return { turnos: TURNOS_EXOESQUELETO, cansado: 1 };
    }
    const atributo = TURNOS_POR_ATRIBUTO[efeito];
    return {
        turnos: atributo ? Math.max(1, autor.atributos[atributo]) : 1,
        cansado: 0,
    };
}
