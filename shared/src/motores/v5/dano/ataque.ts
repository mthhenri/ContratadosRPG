import type { ContaDto, DadoDto, ParcelaDto } from "../comum";
import type { AlcanceEnum, AtributoEnum, CondicaoEnum } from "../enums";
import { CalculadorAtaque } from "./calculador-ataque";
import { ehCondicaoDano } from "./condicoes";
import type {
    AtaqueMontarDto, BonusTesteAtaqueDto, CondicaoAtaqueDto, CondicoesAtaqueListarDto,
    DanoAtaqueDto, PerfilArmaDto,
} from "./dano.dtos";
import { LeitorArma } from "./leitor-arma";

// As funções antigas: cada uma só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor o ataque, para saber o que o item é nele. */
export function montarPerfilArma(dto: AtaqueMontarDto): PerfilArmaDto {
    return new LeitorArma(dto).montarPerfil();
}

/** Repassa ao motor o ataque, para saber o dado que a arma rola agora. */
export function obterDadoAtual(dto: AtaqueMontarDto): DadoDto | null {
    return new CalculadorAtaque(dto).obterDadoAtual();
}

/** Repassa ao motor o ataque, para saber o dano. */
export function calcularDanoAtaque(
    { parcelasDano, ...ataque }: AtaqueMontarDto,
): DanoAtaqueDto {
    return new CalculadorAtaque(ataque).calcularDano(parcelasDano);
}

/** Repassa ao motor o ataque, para saber o que o item muda no teste. */
export function calcularTesteAtaque(dto: AtaqueMontarDto): BonusTesteAtaqueDto {
    return new CalculadorAtaque(dto).calcularTeste();
}

/** Repassa ao motor o ataque, para saber o alcance. */
export function calcularAlcanceAtaque(dto: AtaqueMontarDto): AlcanceEnum {
    return new CalculadorAtaque(dto).calcularAlcance();
}

/** Repassa ao motor o ataque, para saber quanta resistência ele ignora. */
export function calcularResistenciaIgnorada(
    dto: AtaqueMontarDto, outras?: readonly ParcelaDto[],
): ContaDto {
    return new CalculadorAtaque(dto).calcularResistenciaIgnorada(outras);
}

/** Repassa ao motor o ataque, para saber as condições que ele aplica. */
export function listarCondicoesAtaque(
    { ataque, dtForcaSangramento, dtIntelecto }: CondicoesAtaqueListarDto,
): readonly CondicaoAtaqueDto[] {
    return new CalculadorAtaque(ataque)
        .listarCondicoes({ intelecto: dtIntelecto, forcaSangramento: dtForcaSangramento });
}

/** Repassa ao motor o ataque, para saber o atributo do teste. */
export function obterAtributoAtaque(dto: AtaqueMontarDto): AtributoEnum {
    return new LeitorArma(dto).montarPerfil().atributoTeste;
}

/** O nome antigo de `ehCondicaoDano`. */
export function ehCondicaoDeDano(condicao: CondicaoEnum): boolean {
    return ehCondicaoDano(condicao);
}
