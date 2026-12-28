import { calcularLimiteAmplificadores } from "../amplificadores";
import { ATRIBUTOS } from "../atributos";
import { BONUS_AMALDICOADO, DADOS_MEDO_AMALDICOADO, listarBonusLegado } from "../carreira";
import { ehExperimento } from "../classes";
import { montarContaLivre, normalizarPeso, type BonusDto } from "../comum";
import {
    calcularDefesa, calcularReacao, calcularResistencias, listarParcelasDefesa,
} from "../defesa";
import {
    AtributoEnum, CicatrizEnum, CondicaoEnum, HabilidadeEnum, ItemEnum, MaestriaEnum,
    NumeroAgenteEnum, PenalidadeEnergiaEnum, ReacaoEnum, TipoDanoEnum, UsoFragmentoEnum,
} from "../enums";
import {
    calcularInventarioMaximo, calcularPesoCarregado, estaFuncionando, estaSobrecarregado,
    listarBonusEquipamento,
} from "../equipamento";
import {
    calcularAtributo, calcularEfeitoSanidade, calcularLimiteTraumas, calcularPesoProteses,
    listarBonusCondicoes, listarBonusLesoes, listarBonusSanidade, listarCondicoesVigentes,
    obterRestricoes,
} from "../estado";
import {
    calcularCustoFragmentos, listarBonusAnomaliaBiologica, listarBonusFragmentos, listarDomsAtivos,
    listarFragmentosVigentes,
} from "../fragmentos";
import {
    listarBonusEfeitoAtivo, listarBonusHabilidades, listarResistenciaPorItem,
    obterFraquezasMutacoes, obterHabilidadeInicial,
} from "../habilidades";
import { listarBonusCicatriz } from "../identidade";
import { calcularUnidadesDescanso, listarBonusItensAtivos } from "../recuperacao";
import {
    calcularEnergiaMaxima, calcularEnergiaSemFragmentos, calcularFaixaEnergiaNegativa,
    calcularLimiteGasto, calcularPisoEnergia, calcularVidaMaxima, contarPenalidade, estaMachucado,
    listarBonusPenalidades, listarCondicoesPenalidades,
} from "../saude";
import {
    calcularDadosIniciativa, calcularDadosTeste, calcularDeslocamento, calcularDtAtributo,
    calcularDtPersonagem, calcularPercepcao, calcularRerolagensIniciativa,
    calcularValorIniciativa, calcularValorTeste,
} from "../testes";
import type {
    AgenteCalculadoDto, AgenteCalcularDto, AgenteEmJogoDto, AgenteResumoDto, TesteAgenteDto,
} from "./ficha.dtos";

/** Um registro com uma conta para cada chave. */
function montarRegistro<TChave extends string, TValor>(
    chaves: readonly TChave[], calcular: (chave: TChave) => TValor,
): Readonly<Record<TChave, TValor>> {
    const registro = {} as Record<TChave, TValor>;
    for (const chave of chaves) registro[chave] = calcular(chave);
    return registro;
}

/** Condições que são conta da ficha: marcadas à mão, elas não valem. */
const CONDICOES_DA_CONTA: readonly CondicaoEnum[] = [
    CondicaoEnum.MACHUCADO, CondicaoEnum.SOBRECARREGADO,
];

/** As condições sofridas mais as que a própria ficha causa. */
function listarCondicoesAgente(
    dto: AgenteCalcularDto, sobrecarregado: boolean, machucado: boolean,
): readonly CondicaoEnum[] {
    const condicoes = (dto.condicoes ?? []).filter((item) => !CONDICOES_DA_CONTA.includes(item));
    if (sobrecarregado) condicoes.push(CondicaoEnum.SOBRECARREGADO);
    if (machucado) condicoes.push(CondicaoEnum.MACHUCADO);
    if (dto.emAnomaliaBiologica) condicoes.push(CondicaoEnum.EXPOSTO);
    const comFones = (dto.itens ?? []).some((item) =>
        item.item === ItemEnum.FONES_DE_RUIDO_BRANCO && estaFuncionando(item));
    if (comFones) condicoes.push(CondicaoEnum.SURDO);
    condicoes.push(...listarCondicoesPenalidades(dto.penalidadesEnergia ?? []));
    return condicoes;
}

/** Cada acúmulo de Corroído tira 1 da resistência ao tipo do golpe que o aplicou. */
function listarBonusCorroido({ corroido = {} }: AgenteCalcularDto): readonly BonusDto[] {
    return Object.entries(corroido).map(([tipoDano, acumulos]) => ({
        origem: "Corroído", valor: -acumulos, numero: NumeroAgenteEnum.RESISTENCIA_TIPO,
        tipoDano: tipoDano as TipoDanoEnum,
    }));
}

/**
 * Calcula a ficha inteira de um agente. É sempre a conta toda, a partir das escolhas e do estado:
 * lesões Mortais e ajustes nos atributos, bônus de cada fonte, Vida (que diz se ele está Machucado),
 * inventário (que diz se está Sobrecarregado), condições e, por fim, os números. O ajuste na mão
 * entra por cima de cada um, sem se perder quando o resto muda.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Atributos", "Vida", "Energia e Limites de Energia",
 * "Defesa", "Resistências", "Inventário" e o que cada módulo cita.
 */
export function calcularAgente(dto: AgenteCalcularDto): AgenteCalculadoDto {
    const { classe, nivel, maestria, ajustes } = dto;
    const itens = dto.itens ?? [];
    const fragmentos = listarFragmentosVigentes(dto.fragmentos ?? [], itens);
    const penalidades = dto.penalidadesEnergia ?? [];
    const lesoes = dto.lesoes ?? [];
    const mutacoes = dto.mutacoes ?? [];
    const contasAtributos = montarRegistro(ATRIBUTOS, (atributo) => calcularAtributo({
        atributo, pontos: dto.atributos[atributo], lesoes, bonus: dto.bonusAvulsos, ajustes,
    }));
    const atributos = montarRegistro(ATRIBUTOS, (atributo) => contasAtributos[atributo].total);
    const habilidades = [obterHabilidadeInicial(dto), ...dto.habilidades];
    const anomalia = habilidades.includes(HabilidadeEnum.ANOMALIA);
    const experimento = ehExperimento(classe);
    const contextoFragmentos = {
        fragmentos, itens, anomalia, emAnomaliaBiologica: dto.emAnomaliaBiologica,
    };
    const sanidade = {
        marcas: dto.marcasSanidade ?? [], fobiaPresente: dto.fobiaPresente,
        ehExperimento: experimento,
    };

    const fixos: readonly BonusDto[] = [
        ...listarBonusEquipamento({
            itens, resistenciaPorItem: listarResistenciaPorItem(habilidades),
        }),
        ...listarBonusFragmentos({
            ...contextoFragmentos, sustentoMentalAtivo: dto.sustentoMentalAtivo,
        }),
        ...(dto.emAnomaliaBiologica ? listarBonusAnomaliaBiologica() : []),
        ...listarBonusLesoes(lesoes),
        ...listarBonusSanidade(sanidade),
        ...(dto.habitoPendente ? listarBonusCicatriz(CicatrizEnum.HABITO) : []),
        ...listarBonusItensAtivos({
            itens: dto.itensAtivos ?? [], nivel, atributos, posCargaVital: dto.posCargaVital,
        }),
        ...listarBonusPenalidades(penalidades),
        ...listarBonusCorroido(dto),
        ...(dto.amaldicoado ? BONUS_AMALDICOADO : []),
        ...(dto.legados ?? []).flatMap(listarBonusLegado),
        ...(dto.bonusAvulsos ?? []),
    ];
    const listarPassivas = (machucado: boolean): readonly BonusDto[] =>
        listarBonusHabilidades({ atributos, habilidades, maestria, mutacoes, machucado });

    /** Nenhum bônus que depende de estar Machucado mexe na Vida: a volta não se fecha. */
    const vidaMaxima = calcularVidaMaxima({
        classe, nivel, vigor: atributos.VIGOR, bonus: [...fixos, ...listarPassivas(false)], ajustes,
    });
    const vidaAtual = Math.min(dto.vidaAtual, vidaMaxima.total);
    const machucado = !dto.machucadoRemovido
        && estaMachucado({ vidaAtual, vidaMaxima: vidaMaxima.total });

    const inventarioMaximo = calcularInventarioMaximo({
        forca: atributos.FORCA, bonus: fixos, ajustes,
    });
    const pesoCarregado = normalizarPeso(calcularPesoCarregado({
        itens,
        paiol: habilidades.includes(HabilidadeEnum.PAIOL),
        fragmentosSoltos: fragmentos.filter(({ uso }) => uso === UsoFragmentoEnum.SOLTO).length,
    }) + calcularPesoProteses(lesoes) + (dto.pesoAvulso ?? 0));
    const sobrecarregado = estaSobrecarregado(pesoCarregado, inventarioMaximo.total);

    const estado = {
        condicoes: listarCondicoesAgente(dto, sobrecarregado, machucado),
        acordado: dto.acordado,
        dePe: maestria === MaestriaEnum.DE_PE,
    };
    const condicoes = listarCondicoesVigentes(estado);
    const tem = (condicao: CondicaoEnum): boolean =>
        condicoes.some((vigente) => vigente.condicao === condicao);

    const bonus: readonly BonusDto[] = [
        ...fixos,
        ...listarPassivas(machucado),
        ...(dto.efeitos ?? []).flatMap((efeito) =>
            listarBonusEfeitoAtivo({ ...efeito, machucado })),
        ...listarBonusCondicoes(estado),
    ];
    const base = { nivel, atributos, bonus, ajustes };

    const energia = { classe, nivel, destreza: atributos.DESTREZA };
    const energiaSemFragmentos = calcularEnergiaSemFragmentos(energia);
    const custoFragmentos = calcularCustoFragmentos({
        fragmentos, itens, anomalia, energiaSemFragmentos,
    });
    const energiaMaxima = calcularEnergiaMaxima({
        ...energia, custoFragmentos: custoFragmentos.conta.total, bonus, ajustes,
    });
    const defesa = calcularDefesa(base);
    const testar = (atributo: AtributoEnum): TesteAgenteDto => ({
        dados: calcularDadosTeste({ ...base, atributo }),
        valor: calcularValorTeste({ ...base, atributo }),
    });
    const medo = testar(AtributoEnum.VONTADE);
    const dadosIniciativa = calcularDadosIniciativa({ ...base, destreza: atributos.DESTREZA });

    return {
        atributos,
        contasAtributos,
        habilidades,
        bonus,
        vidaMaxima,
        vidaAtual,
        machucado,
        energiaMaxima,
        energiaAtual: Math.min(dto.energiaAtual, energiaMaxima.total),
        energiaSemFragmentos,
        pisoEnergia: calcularPisoEnergia(nivel),
        limiteGasto: calcularLimiteGasto({
            nivel, bonus, ajustes,
            ofegantes: contarPenalidade(penalidades, PenalidadeEnergiaEnum.OFEGANTE),
            corteSanidade: calcularEfeitoSanidade(sanidade).corte,
        }),
        faixaEnergiaNegativa: calcularFaixaEnergiaNegativa(nivel),
        testes: montarRegistro(ATRIBUTOS, testar),
        testeMedo: dto.amaldicoado ? {
            ...medo,
            dados: montarContaLivre([
                ...medo.dados.parcelas,
                { origem: "Amaldiçoado pelo Passado", valor: DADOS_MEDO_AMALDICOADO },
            ]),
        } : medo,
        dts: montarRegistro(ATRIBUTOS, (atributo) => calcularDtAtributo({ ...base, atributo })),
        dtPersonagem: calcularDtPersonagem(base),
        defesa,
        reacoes: montarRegistro(Object.values(ReacaoEnum), (reacao) =>
            calcularReacao({ ...base, reacao })),
        aparar: maestria === MaestriaEnum.APARAR
            ? montarContaLivre([...listarParcelasDefesa(defesa), { origem: "Luta", valor: atributos.LUTA }])
            : null,
        resistencias: calcularResistencias(base),
        fraquezas: habilidades.includes(HabilidadeEnum.MUTAVEL)
            ? obterFraquezasMutacoes(mutacoes, atributos.VIGOR) : {},
        dadosIniciativa,
        rerolagensIniciativa: calcularRerolagensIniciativa(
            dadosIniciativa.total, atributos.SENTIDOS,
        ),
        valorIniciativa: calcularValorIniciativa(base),
        agePorUltimo: atributos.DESTREZA <= 0,
        deslocamento: calcularDeslocamento({
            ...base, destreza: atributos.DESTREZA, lento: tem(CondicaoEnum.LENTO),
            furtivo: tem(CondicaoEnum.FURTIVO)
                && !habilidades.includes(HabilidadeEnum.PASSOS_FURTIVOS),
        }),
        percepcao: calcularPercepcao({
            sentidos: atributos.SENTIDOS,
            breu: tem(CondicaoEnum.BREU),
            semVisao: tem(CondicaoEnum.CEGO) || tem(CondicaoEnum.ESCURIDAO),
            semAudicao: tem(CondicaoEnum.SURDO),
            verSemOlhos: maestria === MaestriaEnum.VER_SEM_OLHOS,
        }),
        pesoCarregado,
        inventarioMaximo,
        sobrecarregado,
        condicoes,
        restricoes: obterRestricoes(estado),
        custoFragmentos,
        doms: listarDomsAtivos(contextoFragmentos),
        limiteAmplificadores: calcularLimiteAmplificadores({
            vontade: atributos.VONTADE, bonus, ajustes,
        }),
        limiteTraumas: calcularLimiteTraumas({
            vontade: atributos.VONTADE, ehExperimento: experimento, bonus, ajustes,
        }),
        unidadesDescanso: calcularUnidadesDescanso({
            nivel, vigor: atributos.VIGOR, bonus, ajustes,
        }),
    };
}

function montarResumo(nivel: number, agente: AgenteCalculadoDto): AgenteResumoDto {
    return {
        nivel,
        vidaAtual: agente.vidaAtual,
        vidaMaxima: agente.vidaMaxima.total,
        energiaAtual: agente.energiaAtual,
        energiaMaxima: agente.energiaMaxima.total,
        defesa: agente.defesa.total,
    };
}

/** Os números principais do agente, tirados da mesma conta da ficha. */
export function resumirAgente(dto: AgenteCalcularDto): AgenteResumoDto {
    return montarResumo(dto.nivel, calcularAgente(dto));
}

/**
 * O agente como as listas e o combate o mostram. A Destreza vem com as lesões, e os dados de
 * Iniciativa separam os dela dos demais, porque quem age por último ainda rola os outros.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Combate: Iniciativa e Reações".
 */
export function resumirAgenteEmJogo(dto: AgenteCalcularDto): AgenteEmJogoDto {
    const agente = calcularAgente(dto);
    const { DESTREZA: destreza } = agente.atributos;
    const tem = (procurada: CondicaoEnum): boolean =>
        agente.condicoes.some(({ condicao }) => condicao === procurada);
    return {
        ...montarResumo(dto.nivel, agente),
        esquiva: agente.reacoes.ESQUIVAR.total,
        bloqueio: agente.reacoes.BLOQUEAR.total,
        destreza,
        dadoExtraIniciativa: agente.dadosIniciativa.total - Math.max(0, destreza),
        iniciativaBonus: agente.valorIniciativa.total,
        morrendo: tem(CondicaoEnum.MORRENDO),
        machucado: agente.machucado,
        inconsciente: tem(CondicaoEnum.INCONSCIENTE),
        sobrecarregado: agente.sobrecarregado,
    };
}
