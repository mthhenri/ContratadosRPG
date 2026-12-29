import type { CondicaoEnum } from "../enums";
import { ehCondicaoDano } from "./condicoes";
import type { AtaqueMontarDto, PerfilArmaDto } from "./dano.dtos";
import { LeitorArma } from "./leitor-arma";

// As funções antigas: cada uma só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor o ataque, para saber o que o item é nele. */
export function montarPerfilArma(dto: AtaqueMontarDto): PerfilArmaDto {
    return new LeitorArma(dto).montarPerfil();
}

/** O nome antigo de `ehCondicaoDano`. */
export function ehCondicaoDeDano(condicao: CondicaoEnum): boolean {
    return ehCondicaoDano(condicao);
}
