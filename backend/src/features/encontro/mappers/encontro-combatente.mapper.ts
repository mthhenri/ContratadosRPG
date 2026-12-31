import type {
  CondicaoCombatenteDto,
  EncontroCombatenteLinhaDto,
  EncontroCombatenteResumoDto,
} from '@contratados-rpg/shared/dtos/encontro';
import type {
  FichaCriaturaDadosDto, FichaJogadorDadosDto, FichaNpcDadosDto,
} from "@contratados-rpg/shared/dtos/ficha";
import { CombatenteOrigemEnum, TipoDanoEnum, TipoFichaEnum } from '@contratados-rpg/shared/enums';
import type { Motor } from '@contratados-rpg/shared/motores/motor';
import { obterMotorDoRegistro } from '../../../core/motor';

/**
 * Traduz a linha crua de `encontro_combatente` (já com a ficha resolvida pelo `JOIN`) no resumo
 * que a tela consome. É aqui que a **fonte única** se materializa: vida, energia e as três
 * condições de quem tem ficha são **lidas** do documento da ficha, nunca de uma cópia no encontro.
 *
 * **Criatura não reage a ataques.** `FichaCriaturaDadosDto` tem apenas `defesa` — Esquiva,
 * Bloqueio e Contra-Ataque saem `null`, contra o que o mockup desenha (a regra vence, §16 #27).
 */

/** Recorte de estado que cada tipo de combatente resolve à sua maneira. */
interface EstadoDoCombatente {
  readonly vidaAtual: number;
  readonly vidaMaxima: number;
  readonly energiaAtual: number | null;
  readonly energiaMaxima: number | null;
  readonly defesa: number | null;
  readonly esquiva: number | null;
  readonly bloqueio: number | null;
  readonly contraAtaque: number | null;
  readonly destreza: number;
  /**
   * Bônus fixo de Iniciativa — só a criatura tem um (`iniciativaBonus`, ≈ 10% do VD). O do
   * agente são **dados extras**, não um número, e depende do documento inteiro: fica `0` aqui e
   * é o jogador quem rola a própria iniciativa (decisão do milestone).
   */
  readonly iniciativaBonus: number;
  readonly morrendo: boolean | null;
  readonly machucado: boolean | null;
  readonly inconsciente: boolean | null;
  /** Só do motor que entrega o agente pronto; na 4.1.4 os dois são lidos do documento. */
  readonly classe?: FichaJogadorDadosDto['classe'];
  readonly arquetipo?: FichaJogadorDadosDto['arquetipo'] | null;
  readonly dadoExtraIniciativa?: number;
  /** Só na 5.0.0 (m15-05): as condições do agente moram na ficha dele. */
  readonly condicoes?: readonly CondicaoCombatenteDto[];
  readonly rerolagensIniciativa?: number;
}

/** Ficha de uma versão que ainda não calcula criatura nem NPC (5.0.0, até a M17): sem números. */
const ESTADO_SEM_CONTA: EstadoDoCombatente = {
  vidaAtual: 0,
  vidaMaxima: 0,
  energiaAtual: null,
  energiaMaxima: null,
  defesa: null,
  esquiva: null,
  bloqueio: null,
  contraAtaque: null,
  destreza: 0,
  iniciativaBonus: 0,
  morrendo: null,
  machucado: null,
  inconsciente: null,
};

/** Agente: vida/energia e as três condições vêm de `estado`; as defesas, de `derivados`. */
function resolverEstadoDoAgente(dados: FichaJogadorDadosDto, motor: Motor): EstadoDoCombatente {
  // 5.0.0 (m13-03): o motor dela entrega o agente pronto, e Contra-Ataque não é uma reação dela.
  const agente = motor.resumirAgenteEmCombate?.(dados);
  if (agente) return { ...agente, contraAtaque: null };
  const statsEfetivos = motor.combate.calcularStatsEfetivos({
    classe: dados.classe,
    nivel: dados.nivel,
    atributos: dados.atributos,
    habilidades: dados.habilidades,
    derivados: dados.derivados,
    estado: dados.estado,
    itens: dados.inventario?.itens,
    amplificadores: dados.inventario?.amplificadores,
  });
  return {
    vidaAtual: dados.estado.vidaAtual,
    vidaMaxima: statsEfetivos.vidaMaxima,
    energiaAtual: dados.estado.energiaAtual,
    energiaMaxima: statsEfetivos.energiaMaxima,
    defesa: statsEfetivos.defesa,
    esquiva: statsEfetivos.esquiva,
    bloqueio: statsEfetivos.bloqueio,
    contraAtaque: statsEfetivos.contraAtaque,
    destreza: dados.atributos.destreza,
    iniciativaBonus: 0,
    // Flags alternadas à mão por quem joga (m3-10) — o encontro lê, nunca deduz de `vidaAtual`.
    morrendo: dados.estado.morrendo ?? false,
    machucado: dados.estado.machucado ?? false,
    inconsciente: dados.estado.inconsciente ?? false,
  };
}

/** Criatura: só Defesa é real; sem Energia e sem as três condições de agente. */
function resolverEstadoDaCriatura(dados: FichaCriaturaDadosDto): EstadoDoCombatente {
  return {
    vidaAtual: dados.vidaAtual,
    vidaMaxima: dados.vidaMaxima,
    energiaAtual: null,
    energiaMaxima: null,
    defesa: dados.defesa,
    esquiva: null,
    bloqueio: null,
    contraAtaque: null,
    destreza: dados.atributos.destreza,
    iniciativaBonus: dados.iniciativaBonus ?? 0,
    morrendo: null,
    machucado: null,
    inconsciente: null,
  };
}

/**
 * Resistência a dano por tipo (m7-17). Agente reusa o motor da aba Combate da ficha
 * (`montarResistencias`: manual +
 * equipamento + Formação, incluindo Maestria de Vigor quando aplicável); criatura soma as linhas
 * de `resistencias` (`subtipo` não distingue aqui). NPC usa o equipamento (m4-20), sem
 * Maestria/Formação/amplificadores; NPC legado sem inventário e avulso saem `null`.
 */
function resolverResistencias(
  linha: EncontroCombatenteLinhaDto,
  { combate, resumirAgenteEmJogo }: Motor,
): Partial<Record<TipoDanoEnum, number>> | null {
  if (linha.fichaId === null || linha.fichaDados === null) {
    return null;
  }
  // As resistências da 5.0.0 têm outros tipos e entram com a janela de dano dela (m15-06).
  if (resumirAgenteEmJogo) return null;
  if (linha.tipoFicha === TipoFichaEnum.JOGADOR) {
    const dados = linha.fichaDados as FichaJogadorDadosDto;
    const formacao = combate.obterResistenciaFormacao(dados.identidade?.origem?.formacao ?? []);
    const resistencias = combate.montarResistencias({
      itens: dados.inventario?.itens ?? [],
      amplificadores: dados.inventario?.amplificadores ?? [],
      habilidades: dados.habilidades,
      manual: dados.derivados?.resistencias,
      formacao,
      maestria: dados.maestria,
      vigor: combate.calcularAtributosEfetivos(dados.atributos, dados.estado.lesoes ?? []).vigor,
    });
    return Object.fromEntries(resistencias.map((linhaResistencia) => [linhaResistencia.tipo, linhaResistencia.total]));
  }
  if (linha.tipoFicha === TipoFichaEnum.CRIATURA) {
    return combate.somarResistenciasCriaturaPorTipo((linha.fichaDados as FichaCriaturaDadosDto).resistencias ?? []);
  }
  if (linha.tipoFicha === TipoFichaEnum.NPC) {
    const dados = linha.fichaDados as FichaNpcDadosDto;
    if (!dados.inventario?.length) return null;
    const resistencias = combate.montarResistencias({ itens: dados.inventario, amplificadores: [] });
    return Object.fromEntries(resistencias.map(
      (resistencia) => [resistencia.tipo, resistencia.total],
    ));
  }
  return null;
}

/**
 * Dado extra de Iniciativa: amplificador `Atento` + Formação da Origem (`PERICIA_DADO_INICIATIVA`,
 * m7-18) — mesma soma que `dadoExtraIniciativaDaFicha` (`frontend/.../rolar-iniciativa.ts`) já faz
 * para o caminho do jogador. Só o agente tem amplificador/Formação; criatura/NPC/avulso saem `0`.
 * Mesmo reaproveitamento do motor puro que `resolverResistencias` já faz para a resistência a dano.
 */
function resolverDadoExtraIniciativa(
  linha: EncontroCombatenteLinhaDto,
  { combate }: Motor,
): number {
  if (linha.fichaId === null || linha.fichaDados === null || linha.tipoFicha !== TipoFichaEnum.JOGADOR) {
    return 0;
  }
  const dados = linha.fichaDados as FichaJogadorDadosDto;
  return (
    combate.ajusteDadoIniciativaAmplificadores(dados.inventario?.amplificadores ?? []) +
    combate.obterDadoExtraIniciativaFormacao(dados.identidade?.origem?.formacao ?? [])
  );
}

/**
 * Avulso: sem ficha, o estado é o do próprio encontro — só vida. É o **único** combatente cuja
 * vida mora em `encontro_combatente`.
 */
function resolverEstadoDoAvulso(linha: EncontroCombatenteLinhaDto): EstadoDoCombatente {
  return {
    vidaAtual: linha.vidaAtualAvulso ?? 0,
    vidaMaxima: linha.vidaMaximaAvulso ?? 0,
    energiaAtual: null,
    energiaMaxima: null,
    defesa: null,
    esquiva: null,
    bloqueio: null,
    contraAtaque: null,
    // Na 4.1.4 o avulso não informa Destreza; na 5.0.0, sem ela, ele agiria sempre por último.
    destreza: linha.dadosAvulso?.destreza ?? 0,
    iniciativaBonus: 0,
    morrendo: null,
    machucado: null,
    inconsciente: null,
  };
}

/**
 * NPC lê snapshots e recursos do contrato próprio, somando só o equipamento (m4-20).
 */
function resolverEstadoDoNpc(dados: FichaNpcDadosDto, motor: Motor): EstadoDoCombatente {
  const defesas = motor.combate.calcularDefesasNpc(dados);
  return {
    vidaAtual: dados.vidaAtual,
    vidaMaxima: dados.vidaMaxima,
    energiaAtual: dados.energia.atual,
    energiaMaxima: dados.energia.maxima,
    defesa: defesas.defesa,
    esquiva: defesas.esquiva,
    bloqueio: defesas.bloqueio,
    contraAtaque: null,
    destreza: dados.atributos.destreza,
    iniciativaBonus: 0,
    morrendo: dados.condicoes?.morrendo ?? false,
    machucado: null,
    inconsciente: null,
  };
}

/** Estado do combatente conforme sua origem e o tipo da ficha. */
function resolverEstado(linha: EncontroCombatenteLinhaDto, motor: Motor): EstadoDoCombatente {
  if (linha.fichaId === null || linha.fichaDados === null) {
    return resolverEstadoDoAvulso(linha);
  }
  if (linha.tipoFicha === TipoFichaEnum.JOGADOR) {
    return resolverEstadoDoAgente(linha.fichaDados as FichaJogadorDadosDto, motor);
  }
  if (motor.resumirAgenteEmJogo) return ESTADO_SEM_CONTA;
  if (linha.tipoFicha === TipoFichaEnum.CRIATURA) {
    return resolverEstadoDaCriatura(linha.fichaDados as FichaCriaturaDadosDto);
  }
  return resolverEstadoDoNpc(linha.fichaDados as FichaNpcDadosDto, motor);
}

/** Monta o resumo de um combatente a partir da linha do repositório, com o motor da ficha dele. */
export function montarCombatenteResumo(
  linha: EncontroCombatenteLinhaDto,
): EncontroCombatenteResumoDto {
  const motor = obterMotorDoRegistro({ motor: linha.fichaMotor });
  const estado = resolverEstado(linha, motor);
  return {
    id: linha.id,
    encontroId: linha.encontroId,
    origem: linha.fichaId === null ? CombatenteOrigemEnum.AVULSO : CombatenteOrigemEnum.FICHA,
    fichaId: linha.fichaId,
    tipoFicha: linha.tipoFicha,
    nome: linha.fichaNome ?? linha.nomeAvulso ?? '',
    iniciativa: linha.iniciativa,
    cadencia: linha.cadencia,
    turnosPorRodada:
      linha.tipoFicha === TipoFichaEnum.CRIATURA
        ? ((linha.fichaDados as FichaCriaturaDadosDto).turnosPorRodada ?? linha.turnosPorRodada)
        : linha.turnosPorRodada,
    ordem: linha.ordem,
    vidaAtual: estado.vidaAtual,
    vidaMaxima: estado.vidaMaxima,
    energiaAtual: estado.energiaAtual,
    energiaMaxima: estado.energiaMaxima,
    defesa: estado.defesa,
    esquiva: estado.esquiva,
    bloqueio: estado.bloqueio,
    contraAtaque: estado.contraAtaque,
    condicoes: estado.condicoes ?? linha.condicoes ?? [],
    morrendo: estado.morrendo,
    machucado: estado.machucado,
    inconsciente: estado.inconsciente,
    destreza: estado.destreza,
    iniciativaBonus: estado.iniciativaBonus,
    dadoExtraIniciativa: estado.dadoExtraIniciativa ?? resolverDadoExtraIniciativa(linha, motor),
    ...(estado.rerolagensIniciativa === undefined
      ? {}
      : { rerolagensIniciativa: estado.rerolagensIniciativa }),
    ...(linha.dadosAvulso
      ? { dadosAvulso: linha.dadosAvulso, nivelAmeaca: linha.dadosAvulso.nivelAmeaca }
      : {}),
    iniciativaFormulaCustom: linha.iniciativaFormulaCustom,
    corFicha: linha.fichaId === null ? linha.corAvulso : linha.fichaCor,
    imagemUrl: linha.fichaId === null ? linha.imagemUrlAvulso : linha.fichaImagemUrl,
    imagemFoco: linha.fichaImagemFoco,
    donoNome: linha.tipoFicha === TipoFichaEnum.JOGADOR ? linha.fichaDonoNome : null,
    classe:
      linha.tipoFicha === TipoFichaEnum.JOGADOR
        ? (estado.classe ?? (linha.fichaDados as FichaJogadorDadosDto).classe)
        : null,
    arquetipo:
      linha.tipoFicha === TipoFichaEnum.JOGADOR
        ? (estado.arquetipo ?? (linha.fichaDados as FichaJogadorDadosDto).arquetipo ?? null)
        : null,
    resistencias: resolverResistencias(linha, motor),
    // O mapper monta sempre a visão **completa** (a do mestre). O recorte por permissão é uma
    // camada depois, em `encontro-revelacao.ts` — aqui não se decide quem vê o quê.
    revelado: true,
  };
}
