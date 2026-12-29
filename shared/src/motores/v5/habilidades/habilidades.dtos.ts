import type { AtributosDto } from "../atributos";
import type { ModificadoresDto } from "../comum";
import type { AtributoEnum, HabilidadeEnum } from "../enums";
import type {
    AutorHabilidade, EfeitoAtivo, PotencialExtraido,
} from "./calculador-efeito";
import type { EntradaCusto, NumeroHabilidade } from "./calculador-habilidade";
import type { EscolhasAgente, MelhoriaConferida } from "./conferidor-melhorias";
import type { Mutacao } from "./mutacoes";
import type { UsoHabilidade } from "./usos";

// Os nomes antigos dos formatos. Cada um sai quando ninguém mais o usar.
export type AutorHabilidadeDto = AutorHabilidade;
export type EfeitoAtivoDto = EfeitoAtivo;
export type HabilidadesValidarDto = EscolhasAgente;
export type MelhoriaConferidaDto = MelhoriaConferida;
export type MutacaoDto = Mutacao;
export type NumeroHabilidadeDto = NumeroHabilidade;
export type PotencialExtraidoDto = PotencialExtraido;
export type UsoHabilidadeDto = UsoHabilidade;

// Daqui para baixo, o que só as funções antigas recebem.

export interface NivelHabilidadeEscolherDto extends HabilidadesValidarDto {
    readonly habilidade: HabilidadeEnum;
}

export interface CustoHabilidadeCalcularDto extends EntradaCusto {
    readonly habilidade: HabilidadeEnum;
    readonly atributos: AtributosDto;
}

export interface NumerosHabilidadeCalcularDto extends AutorHabilidadeDto, ModificadoresDto {
    readonly habilidade: HabilidadeEnum;

    // Atributo do teste do ataque, para o Golpe Esmagador e a Ruptura.
    readonly atributoAtaque?: AtributoEnum;
}
