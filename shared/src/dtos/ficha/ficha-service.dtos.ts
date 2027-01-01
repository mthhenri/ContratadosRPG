import type { CampanhaInventarioItemDto, CampanhaMembroInternoRecuperadoDto } from "../campanha";
import type { TipoFichaEnum } from "../../enums";
import type { FichaJogadorDadosDto } from "./ficha.dtos";
import type { FichaCriadaDto, FichaRecuperadaDto } from "./ficha-operacao.dtos";

/** As fichas que um jogador da campanha enxerga, pedidas por quem monta a tela dele. */
export interface FichaAlvoListarDto {
    readonly campanhaId: number;
    readonly usuarioAlvoId: number;
}

/** As fichas que o papel de um membro enxerga na campanha. */
export interface FichaMembroListarDto {
    readonly campanhaId: number;
    readonly membro: CampanhaMembroInternoRecuperadoDto;
}

/** Quem precisa ser membro, não espectador. `campanhaId` nulo é ficha solta: ninguém qualifica. */
export interface FichaMembroAlvoConferirDto {
    readonly campanhaId: number | null;
    readonly usuarioId: number;
}

/** Quem precisa ser mestre da campanha. */
export interface FichaMestreAlvoConferirDto {
    readonly campanhaId: number;
    readonly usuarioId: number;
}

/** Quem cria ameaça: mestre desta campanha ou, sem campanha, de alguma. */
export interface FichaMestreConferirDto {
    readonly campanhaId: number | null;
}

/** As duas gravações de uma transferência de item entre a ficha e o inventário de esquadrão. */
export interface FichaInventarioTransferenciaGravarDto {
    readonly id: number;
    readonly dados: FichaJogadorDadosDto;
    readonly campanhaId: number;
    readonly itens: readonly CampanhaInventarioItemDto[];
}

/** A ficha que acabou de entrar numa campanha, com o que decide quem é avisado. */
export interface FichaEntradaCampanhaAvisarDto {
    readonly ficha: FichaCriadaDto;
    readonly tipo: TipoFichaEnum;
    readonly oculta: boolean;
}

/** A ficha antes e depois de uma mudança, para avisar só as listas que mudaram. */
export interface FichaRecortesEmitirDto {
    readonly anterior: FichaRecuperadaDto;
    readonly posterior: FichaRecuperadaDto;
    readonly tipoForcado?: TipoFichaEnum;
}

/** Se um usuário enxerga a ficha, e como. */
export interface FichaVisibilidadeAvaliarDto {
    readonly ficha: FichaRecuperadaDto;
    readonly usuarioId: number;
}

/** A trava da versão das regras para um usuário sobre uma ficha. */
export interface FichaAcessoMotorConferirDto {
    readonly ficha: FichaRecuperadaDto;
    readonly usuarioId: number;
}

/** Se o usuário é o mestre da campanha onde está a ficha de que esta é cópia. */
export interface FichaMestreOriginalConferirDto {
    readonly ficha: FichaRecuperadaDto;
    readonly usuarioId: number;
}

/** A ficha com o que quem pediu pode fazer nela. */
export interface FichaComPermissaoRecuperadaDto {
    readonly ficha: FichaRecuperadaDto;
    readonly podeEditar: boolean;
}
