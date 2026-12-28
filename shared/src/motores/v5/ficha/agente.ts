import { calcularLimiteAmplificadores } from "../amplificadores";
import { ATRIBUTOS } from "../atributos";
import { ehExperimento } from "../classes";
import { montarContaLivre, normalizarPeso, type BonusDto } from "../comum";
import { calcularDefesa, calcularReacao, calcularResistencias } from "../defesa";
import {
    CicatrizEnum, CondicaoEnum, HabilidadeEnum, ItemEnum, MaestriaEnum, ReacaoEnum,
    UsoFragmentoEnum,
} from "../enums";
import {
    calcularInventarioMaximo, calcularPesoCarregado, estaSobrecarregado, listarBonusEquipamento,
} from "../equipamento";
import {
    aplicarLesoesAtributos, calcularEfeitoSanidade, calcularLimiteTraumas, calcularPesoProteses,
    listarBonusCondicoes, listarBonusLesoes, listarBonusSanidade, listarCondicoesVigentes,
    obterRestricoes,
} from "../estado";
import {
    calcularCustoFragmentos, listarBonusAnomaliaBiologica, listarBonusFragmentos, listarDomsAtivos,
} from "../fragmentos";
import {
    listarBonusEfeitoAtivo, listarBonusHabilidades, listarResistenciaPorItem,
    obterFraquezasMutacoes, obterHabilidadeInicial,
} from "../habilidades";
import { listarBonusCicatriz } from "../identidade";
import { calcularUnidadesDescanso, listarBonusItensAtivos } from "../recuperacao";
import {
    calcularEnergiaMaxima, calcularEnergiaSemFragmentos, calcularFaixaEnergiaNegativa,
    calcularLimiteGasto, calcularPisoEnergia, calcularVidaMaxima, estaMachucado,
} from "../saude";
import {
    calcularDadosIniciativa, calcularDadosTeste, calcularDeslocamento, calcularDtAtributo,
    calcularDtPersonagem, calcularPercepcao, calcularValorTeste,
} from "../testes";
import type { AgenteCalculadoDto, AgenteCalcularDto, AgenteResumoDto } from "./ficha.dtos";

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
    const comFones = (dto.itens ?? []).some(({ item, emUso, quebrado, quantidade }) =>
        item === ItemEnum.FONES_DE_RUIDO_BRANCO && emUso && !quebrado && quantidade > 0);
    if (comFones) condicoes.push(CondicaoEnum.SURDO);
    return condicoes;
}

/**
 * Calcula a ficha inteira de um agente. É sempre a conta toda, a partir das escolhas e do estado:
 * lesões Mortais nos atributos, bônus de cada fonte, Vida (que diz se ele está Machucado),
 * inventário (que diz se está Sobrecarregado), condições e, por fim, os números. O ajuste na mão
 * entra por cima de cada um, sem se perder quando o resto muda.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Atributos", "Vida", "Energia e Limites de Energia",
 * "Defesa", "Resistências", "Inventário" e o que cada módulo cita.
 */
export function calcularAgente(dto: AgenteCalcularDto): AgenteCalculadoDto {
    const { classe, nivel, maestria, ajustes } = dto;
    const itens = dto.itens ?? [];
    const fragmentos = dto.fragmentos ?? [];
    const lesoes = dto.lesoes ?? [];
    const mutacoes = dto.mutacoes ?? [];
    const atributos = aplicarLesoesAtributos({ atributos: dto.atributos, lesoes });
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
        ...listarBonusItensAtivos({ itens: dto.itensAtivos ?? [], nivel, atributos }),
    ];
    const listarPassivas = (machucado: boolean): readonly BonusDto[] =>
        listarBonusHabilidades({ atributos, habilidades, maestria, mutacoes, machucado });

    /** Nenhum bônus que depende de estar Machucado mexe na Vida: a volta não se fecha. */
    const vidaMaxima = calcularVidaMaxima({
        classe, nivel, vigor: atributos.VIGOR, bonus: [...fixos, ...listarPassivas(false)], ajustes,
    });
    const vidaAtual = Math.min(dto.vidaAtual, vidaMaxima.total);
    const machucado = estaMachucado({ vidaAtual, vidaMaxima: vidaMaxima.total });

    const inventarioMaximo = calcularInventarioMaximo({
        forca: atributos.FORCA, bonus: fixos, ajustes,
    });
    const pesoCarregado = normalizarPeso(calcularPesoCarregado({
        itens,
        paiol: habilidades.includes(HabilidadeEnum.PAIOL),
        fragmentosSoltos: fragmentos.filter(({ uso }) => uso === UsoFragmentoEnum.SOLTO).length,
    }) + calcularPesoProteses(lesoes));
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
    const custoFragmentos = calcularCustoFragmentos({ fragmentos, anomalia, energiaSemFragmentos });
    const energiaMaxima = calcularEnergiaMaxima({
        ...energia, custoFragmentos: custoFragmentos.conta.total, bonus, ajustes,
    });
    const defesa = calcularDefesa(base);

    return {
        atributos,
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
            nivel, bonus, ajustes, ofegantes: dto.ofegantes,
            corteSanidade: calcularEfeitoSanidade(sanidade).corte,
        }),
        faixaEnergiaNegativa: calcularFaixaEnergiaNegativa(nivel),
        testes: montarRegistro(ATRIBUTOS, (atributo) => ({
            dados: calcularDadosTeste({ ...base, atributo }),
            valor: calcularValorTeste({ ...base, atributo }),
        })),
        dts: montarRegistro(ATRIBUTOS, (atributo) => calcularDtAtributo({ ...base, atributo })),
        dtPersonagem: calcularDtPersonagem(base),
        defesa,
        reacoes: montarRegistro(Object.values(ReacaoEnum), (reacao) =>
            calcularReacao({ ...base, reacao })),
        aparar: maestria === MaestriaEnum.APARAR
            ? montarContaLivre([...defesa.parcelas, { origem: "Luta", valor: atributos.LUTA }])
            : null,
        resistencias: calcularResistencias(base),
        fraquezas: habilidades.includes(HabilidadeEnum.MUTAVEL)
            ? obterFraquezasMutacoes(mutacoes, atributos.VIGOR) : {},
        dadosIniciativa: calcularDadosIniciativa({ ...base, destreza: atributos.DESTREZA }),
        agePorUltimo: atributos.DESTREZA <= 0,
        deslocamento: calcularDeslocamento({
            ...base, destreza: atributos.DESTREZA, lento: tem(CondicaoEnum.LENTO),
        }),
        percepcao: calcularPercepcao({
            sentidos: atributos.SENTIDOS,
            breu: tem(CondicaoEnum.BREU),
            semVisao: tem(CondicaoEnum.CEGO) || tem(CondicaoEnum.ESCURIDAO),
            semAudicao: tem(CondicaoEnum.SURDO),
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

/** Os números que listas e combate mostram, tirados da mesma conta da ficha. */
export function resumirAgente(dto: AgenteCalcularDto): AgenteResumoDto {
    const agente = calcularAgente(dto);
    return {
        nivel: dto.nivel,
        vidaAtual: agente.vidaAtual,
        vidaMaxima: agente.vidaMaxima.total,
        energiaAtual: agente.energiaAtual,
        energiaMaxima: agente.energiaMaxima.total,
        defesa: agente.defesa.total,
    };
}
