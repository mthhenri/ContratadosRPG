import { criarParcelaDados, criarParcelaFixa, somarFormulas, type ParcelaDto } from "../comum";
import {
    contarVezes, EXPLOSIVOS, ITENS, listarModificacoesVigentes, NOME_MODIFICACAO,
} from "../equipamento";
import { AtributoEnum, ModificacaoEnum } from "../enums";
import { deslocarAlcance, obterBonusDtEmpilhamento } from "../testes";
import { calcularMetadeMaximo, obterTrocaTipo } from "./ataque";
import type {
    DanoAtaqueDto, ExplosivoCalculadoDto, ExplosivoCalcularDto,
} from "./dano.dtos";

const METROS_POSICIONAVEL = 30;
const METROS_POR_EMPILHAMENTO_POSICIONAVEL = 5;

function calcularDano(
    { explosivo, parcelasDano = [] }: ExplosivoCalcularDto,
): DanoAtaqueDto | null {
    const { item, modificacoes } = explosivo;
    const definicao = EXPLOSIVOS[item];
    if (!definicao?.base || !definicao.tipo) return null;
    const { base, tipo } = definicao;
    const parcelas = [criarParcelaDados(ITENS[item].nome, base.quantidade, base.faces)];
    if (modificacoes.POTENTE) {
        parcelas.push(criarParcelaDados(
            NOME_MODIFICACAO[ModificacaoEnum.POTENTE],
            modificacoes.POTENTE * contarVezes(explosivo, ModificacaoEnum.POTENTE), base.faces,
        ));
    }
    if (modificacoes.DETONANTE) {
        parcelas.push(criarParcelaFixa(
            NOME_MODIFICACAO[ModificacaoEnum.DETONANTE],
            modificacoes.DETONANTE * calcularMetadeMaximo(base)
                * contarVezes(explosivo, ModificacaoEnum.DETONANTE),
        ));
    }
    parcelas.push(...parcelasDano);
    const troca = obterTrocaTipo(modificacoes);
    return {
        formula: somarFormulas(parcelas), tipo: troca?.inteira ? troca.tipo : tipo, troca, base,
    };
}

/**
 * Explosivo arremessado, ou Míssil disparado pela Bazuca. Quem reage com sucesso sofre a metade,
 * que vem antes das resistências (ver `calcularDanoRecebido`), e nenhuma condição.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Explosivos" e "Exóticos" (Bazuca).
 */
export function calcularExplosivo(dto: ExplosivoCalcularDto): ExplosivoCalculadoDto {
    const { item, modificacoes } = dto.explosivo;
    const definicao = EXPLOSIVOS[item];
    if (!definicao) throw new RangeError(`${ITENS[item].nome} não é um explosivo.`);
    const lancador = dto.lancador ? listarModificacoesVigentes(dto.lancador) : {};
    const aerodinamica = modificacoes.AERODINAMICA ?? 0;
    const doLancador = (modificacao: ModificacaoEnum): number =>
        (lancador[modificacao] ?? 0) * contarVezes(dto.lancador ?? {}, modificacao);
    const doExplosivo = (modificacao: ModificacaoEnum): number =>
        (modificacoes[modificacao] ?? 0) * contarVezes(dto.explosivo, modificacao);
    const vezesAerodinamica = contarVezes(dto.explosivo, ModificacaoEnum.AERODINAMICA);

    const dados: ParcelaDto[] = [];
    const valor: ParcelaDto[] = [];
    const laser = doLancador(ModificacaoEnum.MIRA_LASER);
    const dot = doLancador(ModificacaoEnum.MIRA_DOT);
    if (laser) dados.push({ origem: "Mira Laser", valor: laser });
    if (dot) valor.push({ origem: "Mira Dot", valor: 2 * dot });
    if (aerodinamica > 1) {
        const soma = 2 * (aerodinamica - 1) * vezesAerodinamica;
        valor.push({ origem: "Aerodinâmica", valor: soma });
    }

    const niveisAlcance = (aerodinamica > 0 ? vezesAerodinamica : 0)
        + doLancador(ModificacaoEnum.ALCANCE);
    const posicionavel = modificacoes.POSICIONAVEL ?? 0;
    const vezesPosicionavel = contarVezes(dto.explosivo, ModificacaoEnum.POSICIONAVEL);
    const turnosArea = definicao.turnosArea ?? 0;
    return {
        dano: calcularDano(dto),
        teste: { atributo: AtributoEnum.PONTARIA, dados, valor },
        alcance: definicao.alcance && deslocarAlcance(definicao.alcance, niveisAlcance),
        raio: definicao.raio + doExplosivo(ModificacaoEnum.ESTABILIZADA),
        dadosReacaoAlvo: (definicao.dadosReacaoAlvo ?? 0) - doExplosivo(ModificacaoEnum.ADESIVA),
        turnosArea: turnosArea > 0 ? turnosArea + doExplosivo(ModificacaoEnum.PERSISTENTE) : 0,
        metrosDetonacao: posicionavel > 0
            ? METROS_POSICIONAVEL + METROS_POR_EMPILHAMENTO_POSICIONAVEL
                * (posicionavel - 1) * vezesPosicionavel
            : null,
        bonusDtPerceber: posicionavel > 0
            ? obterBonusDtEmpilhamento(posicionavel) * vezesPosicionavel : null,
    };
}
