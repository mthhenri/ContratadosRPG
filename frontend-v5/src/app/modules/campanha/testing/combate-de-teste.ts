import type { CenaRecuperadaDto } from "@contratados-rpg/shared/dtos/cena";
import type {
  CondicaoCombatenteDto, EncontroEventoDto, EncontroRecuperadoDto,
} from "@contratados-rpg/shared/dtos/encontro";
import {
  CadenciaEnum, CenaStatusEnum, CenaTipoEnum, CombatenteOrigemEnum, EncontroEventoTipoEnum,
  EncontroStatusEnum, TipoFichaEnum,
} from "@contratados-rpg/shared/enums";

import type { Combatente } from "../ler-combate";

/** O agente de uma ficha. A do número 10 é a de quem está na tela. */
export function agenteEmCombate(
  id: number, nome: string, iniciativa: number | null, mudanca: Partial<Combatente> = {},
): Combatente {
  return {
    id, encontroId: 5, origem: CombatenteOrigemEnum.FICHA, fichaId: id * 10,
    tipoFicha: TipoFichaEnum.JOGADOR, nome, iniciativa, cadencia: CadenciaEnum.SINGULAR, ordem: id,
    vidaAtual: 20, vidaMaxima: 40, energiaAtual: 5, energiaMaxima: 20, defesa: 14, esquiva: 17,
    bloqueio: 21, contraAtaque: null, condicoes: [], morrendo: false, machucado: false,
    inconsciente: false, destreza: 3, iniciativaBonus: 0, dadoExtraIniciativa: 0,
    rerolagensIniciativa: 1, iniciativaFormulaCustom: null, corFicha: null, imagemUrl: null,
    imagemFoco: null, donoNome: `Jogador ${id}`, classe: null, arquetipo: null, resistencias: null,
    revelado: true, ...mudanca,
  };
}

export function inimigoEmCombate(
  id: number, nome: string, iniciativa: number | null, mudanca: Partial<Combatente> = {},
): Combatente {
  return agenteEmCombate(id, nome, iniciativa, {
    origem: CombatenteOrigemEnum.AVULSO, fichaId: null, tipoFicha: null, donoNome: null,
    energiaAtual: null, energiaMaxima: null, defesa: null, esquiva: null, bloqueio: null,
    destreza: 2, dadosAvulso: { destreza: 2, sentidos: 1, nivelAmeaca: null }, nivelAmeaca: null,
    corFicha: "#b3261e", ...mudanca,
  });
}

/** Um combate cuja ordem é a da lista: quem não tem Iniciativa fica fora dela. */
export function combateDeTeste(
  combatentes: readonly Combatente[], mudanca: Partial<EncontroRecuperadoDto> = {},
): EncontroRecuperadoDto {
  return {
    id: 5, campanhaId: 7, cenaId: 3, nome: "Combate", status: EncontroStatusEnum.ATIVO, rodadaAtual: 1,
    turnoIndice: 0, combatentes, eventos: [],
    ordemRodada: combatentes.filter(({ iniciativa }) => iniciativa !== null)
      .map(({ id }) => ({ combatenteId: id, ocorrencia: 1 })),
    ...mudanca,
  };
}

/** A cena que tem este combate. */
export function cenaDeTeste(
  encontro: EncontroRecuperadoDto | null, mudanca: Partial<CenaRecuperadaDto> = {},
): CenaRecuperadaDto {
  return {
    id: 3, campanhaId: 7, nome: "Porão alagado", tipo: CenaTipoEnum.COMBATE,
    status: CenaStatusEnum.ATIVA, encontro, ...mudanca,
  } as CenaRecuperadaDto;
}

export const sangramento = (mudanca: Partial<CondicaoCombatenteDto> = {}): CondicaoCombatenteDto =>
  ({
    nome: "Sangramento", condicao: "SANGRAMENTO", rodadasRestantes: 3, perdeTurno: false,
    acumulos: 2, faces: 6, ...mudanca,
  });

export const acabou = (id: number, texto: string): EncontroEventoDto => ({
  id, texto, tipo: EncontroEventoTipoEnum.CONDICAO_EXPIRADA, rodada: 1, turno: 1,
  combatenteId: 1, createdDate: "2026-12-28T12:00:00.000Z",
});
