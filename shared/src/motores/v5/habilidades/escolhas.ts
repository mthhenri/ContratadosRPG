import type { FormacaoDto } from "../classes";
import { ClasseEnum, type HabilidadeEnum, type MelhoriaNivelEnum } from "../enums";
import { ConferidorMelhorias } from "./conferidor-melhorias";
import type {
    HabilidadesValidarDto, MelhoriaConferidaDto, NivelHabilidadeEscolherDto,
} from "./habilidades.dtos";
import { LeitorHabilidades } from "./leitor-habilidades";
import type { CamadaHabilidade } from "./melhorias.dados";

// As funções antigas: cada uma só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor a formação, para saber a habilidade que ela já traz. */
export function obterHabilidadeInicial(formacao: FormacaoDto): HabilidadeEnum {
    return new LeitorHabilidades(formacao).obterInicial();
}

/** Repassa ao motor a formação, para saber de onde a habilidade é. */
export function obterCamadaHabilidade(
    habilidade: HabilidadeEnum, formacao: FormacaoDto,
): CamadaHabilidade | null {
    return new LeitorHabilidades(formacao).obterCamada(habilidade);
}

/** Repassa ao motor a formação, para saber o que ela pode escolher numa melhoria. */
export function listarHabilidadesDisponiveis(
    melhoria: MelhoriaNivelEnum, formacao: FormacaoDto,
): readonly HabilidadeEnum[] {
    return new LeitorHabilidades(formacao).listarDisponiveis(melhoria);
}

/** Repassa ao motor as escolhas, para contar as Fortificações. A classe não muda essa conta. */
export function contarFortificacoes(
    { nivel, escolhas }: Pick<HabilidadesValidarDto, "nivel" | "escolhas">,
): number {
    const classe = ClasseEnum.COMBATENTE;

    return new ConferidorMelhorias({ classe, nivel, escolhas }).contarFortificacoes();
}

/** Repassa ao motor as escolhas, para saber como está cada Nível. */
export function conferirMelhorias(dto: HabilidadesValidarDto): readonly MelhoriaConferidaDto[] {
    return new ConferidorMelhorias(dto).listarNiveis();
}

/** Repassa ao motor as escolhas, para saber em que Nível uma habilidade nova entra. */
export function escolherNivelHabilidade(
    { habilidade, ...agente }: NivelHabilidadeEscolherDto,
): number | null {
    return new ConferidorMelhorias(agente).escolherNivel(habilidade);
}

/** Repassa ao motor as escolhas, para saber o que não fecha. */
export function validarHabilidades(dto: HabilidadesValidarDto): readonly string[] {
    return new ConferidorMelhorias(dto).listarProblemas();
}
