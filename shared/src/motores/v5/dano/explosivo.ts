import { criarParcelaDados, criarParcelaFixa, somarFormulas, type ParcelaDto } from "../comum";
import { EXPLOSIVOS, ITENS, NOME_MODIFICACAO } from "../equipamento";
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
            NOME_MODIFICACAO[ModificacaoEnum.POTENTE], modificacoes.POTENTE, base.faces,
        ));
    }
    if (modificacoes.DETONANTE) {
        parcelas.push(criarParcelaFixa(
            NOME_MODIFICACAO[ModificacaoEnum.DETONANTE],
            modificacoes.DETONANTE * calcularMetadeMaximo(base),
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
    const lancador = dto.lancador?.modificacoes ?? {};
    const aerodinamica = modificacoes.AERODINAMICA ?? 0;

    const dados: ParcelaDto[] = [];
    const valor: ParcelaDto[] = [];
    if (lancador.MIRA_LASER) dados.push({ origem: "Mira Laser", valor: 1 });
    if (lancador.MIRA_DOT) valor.push({ origem: "Mira Dot", valor: 2 * lancador.MIRA_DOT });
    if (aerodinamica > 1) valor.push({ origem: "Aerodinâmica", valor: 2 * (aerodinamica - 1) });

    const niveisAlcance = (aerodinamica > 0 ? 1 : 0) + (lancador.ALCANCE ? 1 : 0);
    const posicionavel = modificacoes.POSICIONAVEL ?? 0;
    const turnosArea = definicao.turnosArea ?? 0;
    return {
        dano: calcularDano(dto),
        teste: { atributo: AtributoEnum.PONTARIA, dados, valor },
        alcance: definicao.alcance && deslocarAlcance(definicao.alcance, niveisAlcance),
        raio: definicao.raio + (modificacoes.ESTABILIZADA ?? 0),
        dadosReacaoAlvo: (definicao.dadosReacaoAlvo ?? 0) - (modificacoes.ADESIVA ?? 0),
        turnosArea: turnosArea > 0 ? turnosArea + (modificacoes.PERSISTENTE ?? 0) : 0,
        metrosDetonacao: posicionavel > 0
            ? METROS_POSICIONAVEL + METROS_POR_EMPILHAMENTO_POSICIONAVEL * (posicionavel - 1)
            : null,
        bonusDtPerceber: posicionavel > 0 ? obterBonusDtEmpilhamento(posicionavel) : null,
    };
}
