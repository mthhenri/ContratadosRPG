import { AcaoInvestigacaoEnum, TipoAcaoEnum } from "../enums";
import { ACOES_INVESTIGACAO } from "./investigacao.dados";

// Exposta aqui também, para quem já a importava deste arquivo.
export { ACOES_INVESTIGACAO };

// Uma ação que o agente quer fazer.
export interface AcaoInvestigacao {
    readonly acao: AcaoInvestigacaoEnum;
    readonly emCombate?: boolean;

    // Vasculhar gastando a ação completa.
    readonly completa?: boolean;

    // Habilidade Olho Clínico: vira uma ação livre.
    readonly olhoClinico?: boolean;
}

// O que ela custa e o que muda no teste.
export interface AcaoCalculada {
    // O que gasta do turno de combate. Fora dele é `null`, e vale um turno de investigação.
    readonly gasta: TipoAcaoEnum | null;

    readonly turnos: number;
    readonly dados: number;
    readonly valor: number;

    // Examinar em combate: qualquer dano até o próximo turno a interrompe.
    readonly danoInterrompe: boolean;
}

// O que Vasculhar perde em combate sem gastar a ação completa.
const PRESSA = -5;

/**
 * Em combate, toda ação perde 1 dado e gasta a ação padrão, e algumas têm regra própria. Vigiar não
 * é possível, e a resposta é `null`. Livro: "Ações de Investigação" e "Investigação durante
 * Combate".
 */
export function calcularAcaoInvestigacao(acao: AcaoInvestigacao): AcaoCalculada | null {
    const { dados, turnos } = ACOES_INVESTIGACAO[acao.acao];

    if (!acao.emCombate) return { gasta: null, turnos, dados, valor: 0, danoInterrompe: false };
    if (acao.acao === AcaoInvestigacaoEnum.VIGIAR) return null;

    const gasta = obterGasto(acao);
    const apressada = acao.acao === AcaoInvestigacaoEnum.VASCULHAR
        && gasta !== TipoAcaoEnum.COMPLETA;

    return {
        gasta,
        turnos,
        dados: dados - 1,
        valor: apressada ? PRESSA : 0,
        danoInterrompe: acao.acao === AcaoInvestigacaoEnum.EXAMINAR,
    };
}

/** O que a ação gasta do turno de combate. */
function obterGasto({ acao, completa, olhoClinico }: AcaoInvestigacao): TipoAcaoEnum {
    if (olhoClinico) return TipoAcaoEnum.LIVRE;
    if (acao === AcaoInvestigacaoEnum.PESQUISAR) return TipoAcaoEnum.TURNO;

    return acao === AcaoInvestigacaoEnum.VASCULHAR && completa
        ? TipoAcaoEnum.COMPLETA : TipoAcaoEnum.PADRAO;
}
