import type {
    CondicaoCombatenteDto,
    EncontroCombatenteLinhaDto,
    EncontroCombatenteResumoDto,
} from "@contratados-rpg/shared/dtos/encontro";
import type { FichaCriaturaDadosDto, FichaJogadorDadosDto, FichaNpcDadosDto } from "@contratados-rpg/shared/dtos/ficha";
import { CombatenteOrigemEnum, TipoDanoEnum, TipoFichaEnum } from "@contratados-rpg/shared/enums";
import type { Motor, MotorCombate } from "@contratados-rpg/shared/motores/motor";
import { obterMotorDoRegistro } from "../../../core/motor";

/**
 * Traduz a linha crua de `encontro_combatente` (já com a ficha resolvida pelo `JOIN`) no resumo
 * que a tela consome. É aqui que a **fonte única** se materializa: vida, energia e as três
 * condições de quem tem ficha são **lidas** do documento da ficha, nunca de uma cópia no encontro.
 *
 * **Criatura não reage a ataques.** `FichaCriaturaDadosDto` tem apenas `defesa` — Esquiva,
 * Bloqueio e Contra-Ataque saem `null`, contra o que o mockup desenha (a regra vence, §16 #27).
 */

type ResistenciasPorTipo = Partial<Record<TipoDanoEnum, number>>;

/** O resumo enquanto é montado: rerolagem e Nível de Ameaça só entram em quem os tem. */
type ResumoEmMontagem = {
    -readonly [Campo in keyof EncontroCombatenteResumoDto]: EncontroCombatenteResumoDto[Campo];
};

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
    readonly classe?: FichaJogadorDadosDto["classe"];
    readonly arquetipo?: FichaJogadorDadosDto["arquetipo"] | null;
    readonly dadoExtraIniciativa?: number;
    /** Só na 5.0.0 (m15-05): as condições do agente moram na ficha dele. */
    readonly condicoes?: readonly CondicaoCombatenteDto[];
    readonly rerolagensIniciativa?: number;
}

/** O total de cada tipo de dano, das linhas que o motor monta. */
function totaisPorTipo(linhas: ReturnType<MotorCombate["montarResistencias"]>): ResistenciasPorTipo {
    const totais: ResistenciasPorTipo = {};

    for (const linha of linhas) {
        totais[linha.tipo] = linha.total;
    }

    return totais;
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

    if (agente) {
        const estadoPronto: EstadoDoCombatente = {
            vidaAtual: agente.vidaAtual,
            vidaMaxima: agente.vidaMaxima,
            energiaAtual: agente.energiaAtual,
            energiaMaxima: agente.energiaMaxima,
            defesa: agente.defesa,
            esquiva: agente.esquiva,
            bloqueio: agente.bloqueio,
            contraAtaque: null,
            destreza: agente.destreza,
            iniciativaBonus: agente.iniciativaBonus,
            morrendo: agente.morrendo,
            machucado: agente.machucado,
            inconsciente: agente.inconsciente,
            classe: agente.classe,
            arquetipo: agente.arquetipo,
            dadoExtraIniciativa: agente.dadoExtraIniciativa,
            condicoes: agente.condicoes,
            rerolagensIniciativa: agente.rerolagensIniciativa,
        };

        return estadoPronto;
    }

    // Na 4.1.4 os máximos e as defesas saem do motor, a partir do documento.
    const estatisticas: Parameters<MotorCombate["calcularStatsEfetivos"]>[0] = {
        classe: dados.classe,
        nivel: dados.nivel,
        atributos: dados.atributos,
        habilidades: dados.habilidades,
        derivados: dados.derivados,
        estado: dados.estado,
        itens: dados.inventario?.itens,
        amplificadores: dados.inventario?.amplificadores,
    };
    const statsEfetivos = motor.combate.calcularStatsEfetivos(estatisticas);

    // O resto é o que a ficha guarda.
    const estado: EstadoDoCombatente = {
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

    return estado;
}

/** Criatura: só Defesa é real; sem Energia e sem as três condições de agente. */
function resolverEstadoDaCriatura(dados: FichaCriaturaDadosDto): EstadoDoCombatente {
    const estado: EstadoDoCombatente = {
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

    return estado;
}

/**
 * Resistência a dano por tipo (m7-17). Agente reusa o motor da aba Combate da ficha
 * (`montarResistencias`: manual +
 * equipamento + Formação, incluindo Maestria de Vigor quando aplicável); criatura soma as linhas
 * de `resistencias` (`subtipo` não distingue aqui). NPC usa o equipamento (m4-20), sem
 * Maestria/Formação/amplificadores; NPC legado sem inventário e avulso saem `null`.
 */
function resolverResistencias(linha: EncontroCombatenteLinhaDto, motor: Motor): ResistenciasPorTipo | null {
    const combate = motor.combate;

    if (linha.fichaId === null || linha.fichaDados === null) {
        return null;
    }

    // As resistências da 5.0.0 têm outros tipos e entram com a janela de dano dela (m15-06).
    if (motor.resumirAgenteEmJogo) {
        return null;
    }

    // Agente: equipamento, manual, Formação e Maestria.
    if (linha.tipoFicha === TipoFichaEnum.JOGADOR) {
        const dados = linha.fichaDados as FichaJogadorDadosDto;
        const formacao = combate.obterResistenciaFormacao(dados.identidade?.origem?.formacao ?? []);
        const atributos = combate.calcularAtributosEfetivos(dados.atributos, dados.estado.lesoes ?? []);
        const entrada: Parameters<MotorCombate["montarResistencias"]>[0] = {
            itens: dados.inventario?.itens ?? [],
            amplificadores: dados.inventario?.amplificadores ?? [],
            habilidades: dados.habilidades,
            manual: dados.derivados?.resistencias,
            formacao: formacao,
            maestria: dados.maestria,
            vigor: atributos.vigor,
        };
        const resistencias = combate.montarResistencias(entrada);
        const porTipo = totaisPorTipo(resistencias);

        return porTipo;
    }

    // Criatura: as linhas dela, somadas por tipo.
    if (linha.tipoFicha === TipoFichaEnum.CRIATURA) {
        const dados = linha.fichaDados as FichaCriaturaDadosDto;
        const somadas = combate.somarResistenciasCriaturaPorTipo(dados.resistencias ?? []);

        return somadas;
    }

    // NPC: só o equipamento.
    if (linha.tipoFicha === TipoFichaEnum.NPC) {
        const dados = linha.fichaDados as FichaNpcDadosDto;

        if (!dados.inventario?.length) {
            return null;
        }

        const entrada: Parameters<MotorCombate["montarResistencias"]>[0] = {
            itens: dados.inventario,
            amplificadores: [],
        };
        const resistencias = combate.montarResistencias(entrada);
        const porTipo = totaisPorTipo(resistencias);

        return porTipo;
    }

    return null;
}

/**
 * Dado extra de Iniciativa: amplificador `Atento` + Formação da Origem (`PERICIA_DADO_INICIATIVA`,
 * m7-18) — mesma soma que `dadoExtraIniciativaDaFicha` (`frontend/.../rolar-iniciativa.ts`) já faz
 * para o caminho do jogador. Só o agente tem amplificador/Formação; criatura/NPC/avulso saem `0`.
 * Mesmo reaproveitamento do motor puro que `resolverResistencias` já faz para a resistência a dano.
 */
function resolverDadoExtraIniciativa(linha: EncontroCombatenteLinhaDto, motor: Motor): number {
    const combate = motor.combate;

    if (linha.fichaId === null || linha.fichaDados === null || linha.tipoFicha !== TipoFichaEnum.JOGADOR) {
        return 0;
    }

    // Soma o que vem dos amplificadores e o que vem da Formação.
    const dados = linha.fichaDados as FichaJogadorDadosDto;
    const dosAmplificadores = combate.ajusteDadoIniciativaAmplificadores(dados.inventario?.amplificadores ?? []);
    const daFormacao = combate.obterDadoExtraIniciativaFormacao(dados.identidade?.origem?.formacao ?? []);
    const dadoExtra = dosAmplificadores + daFormacao;

    return dadoExtra;
}

/**
 * Avulso: sem ficha, o estado é o do próprio encontro — só vida. É o **único** combatente cuja
 * vida mora em `encontro_combatente`.
 */
function resolverEstadoDoAvulso(linha: EncontroCombatenteLinhaDto): EstadoDoCombatente {
    const estado: EstadoDoCombatente = {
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

    return estado;
}

/**
 * NPC lê snapshots e recursos do contrato próprio, somando só o equipamento (m4-20).
 */
function resolverEstadoDoNpc(dados: FichaNpcDadosDto, motor: Motor): EstadoDoCombatente {
    const defesas = motor.combate.calcularDefesasNpc(dados);
    const estado: EstadoDoCombatente = {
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

    return estado;
}

/** Estado do combatente conforme sua origem e o tipo da ficha. */
function resolverEstado(linha: EncontroCombatenteLinhaDto, motor: Motor): EstadoDoCombatente {
    // Sem ficha, é avulso.
    if (linha.fichaId === null || linha.fichaDados === null) {
        const estadoDoAvulso = resolverEstadoDoAvulso(linha);

        return estadoDoAvulso;
    }

    // O agente tem conta nas duas versões.
    if (linha.tipoFicha === TipoFichaEnum.JOGADOR) {
        const estadoDoAgente = resolverEstadoDoAgente(linha.fichaDados as FichaJogadorDadosDto, motor);

        return estadoDoAgente;
    }

    // A 5.0.0 ainda não calcula criatura nem NPC.
    if (motor.resumirAgenteEmJogo) {
        return ESTADO_SEM_CONTA;
    }

    // Criatura.
    if (linha.tipoFicha === TipoFichaEnum.CRIATURA) {
        const estadoDaCriatura = resolverEstadoDaCriatura(linha.fichaDados as FichaCriaturaDadosDto);

        return estadoDaCriatura;
    }

    // O que sobra é NPC.
    const estadoDoNpc = resolverEstadoDoNpc(linha.fichaDados as FichaNpcDadosDto, motor);

    return estadoDoNpc;
}

/** Monta o resumo de um combatente a partir da linha do repositório, com o motor da ficha dele. */
export function montarCombatenteResumo(linha: EncontroCombatenteLinhaDto): EncontroCombatenteResumoDto {
    // O motor é o da versão da ficha.
    const registro = {
        motor: linha.fichaMotor,
    };
    const motor = obterMotorDoRegistro(registro);
    const estado = resolverEstado(linha, motor);

    // O que só agente ou só criatura têm.
    const ehAgente = linha.tipoFicha === TipoFichaEnum.JOGADOR;
    const turnosDaCriatura =
        linha.tipoFicha === TipoFichaEnum.CRIATURA
            ? (linha.fichaDados as FichaCriaturaDadosDto).turnosPorRodada
            : undefined;

    // O resumo, com ficha ou sem.
    const resumo: ResumoEmMontagem = {
        id: linha.id,
        encontroId: linha.encontroId,
        origem: linha.fichaId === null ? CombatenteOrigemEnum.AVULSO : CombatenteOrigemEnum.FICHA,
        fichaId: linha.fichaId,
        tipoFicha: linha.tipoFicha,
        nome: linha.fichaNome ?? linha.nomeAvulso ?? "",
        iniciativa: linha.iniciativa,
        cadencia: linha.cadencia,
        turnosPorRodada: turnosDaCriatura ?? linha.turnosPorRodada,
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
        iniciativaFormulaCustom: linha.iniciativaFormulaCustom,
        corFicha: linha.fichaId === null ? linha.corAvulso : linha.fichaCor,
        imagemUrl: linha.fichaId === null ? linha.imagemUrlAvulso : linha.fichaImagemUrl,
        imagemFoco: linha.fichaImagemFoco,
        donoNome: ehAgente ? linha.fichaDonoNome : null,
        classe: ehAgente ? (estado.classe ?? (linha.fichaDados as FichaJogadorDadosDto).classe) : null,
        arquetipo: ehAgente
            ? (estado.arquetipo ?? (linha.fichaDados as FichaJogadorDadosDto).arquetipo ?? null)
            : null,
        resistencias: resolverResistencias(linha, motor),
        // O mapper monta sempre a visão **completa** (a do mestre). O recorte por permissão é uma
        // camada depois, em `encontro-revelacao.ts` — aqui não se decide quem vê o quê.
        revelado: true,
    };

    // Só quem tem o dado leva o campo: a 4.1.4 não conhece rerolagem nem Nível de Ameaça.
    if (estado.rerolagensIniciativa !== undefined) {
        resumo.rerolagensIniciativa = estado.rerolagensIniciativa;
    }

    if (linha.dadosAvulso) {
        resumo.dadosAvulso = linha.dadosAvulso;
        resumo.nivelAmeaca = linha.dadosAvulso.nivelAmeaca;
    }

    return resumo;
}

/** Os resumos de todos os combatentes de um encontro. */
export function montarCombatentesResumo(
    linhas: readonly EncontroCombatenteLinhaDto[],
): EncontroCombatenteResumoDto[] {
    // Um resumo por linha, na mesma ordem.
    const resumos: EncontroCombatenteResumoDto[] = [];

    for (const linha of linhas) {
        const resumo = montarCombatenteResumo(linha);

        resumos.push(resumo);
    }

    return resumos;
}
