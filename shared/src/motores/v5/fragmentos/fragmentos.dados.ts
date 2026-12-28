import type { DadoDto } from "../comum";
import { ModuloFragmentoEnum, MoldeDomEnum, PatenteEnum } from "../enums";
import type { MercadoFragmentoDto } from "./fragmentos.dtos";

/** Do mais fraco ao excepcional; a posição é a linha das tabelas de Dom. */
export const MODULOS: readonly ModuloFragmentoEnum[] = Object.values(ModuloFragmentoEnum);

export const NOME_MOLDE_DOM: Readonly<Record<MoldeDomEnum, string>> = {
    [MoldeDomEnum.DANO]: "Dano",
    [MoldeDomEnum.TESTE]: "Teste",
    [MoldeDomEnum.PROTECAO]: "Proteção",
    [MoldeDomEnum.CONTROLE]: "Controle",
    [MoldeDomEnum.PERCEPCAO]: "Percepção",
    [MoldeDomEnum.MOVIMENTO]: "Movimento",
    [MoldeDomEnum.SUSTENTO]: "Sustento",
    [MoldeDomEnum.DOMINIO]: "Domínio",
    [MoldeDomEnum.VITALIDADE]: "Vitalidade",
    [MoldeDomEnum.FENOMENO]: "Fenômeno",
};

/** Energia máxima que cada Módulo tira. Fonte: docs/core/sistema-v5.0.0.md — "Custo". */
export const CUSTO_MODULO: readonly number[] = [2, 3, 5, 7, 10, 13, 18, 25];
/** O VII na forma natural não tem Módulo anterior. */
export const CUSTO_NATURAL_VII = 1;

const d = (quantidade: number, faces: number): DadoDto => ({ quantidade, faces });

/**
 * Tabelas dos moldes, do VII ao I. O Módulo Zero usa a linha do I.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Dom".
 */
export const DANO_DOM: readonly {
    readonly adormecido: readonly DadoDto[];
    readonly desperto: readonly DadoDto[];
}[] = [
    { adormecido: [d(1, 6)], desperto: [d(2, 6)] },
    { adormecido: [d(1, 8)], desperto: [d(2, 8)] },
    { adormecido: [d(1, 10)], desperto: [d(2, 10)] },
    { adormecido: [d(1, 12)], desperto: [d(2, 12)] },
    { adormecido: [d(1, 20)], desperto: [d(2, 20)] },
    { adormecido: [d(1, 20), d(1, 10)], desperto: [d(1, 20), d(2, 10)] },
    { adormecido: [d(2, 20)], desperto: [d(3, 20)] },
];
export const SUSTENTO_VIDA: typeof DANO_DOM = [
    { adormecido: [d(1, 4)], desperto: [d(2, 4)] },
    { adormecido: [d(1, 6)], desperto: [d(2, 6)] },
    { adormecido: [d(1, 8)], desperto: [d(2, 8)] },
    { adormecido: [d(1, 10)], desperto: [d(2, 10)] },
    { adormecido: [d(1, 12)], desperto: [d(2, 12)] },
    { adormecido: [d(1, 12), d(1, 8)], desperto: [d(1, 12), d(2, 8)] },
    { adormecido: [d(2, 12)], desperto: [d(3, 12)] },
];
export const DEFESA_DOM: readonly number[] = [1, 1, 2, 2, 3, 3, 4];
/** Módulos em que a Proteção de Defesa também sobe uma reação: VI, IV e II. */
export const DEFESA_DOM_COM_REACAO: readonly number[] = [1, 3, 5];
export const CONTROLE_DOM: readonly number[] = [1, 3, 4, 6, 7, 9, 10];
export const VITALIDADE_DOM: readonly number[] = [3, 6, 9, 12, 18, 24, 30];
export const ALCANCE_DOM: readonly number[] = [3, 6, 9, 12, 18, 24, 30];

const mercado = (venda: number, patenteMinima: PatenteEnum): MercadoFragmentoDto =>
    ({ venda, compra: venda * 2, patenteMinima });

/** O Módulo Zero não é comprado nem vendido. Fonte: livro, "Fragmentos", "Compra e Venda". */
export const MERCADO_FRAGMENTO: Readonly<
    Record<ModuloFragmentoEnum, MercadoFragmentoDto | null>
> = {
    [ModuloFragmentoEnum.VII]: mercado(150, PatenteEnum.OPERADOR),
    [ModuloFragmentoEnum.VI]: mercado(300, PatenteEnum.EXPERIENTE),
    [ModuloFragmentoEnum.V]: mercado(500, PatenteEnum.VETERANO),
    [ModuloFragmentoEnum.IV]: mercado(1100, PatenteEnum.FORCA_TAREFA),
    [ModuloFragmentoEnum.III]: mercado(2300, PatenteEnum.FORCA_TAREFA_ESPECIAL),
    [ModuloFragmentoEnum.II]: mercado(4700, PatenteEnum.OPERACOES_ESPECIAIS),
    [ModuloFragmentoEnum.I]: mercado(10000, PatenteEnum.LIDER_OPERACIONAL),
    [ModuloFragmentoEnum.ZERO]: null,
};
