import {
  AlcanceEnum, CategoriaItemEnum, CriterioRolagemEnum, ItemEnum, type AtributoEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import type { ContaDto } from "@contratados-rpg/shared/motores/v5/comum";
import {
  ehArma, montarPerfilArma, type DanoAtaqueDto,
} from "@contratados-rpg/shared/motores/v5/dano";
import { ESCUDOS, EXPLOSIVOS } from "@contratados-rpg/shared/motores/v5/equipamento";
import {
  calcularAtaqueAgente,
  calcularAtaquePersonalizado,
  calcularExplosivoAgente,
  NOME_ALCANCE,
  type AgenteCalculadoDto,
  type AgenteCalcularDto,
  type AtaqueAgenteCalculadoDto,
  type SituacaoAtaqueDto,
} from "@contratados-rpg/shared/motores/v5/ficha";
import type { AgenteGolpeDto, AgenteItemDto } from "@contratados-rpg/shared/motores/v5/gravacao";
import { montarRolagemTeste } from "@contratados-rpg/shared/motores/v5/testes";

import { chamarItem, ehItemDoLivro } from "./inventario-agente";

/** `4D20 +11`; sem nenhum dado, os que se rolam para ficar com o pior. */
export function escreverTeste(dados: number, valor: number): string {
  const { quantidade, criterio } = montarRolagemTeste(dados);
  const pior = criterio === CriterioRolagemEnum.PIOR ? " (pior)" : "";
  return `${quantidade}D20${pior} ${valor < 0 ? "-" : "+"}${Math.abs(valor)}`;
}

/** Com o que se pode atacar agora. Sem `itemId`, é o soco. */
export interface OpcaoAtaque extends Pick<AgenteGolpeDto, "itemId" | "arremesso"> {
  readonly nome: string;
  readonly grupo: "ARMA" | "EXPLOSIVO";
}

/** Um ataque pronto para rolar, venha ele de uma arma, do soco, de um Explosivo ou da mesa. */
export interface AtaqueMontado {
  readonly nome: string;
  readonly teste: {
    readonly atributo: AtributoEnum; readonly dados: ContaDto; readonly valor: ContaDto;
  };
  readonly margemCritico: number;
  /** `null` na Fumaça, que não causa dano. */
  readonly dano: DanoAtaqueDto | null;
  readonly danoFragmentos: AtaqueAgenteCalculadoDto["danoFragmentos"];
  /** `null` no Explosivo. */
  readonly danoFurtivo: AtaqueAgenteCalculadoDto["danoFurtivo"] | null;
  readonly resistenciaIgnorada: ContaDto;
  readonly condicoes: AtaqueAgenteCalculadoDto["condicoes"];
  readonly corpoACorpo: boolean;
  readonly armaDeFogo: boolean;
  readonly akimbo: boolean;
  /** Dispara sozinha: as habilidades do dono não entram. */
  readonly torreta: boolean;
  readonly explosivo: boolean;
  /** Alcance, raio e o que mais o Mestre precisa saber. */
  readonly notas: readonly string[];
}

/** Entrada de `montarAtaque`. */
export interface AtaqueMontarNaFicha extends SituacaoAtaqueDto {
  readonly entrada: AgenteCalcularDto;
  readonly calculado: AgenteCalculadoDto;
  readonly itens: readonly AgenteItemDto[];
  readonly itemId?: string;
  readonly arremesso?: boolean;
  readonly adjacente?: boolean;
}

function achaBazuca(itens: readonly AgenteItemDto[]): AgenteItemDto | undefined {
  return itens.find(({ emUso, item, quebrado }) => item === ItemEnum.BAZUCA && emUso && !quebrado);
}

/** O soco, o que está em mãos e os Explosivos da mochila. O Míssil pede a Bazuca em uso. */
export function listarAtaques(itens: readonly AgenteItemDto[]): readonly OpcaoAtaque[] {
  const inteiros = itens.filter(({ quantidade, quebrado }) => !quebrado && quantidade > 0);
  return [
    ...inteiros.filter(({ emUso }) => emUso).flatMap((item): readonly OpcaoAtaque[] => {
      const opcao = { itemId: item.id, nome: chamarItem(item), grupo: "ARMA" as const };
      if (!ehItemDoLivro(item)) return item.personalizado?.ataque ? [opcao] : [];
      if (!ehArma(item.item)) return [];
      return item.item in ESCUDOS
        ? [opcao, { ...opcao, arremesso: true, nome: `${opcao.nome} (arremesso)` }] : [opcao];
    }),
    { nome: "Soco", grupo: "ARMA" },
    ...inteiros.filter(ehItemDoLivro)
      .filter(({ item }) => item in EXPLOSIVOS
        && (item !== ItemEnum.MISSIL || achaBazuca(itens)))
      .map((item): OpcaoAtaque =>
        ({ itemId: item.id, nome: chamarItem(item), grupo: "EXPLOSIVO" })),
  ];
}

const DO_SOCO = {
  corpoACorpo: true, armaDeFogo: false, akimbo: false, torreta: false, explosivo: false,
} as const;

/** As contas de um ataque. `null` quando o item saiu da ficha ou não ataca mais. */
export function montarAtaque(dto: AtaqueMontarNaFicha): AtaqueMontado | null {
  const { arremesso, calculado, entrada: agente, itemId, itens, ...situacao } = dto;
  const base = { ...situacao, agente, calculado };
  if (itemId === undefined) {
    const { alcance, ...ataque } = calcularAtaqueAgente(base);
    return { ...ataque, ...DO_SOCO, nome: "Soco", notas: [escreverAlcance(alcance)] };
  }
  const item = itens.find(({ id }) => id === itemId);
  const pode = item && listarAtaques(itens).some((opcao) =>
    opcao.itemId === itemId && Boolean(opcao.arremesso) === Boolean(arremesso));
  if (!item || !pode) return null;
  const nome = chamarItem(item);
  if (!ehItemDoLivro(item)) {
    const ataque = calcularAtaquePersonalizado({
      ...base, nome, ataque: item.personalizado!.ataque!,
    });
    return {
      ...ataque, ...DO_SOCO, nome, notas: [escreverAlcance(ataque.alcance)],
      corpoACorpo: ataque.alcance === AlcanceEnum.CORPO_A_CORPO,
    };
  }
  if (item.item in EXPLOSIVOS) {
    const { explosivo, dtPerceber, ...ataque } = calcularExplosivoAgente({
      ...base, explosivoId: itemId,
      ...(item.item === ItemEnum.MISSIL && { lancadorId: achaBazuca(itens)!.id }),
    });
    return {
      ...ataque, ...DO_SOCO, nome, corpoACorpo: false, explosivo: true, dano: explosivo.dano,
      danoFragmentos: [], danoFurtivo: null,
      notas: [
        explosivo.alcance && escreverAlcance(explosivo.alcance), `Raio de ${explosivo.raio} m`,
        explosivo.dadosReacaoAlvo !== 0
          && `Quem testa contra ele: ${explosivo.dadosReacaoAlvo} no número de dados`,
        explosivo.turnosArea > 0 && `A área fica ${explosivo.turnosArea} turnos`,
        explosivo.metrosDetonacao !== null && `Detona a até ${explosivo.metrosDetonacao} m`,
        dtPerceber !== null && `DT ${dtPerceber} de Sentidos para perceber`,
      ].filter((nota): nota is string => Boolean(nota)),
    };
  }
  const { alcance, ...ataque } = calcularAtaqueAgente({ ...base, armaId: itemId, arremesso });
  const { referencia } = montarPerfilArma({
    arma: item, atributos: calculado.atributos, arremesso,
  });
  return {
    ...ataque, nome: arremesso ? `${nome} (arremesso)` : nome, notas: [escreverAlcance(alcance)],
    corpoACorpo: referencia === CategoriaItemEnum.CORPO_A_CORPO && !arremesso,
    armaDeFogo: referencia === CategoriaItemEnum.ARMA_DE_FOGO,
    akimbo: Boolean(item.modificacoes.AKIMBO),
    torreta: item.item === ItemEnum.TORRETA,
    explosivo: false,
  };
}

function escreverAlcance(alcance: AlcanceEnum): string {
  return `Alcance ${NOME_ALCANCE[alcance].toLowerCase()}`;
}
