import type { DirecaoEnum, OperacaoEnum, SituacaoEnum } from "@contratados-rpg/shared/enums";
import type { PaginatedResult } from "@contratados-rpg/shared/interfaces";
import { MissingDtoTransformException } from "../exceptions";

declare const TIPO: unique symbol;

/** Um DTO com o programa rodando. Guarda o nome, e o TypeScript sabe o tipo. */
export type Dto<TDto = object> = string & { readonly [TIPO]: TDto };

/** Um DTO para a entidade: `dto<UsuarioCriarDto>()`. Quem escreve o nome é o `tools/dto-type.js`. */
export function dto<TDto extends object>(nome?: Dto<TDto>): Dto<TDto> {
    if (!nome) throw new MissingDtoTransformException();
    return nome;
}

/** Os DTOs que entram numa operação. Com mais de um, quem chama diz qual é. */
type Entradas = readonly [Dto, ...Dto[]];

/** O que entra em cada operação. A que não estiver aqui não existe para a entidade. */
export interface EntidadeEntradas {
    readonly [OperacaoEnum.LISTAR]: Entradas;
    /** O primeiro também aponta quem alterar, excluir e reativar. */
    readonly [OperacaoEnum.RECUPERAR]: Entradas;
    readonly [OperacaoEnum.CRIAR]?: Entradas;
    readonly [OperacaoEnum.ALTERAR]?: Entradas;
    readonly [OperacaoEnum.EXCLUIR]?: Entradas;
    readonly [OperacaoEnum.REATIVAR]?: Entradas;
}

/** O que sai de cada operação, quando quem chama não diz outro DTO. */
export interface EntidadeSaidas {
    readonly [OperacaoEnum.LISTAR]: Dto;
    readonly [OperacaoEnum.RECUPERAR]: Dto;
    readonly [OperacaoEnum.CRIAR]?: Dto;
    readonly [OperacaoEnum.ALTERAR]?: Dto;
    readonly [OperacaoEnum.REATIVAR]?: Dto;
}

/** Tudo o que os genéricos precisam saber de uma tabela. */
export interface Entidade {
    readonly tabela: string;
    /** O nome que aparece no "não encontrado". */
    readonly nome: string;
    /**
     * Cada campo e a coluna dele.
     * `"tipo_usuario.codigo"` busca na outra tabela, por `tipo_usuario_id`.
     * `"inicio_data::text"` lê a data como texto.
     */
    readonly campos: Readonly<Record<string, string>>;
    /** Os filtros que têm índice no banco. Declarados, toda consulta precisa trazer um. */
    readonly principais?: readonly string[];
    /** O campo que ordena as listas: `"nome"`, `"criadaEm DESC"` ou `"inicioData, id"`. */
    readonly ordem: string;
    /** Os campos em que o filtro `busca` procura, todos de uma vez. */
    readonly busca?: readonly string[];
    /** O que entra em cada operação. */
    readonly entradas: EntidadeEntradas;
    /** O que sai de cada operação. */
    readonly saidas: EntidadeSaidas;
}

/** Guarda os nomes exatos da entidade, para o TypeScript conferir cada DTO e cada campo. */
export function criarEntidade<const TEntidade extends Entidade>(entidade: TEntidade): TEntidade {
    return entidade;
}

/** Uma operação da entidade. */
export type Operacao = keyof EntidadeEntradas;

type Tipo<TDto> = TDto extends Dto<infer TTipo extends object> ? TTipo : never;

/** Qualquer DTO que a operação aceita. É o que chega no espaço custom. */
export type Entrada<
    TEntidade extends Entidade,
    TOperacao extends Operacao,
> = TEntidade["entradas"][TOperacao] extends readonly (infer TDto)[] ? Tipo<TDto> : never;

/** O único DTO que a operação aceita. Se houver mais de um, quem chama precisa dizer qual. */
export type EntradaPadrao<
    TEntidade extends Entidade,
    TOperacao extends Operacao,
> = TEntidade["entradas"][TOperacao] extends readonly [infer TDto] ? Tipo<TDto> : never;

/** Os DTOs que podem sair: os da entidade, ou outro que só tenha campos dela. */
export type Saida<TEntidade extends Entidade, TSaida> =
    | { readonly [TCampo in keyof TSaida]: TCampo extends keyof TEntidade["campos"] ? unknown : never }
    | { [TOperacao in keyof EntidadeSaidas]-?: SaidaPadrao<TEntidade, TOperacao> }[keyof EntidadeSaidas];

/** O DTO que sai quando quem chama não diz outro. */
export type SaidaPadrao<TEntidade extends Entidade, TOperacao extends keyof EntidadeSaidas> = Tipo<
    TEntidade["saidas"][TOperacao]
>;

/** O registro como ele está no banco, com os campos da saída do recuperar. */
export type Registro<TEntidade extends Entidade> = SaidaPadrao<TEntidade, OperacaoEnum.RECUPERAR>;

/** Os campos da entidade, para filtrar ou gravar. */
export type Campos<TEntidade extends Entidade> = { readonly [TCampo in keyof TEntidade["campos"]]?: unknown };

/** Os campos para filtrar, mais o que controla a consulta e não é filtro. */
export type Filtros<TEntidade extends Entidade> = Campos<TEntidade> & Controles;

export interface Controles {
    /** Sem ela, só os ativos. */
    readonly situacao?: SituacaoEnum;
    readonly ordenarPor?: string;
    readonly direcao?: DirecaoEnum;
    readonly pagina?: number;
    readonly itensPorPagina?: number;
    readonly allRows?: boolean;
    /** Procura o termo nos campos que a entidade declara em `busca`. */
    readonly busca?: string;
}

/** Com página no DTO, volta uma página. Sem ela, volta a lista. */
export type Listagem<TDto, TLinha> = TDto extends { readonly pagina: number } ? PaginatedResult<TLinha> : TLinha[];
