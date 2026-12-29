import type { BonusDto, DadoDto } from "../comum";
import { CalculadorDoms, listarBonusAnomalia } from "./calculador-doms";
import type {
    BonusFragmentosListarDto, DanoFragmentoDto, DanoFragmentosListarDto, DomAtivoDto, DomDto,
    DomNumerosDto, FragmentoAgenteDto, FragmentosContextoDto, SituacaoDomDto,
} from "./fragmentos.dtos";
import { LeitorDom } from "./leitor-dom";

// As funções antigas: cada uma só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor o Dom, para saber a linha da tabela que ele usa. */
export function ativarDom(
    fragmento: FragmentoAgenteDto, dom: DomDto, contexto: Omit<FragmentosContextoDto, "fragmentos">,
): DomAtivoDto {
    return new CalculadorDoms({ ...contexto, fragmentos: [] }).ativarDom(fragmento, dom);
}

/** Repassa ao motor os fragmentos, para saber quais Doms valem. */
export function listarDomsAtivos(dto: FragmentosContextoDto): readonly DomAtivoDto[] {
    return new CalculadorDoms(dto).listarAtivos();
}

/** Repassa ao motor um Dom, para saber o que ele soma na ficha. */
export function listarBonusDom(
    ativo: DomAtivoDto, sustentoMentalAtivo: boolean,
): readonly BonusDto[] {
    return new LeitorDom(ativo).listarBonus(sustentoMentalAtivo);
}

/** Repassa ao motor os fragmentos, para saber o que todos somam na ficha. */
export function listarBonusFragmentos(
    { sustentoMentalAtivo, ...agente }: BonusFragmentosListarDto,
): readonly BonusDto[] {
    return new CalculadorDoms(agente).listarBonus(sustentoMentalAtivo);
}

/** O nome antigo de `listarBonusAnomalia`. */
export function listarBonusAnomaliaBiologica(): readonly BonusDto[] {
    return listarBonusAnomalia();
}

/** Repassa ao motor um Dom, para saber o que ele faz fora dos números da ficha. */
export function obterNumerosDom(ativo: DomAtivoDto, deslocamento?: number): DomNumerosDto {
    return new LeitorDom(ativo).obterNumeros(deslocamento);
}

/** Repassa ao motor um Dom, para saber os dados de dano dele. */
export function obterDadosDano(ativo: DomAtivoDto): readonly DadoDto[] {
    return new LeitorDom(ativo).obterDadosDano();
}

/** Repassa ao motor um Dom, para saber o dano dele num ataque. */
export function montarDanoDom(ativo: DomAtivoDto): DanoFragmentoDto {
    return new LeitorDom(ativo).montarDano();
}

/** Repassa ao motor os fragmentos e o ataque, para saber o dano que eles somam. */
export function listarDanoFragmentos(
    { itemId, semNaCarne, ...agente }: DanoFragmentosListarDto,
): readonly DanoFragmentoDto[] {
    return new CalculadorDoms(agente).listarDano({ itemId, semNaCarne });
}

/** Repassa ao motor os fragmentos, para saber se um Dom vale agora. */
export function avaliarDom(
    contexto: FragmentosContextoDto, fragmento: FragmentoAgenteDto, dom: DomDto,
): SituacaoDomDto {
    return new CalculadorDoms(contexto).avaliarDom(fragmento, dom);
}
