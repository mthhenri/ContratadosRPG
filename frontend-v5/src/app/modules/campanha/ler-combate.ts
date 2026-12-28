import type {
  CondicaoCombatenteDto, EncontroCombatenteResumoDto, EncontroEventoDto, EncontroRecuperadoDto,
} from "@contratados-rpg/shared/dtos/encontro";
import {
  EncontroEventoTipoEnum, EncontroStatusEnum, TipoFichaEnum,
} from "@contratados-rpg/shared/enums";
import {
  calcularIniciativaAvulso, empatamNaIniciativa, rerolarPioresIniciativa,
} from "@contratados-rpg/shared/motores/v5/combate";
import type { FormulaDto } from "@contratados-rpg/shared/motores/v5/comum";
import { rolarFormula } from "@contratados-rpg/shared/motores/v5/rolagem";

import { nomearAmeaca } from "./nivel-ameaca";

export type Combatente = EncontroCombatenteResumoDto;

/** Um lugar na ordem, pronto para a trilha. */
export interface PosicaoNoCombate {
  readonly combatente: Combatente;
  readonly ehAVez: boolean;
  readonly jaAgiu: boolean;
  readonly ehMeu: boolean;
  /** Quem joga com ele ou, num inimigo, o Nível de Ameaça. */
  readonly legenda: string;
}

/** O dano que uma condição ainda não cobrou de quem está no turno. */
export interface DanoDoTurno {
  readonly combatente: Combatente;
  readonly condicao: CondicaoCombatenteDto;
  readonly formula: FormulaDto;
}

const SEM_FICHAS: ReadonlySet<number> = new Set();

export function estaEmAndamento({ status }: EncontroRecuperadoDto): boolean {
  return status === EncontroStatusEnum.ATIVO;
}

export function ehAgente({ tipoFicha }: Combatente): boolean {
  return tipoFicha === TipoFichaEnum.JOGADOR;
}

export function descreverCombatente(combatente: Combatente): string {
  if (combatente.fichaId === null) return nomearAmeaca(combatente.nivelAmeaca);
  return combatente.donoNome ?? "Agente";
}

/** Quem age agora; `null` antes de o combate começar. */
export function acharDaVez(combate: EncontroRecuperadoDto): Combatente | null {
  if (!estaEmAndamento(combate)) return null;
  const id = combate.ordemRodada[combate.turnoIndice]?.combatenteId;
  return combate.combatentes.find((combatente) => combatente.id === id) ?? null;
}

/** Todos na ordem em que agem, e depois quem ainda não tem Iniciativa. */
export function listarPosicoes(
  combate: EncontroRecuperadoDto, minhasFichas: ReadonlySet<number> = SEM_FICHAS,
): readonly PosicaoNoCombate[] {
  const { combatentes, ordemRodada, turnoIndice } = combate;
  const andando = estaEmAndamento(combate);
  const indices = new Map(ordemRodada.map(({ combatenteId }, indice) => [combatenteId, indice]));
  const lugar = ({ id, ordem }: Combatente) => indices.get(id) ?? ordemRodada.length + ordem;
  return [...combatentes].sort((um, outro) => lugar(um) - lugar(outro)).map((combatente) => {
    const indice = indices.get(combatente.id) ?? Infinity;
    return {
      combatente,
      ehAVez: andando && indice === turnoIndice,
      jaAgiu: andando && indice < turnoIndice,
      ehMeu: combatente.fichaId !== null && minhasFichas.has(combatente.fichaId),
      legenda: descreverCombatente(combatente),
    };
  });
}

/** Os grupos que a regra não separa, cada um na ordem em que está. */
export function listarEmpates(
  combate: EncontroRecuperadoDto,
): readonly (readonly Combatente[])[] {
  const grupos: Combatente[][] = [];
  for (const { combatente } of listarPosicoes(combate)) {
    if (combatente.iniciativa === null) continue;
    const grupo = grupos.at(-1);
    if (grupo && empatam(grupo[0], combatente)) grupo.push(combatente);
    else grupos.push([combatente]);
  }
  return grupos.filter(({ length }) => length > 1);
}

/** As condições de quem age que ainda não cobraram o dano deste turno. */
export function listarDanosDoTurno(combate: EncontroRecuperadoDto): readonly DanoDoTurno[] {
  const combatente = acharDaVez(combate);
  if (!combatente) return [];
  return combatente.condicoes
    .filter(({ danoPendente, faces, rodadaDoDano }) => (combatente.fichaId === null
      ? faces !== undefined && rodadaDoDano !== combate.rodadaAtual : danoPendente))
    .map((condicao) => ({
      combatente,
      condicao,
      formula: {
        dados: [{ quantidade: condicao.acumulos ?? 1, faces: condicao.faces ?? 6 }], fixo: 0,
      },
    }));
}

/** As condições que acabaram depois do último evento já visto. */
export function listarAcabadas(
  { eventos }: EncontroRecuperadoDto, ultimoVisto: number,
): readonly EncontroEventoDto[] {
  return eventos.filter(({ id, tipo }) =>
    id > ultimoVisto && tipo === EncontroEventoTipoEnum.CONDICAO_EXPIRADA);
}

/** O Mestre rolando de uma vez por quem ainda não rolou, com a rerolagem de cada um. */
export function rolarIniciativas(
  { combatentes }: EncontroRecuperadoDto,
): Readonly<Record<number, number>> {
  return Object.fromEntries(combatentes
    .filter(({ iniciativa }) => iniciativa === null)
    .map((combatente) => {
      const { formula, rerolagens } = montarIniciativa(combatente);
      return [
        combatente.id, rerolarPioresIniciativa(rolarFormula({ formula }), rerolagens).total,
      ];
    }));
}

/** Os dados e as rerolagens da Iniciativa de um combatente, seja agente ou avulso. */
export function montarIniciativa(
  { dadoExtraIniciativa, dadosAvulso, destreza, iniciativaBonus, rerolagensIniciativa }: Combatente,
): { readonly formula: FormulaDto; readonly rerolagens: number } {
  if (dadosAvulso) return calcularIniciativaAvulso(dadosAvulso);
  return {
    formula: {
      dados: [{ quantidade: Math.max(0, destreza + dadoExtraIniciativa), faces: 6 }],
      fixo: iniciativaBonus,
    },
    rerolagens: rerolagensIniciativa ?? 0,
  };
}

function empatam(um: Combatente, outro: Combatente): boolean {
  const participante = (combatente: Combatente) => ({
    id: String(combatente.id), destreza: combatente.destreza,
    resultado: combatente.iniciativa ?? 0, ehJogador: ehAgente(combatente),
  });
  return empatamNaIniciativa(participante(um), participante(outro));
}
