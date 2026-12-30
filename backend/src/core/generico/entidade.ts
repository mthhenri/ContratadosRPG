import type { PaginatedResult } from "@contratados-rpg/shared/interfaces";

declare const TIPO: unique symbol;

/** Um DTO com o programa rodando. Guarda o nome, e o TypeScript sabe o tipo. */
export type Dto<TDto = object> = string & { readonly [TIPO]: TDto };

/** Um DTO para a entidade: `dto<UsuarioCriarDto>()`. Quem escreve o nome é o `tools/dto-tipo.js`. */
export function dto<TDto extends object>(nome?: Dto<TDto>): Dto<TDto> {
    if (!nome) throw new Error("O código foi compilado sem o tools/dto-tipo.js");
    return nome;
}

/** Os DTOs que entram numa operação. Com mais de um, quem chama diz qual é. */
type Entradas = readonly [Dto, ...Dto[]];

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
    /** O que entra em cada operação. A que não estiver aqui não existe para esta entidade. */
    readonly entradas: {
        readonly listar: Entradas;
        /** O primeiro também aponta quem alterar, excluir e reativar. */
        readonly recuperar: Entradas;
        readonly criar?: Entradas;
        readonly alterar?: Entradas;
        readonly excluir?: Entradas;
        readonly reativar?: Entradas;
    };
    /** O que sai de cada operação, quando quem chama não diz outro DTO. */
    readonly saidas: {
        readonly listar: Dto;
        readonly recuperar: Dto;
        readonly criar?: Dto;
        readonly alterar?: Dto;
        readonly reativar?: Dto;
    };
}

/** Guarda os nomes exatos da entidade, para o TypeScript conferir cada DTO e cada campo. */
export function criarEntidade<const TEntidade extends Entidade>(
    entidade: TEntidade,
): TEntidade {
    return entidade;
}

export type Operacao = keyof Entidade["entradas"];

type Tipo<TDto> = TDto extends Dto<infer TTipo extends object> ? TTipo : never;

/** Qualquer DTO que a operação aceita. É o que chega no espaço custom. */
export type Entrada<TEntidade extends Entidade, TOperacao extends Operacao> =
    TEntidade["entradas"][TOperacao] extends readonly (infer TDto)[] ? Tipo<TDto> : never;

/** O único DTO que a operação aceita. Se houver mais de um, quem chama precisa dizer qual. */
export type EntradaPadrao<TEntidade extends Entidade, TOperacao extends Operacao> =
    TEntidade["entradas"][TOperacao] extends readonly [infer TDto] ? Tipo<TDto> : never;

/** Os DTOs que podem sair: os da entidade, ou outro que só tenha campos dela. */
export type Saida<TEntidade extends Entidade, TSaida> =
    | { readonly [TCampo in keyof TSaida]: TCampo extends keyof TEntidade["campos"] ? unknown : never }
    | { [TOperacao in keyof Entidade["saidas"]]-?: SaidaPadrao<TEntidade, TOperacao> }[keyof Entidade["saidas"]];

/** O DTO que sai quando quem chama não diz outro. */
export type SaidaPadrao<TEntidade extends Entidade, TOperacao extends keyof Entidade["saidas"]> =
    Tipo<TEntidade["saidas"][TOperacao]>;

/** O registro como ele está no banco, com os campos da saída do recuperar. */
export type Registro<TEntidade extends Entidade> = SaidaPadrao<TEntidade, "recuperar">;

/** Os campos da entidade, para filtrar ou gravar. */
export type Campos<TEntidade extends Entidade> =
    { readonly [TCampo in keyof TEntidade["campos"]]?: unknown };

/** Os campos para filtrar, mais o que controla a consulta e não é filtro. */
export type Filtros<TEntidade extends Entidade> = Campos<TEntidade> & Controles;

export interface Controles {
    /** Sem ela, só os ativos. */
    readonly situacao?: "ATIVOS" | "EXCLUIDOS" | "TODOS";
    readonly ordenarPor?: string;
    readonly direcao?: "ASC" | "DESC";
    readonly pagina?: number;
    readonly itensPorPagina?: number;
    readonly allRows?: boolean;
}

/** Com página no DTO, volta uma página. Sem ela, volta a lista. */
export type Listagem<TDto, TLinha> =
    TDto extends { readonly pagina: number } ? PaginatedResult<TLinha> : TLinha[];
