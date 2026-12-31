import type { Knex } from "knex";
import { ComparacaoEnum, DirecaoEnum, OperacaoEnum, SituacaoEnum } from "@contratados-rpg/shared/enums";
import { PaginatedResult } from "@contratados-rpg/shared/interfaces";
import { transactionContext, TransactionService } from "../../database/transaction.service";
import {
    EmptyFilterException,
    MissingPrimaryFilterException,
    NothingToSaveException,
    ReadOnlyFieldException,
    ResourceConflictException,
    ResourceNotFoundException,
    UnknownFieldException,
} from "../exceptions";
import type {
    Campos,
    Controles,
    Dto,
    Entidade,
    Filtros,
    EntidadeSaidas,
    Saida,
    SaidaPadrao,
} from "./entity";
import { lerCampos, validarEstrutura } from "./structure";
import { copiarCampos, type Valores } from "./values";

type Linha = Valores & { readonly id: number };
type Consulta = Knex.QueryBuilder<Linha, Linha[]>;
type Pagina = { readonly pagina: number };

/** As tabelas de tipo guardam um código, sempre comparado por inteiro. */
const PREFIXO_TIPO = "tipo_";
/** Na entidade, diz para ler a data como texto. Na gravação, sai. */
const LEITURA_COMO_TEXTO = "::text";
/** O campo do DTO com o termo da busca. */
const CAMPO_BUSCA: keyof Controles = "busca";
/** O campo do DTO com a versão que a pessoa abriu. */
const CAMPO_VERSAO = "updatedDate";
/** O que o DTO diz sobre como consultar. Não é filtro. */
const CONTROLES: readonly (keyof Controles)[] = [
    "situacao",
    "ordenarPor",
    "direcao",
    "pagina",
    "itensPorPagina",
    "allRows",
];

/**
 * O que todo repositório ganha pronto. Entra um DTO, sai um DTO.
 * Todo método devolve o DTO de saída da entidade, ou outro, dito pelo tipo:
 *
 *   recuperar<UsuarioSessaoDto>({ id })
 *
 * A REGRA ESTÁ ESCRITA EM `generics.md`, passo a passo. Para mudar um comportamento, mude o texto.
 */
export abstract class GenericRepository<TEntidade extends Entidade> {
    /** Junta várias gravações numa só: ou vale tudo, ou não vale nada. */
    readonly transactionService: TransactionService;

    constructor(
        protected readonly conexao: Knex,
        readonly entidade: TEntidade,
    ) {
        this.transactionService = new TransactionService(conexao);
    }

    /** Todos os registros que passam nos filtros. */
    async listar<TSaida extends Saida<TEntidade, TSaida> = SaidaPadrao<TEntidade, OperacaoEnum.LISTAR>>(
        dto: Filtros<TEntidade> & Pagina,
        saida?: Dto<TSaida>,
    ): Promise<PaginatedResult<TSaida>>;
    async listar<TSaida extends Saida<TEntidade, TSaida> = SaidaPadrao<TEntidade, OperacaoEnum.LISTAR>>(
        dto: Filtros<TEntidade>,
        saida?: Dto<TSaida>,
    ): Promise<TSaida[]>;
    async listar(dto: Valores & Controles, saida: Dto = this.entidade.saidas[OperacaoEnum.LISTAR]): Promise<unknown> {
        // A consulta, com os filtros do DTO. No listar, texto procura o pedaço.
        const consulta = this.consultar(dto, saida, ComparacaoEnum.CONTEM);

        // A ordem das linhas.
        this.ordenar(consulta, dto, saida);

        // Com página no DTO, vem só aquela página e o total. Sem ela, vem tudo.
        const listados = await (dto.pagina ? this.paginar(consulta, dto) : consulta);

        return listados;
    }

    /** Um listar que só retorna um. Sem achar, devolve `null`. */
    async recuperar<TSaida extends Saida<TEntidade, TSaida> = SaidaPadrao<TEntidade, OperacaoEnum.RECUPERAR>>(
        dto: Filtros<TEntidade>,
        saida?: Dto<TSaida>,
    ): Promise<TSaida | null> {
        // Sem DTO de saída dito na chamada, vale o da entidade.
        const escolhida: Dto = saida ?? this.entidade.saidas[OperacaoEnum.RECUPERAR];

        // A primeira linha que bate. Aqui, texto tem de ser igual.
        const [encontrado = null] = await this.consultar(dto, escolhida, ComparacaoEnum.IGUAL).limit(1);
        const recuperado = encontrado as TSaida | null;

        return recuperado;
    }

    /** Quantos registros o filtro acha. */
    async contar(dto: Filtros<TEntidade>): Promise<number> {
        // A mesma consulta do listar, com texto igual.
        const saida: Dto = this.entidade.saidas[OperacaoEnum.LISTAR];
        const consulta = this.consultar(dto, saida, ComparacaoEnum.IGUAL);

        // Só o número de linhas.
        const total = await this.totalizar(consulta);

        return total;
    }

    /** Grava um registro novo e devolve como ele ficou. */
    async criar<TSaida extends Saida<TEntidade, TSaida> = SaidaPadrao<TEntidade, OperacaoEnum.CRIAR>>(
        dto: Campos<TEntidade>,
        saida?: Dto<TSaida>,
    ): Promise<TSaida> {
        // O espaço do repositório, para mudar os dados antes de gravar.
        const dados = this.criarCustom(dto);

        // De nome de campo para nome de coluna.
        const registro: Valores = this.traduzir(dados);

        // As colunas que toda tabela tem.
        const agora = this.conexao.fn.now();
        registro.created_date = agora;
        registro.updated_date = agora;
        registro.is_deleted = false;

        // A gravação.
        const [{ id }] = await this.tabela().insert(registro).returning("id");

        // O registro gravado, no DTO de saída.
        const criado = await this.responder(OperacaoEnum.CRIAR, id, saida);

        return criado;
    }

    /** Grava só o que veio. Com `updatedDate`, recusa se alguém alterou antes. */
    async alterar<TSaida extends Saida<TEntidade, TSaida> = SaidaPadrao<TEntidade, OperacaoEnum.ALTERAR>>(
        dto: Campos<TEntidade> & { readonly updatedDate?: unknown },
        saida?: Dto<TSaida>,
    ): Promise<TSaida> {
        // O espaço do repositório, para mudar os dados antes de gravar.
        const dados = this.alterarCustom(dto);

        // Qual é o registro.
        const consulta = this.apontar(dto, false);

        // A versão que a pessoa abriu, se o DTO trouxer.
        const versao = dados.updatedDate as string | undefined;
        if (versao) this.conferirVersao(consulta, versao);

        // O que muda. A data da alteração quem grava é o gatilho da tabela.
        const mudancas = copiarCampos(dados, [CAMPO_VERSAO]);
        const colunas = this.traduzir(this.separar(mudancas));

        // A gravação.
        const [gravado] = await consulta.update(colunas).returning("id");

        // Nada gravado: ou alguém alterou antes, ou o registro não existe.
        if (!gravado && versao) {
            throw new ResourceConflictException("Alguém alterou isto antes de você. Recarregue a tela.");
        }
        if (!gravado) throw new ResourceNotFoundException(this.entidade.nome);

        // O registro gravado, no DTO de saída.
        const alterado = await this.responder(OperacaoEnum.ALTERAR, gravado.id, saida);

        return alterado;
    }

    /** Marca como excluído. Nada é apagado do banco. */
    async excluir(dto: Campos<TEntidade>): Promise<void> {
        // Qual é o registro, entre os ativos.
        const consulta = this.apontar(dto, false);

        // A marca de excluído, e quando foi.
        const exclusao = {
            is_deleted: true,
            deleted_date: this.conexao.fn.now(),
        };

        await consulta.update(exclusao);
    }

    /** Desfaz o excluir. */
    async reativar<TSaida extends Saida<TEntidade, TSaida> = SaidaPadrao<TEntidade, OperacaoEnum.REATIVAR>>(
        dto: Campos<TEntidade>,
        saida?: Dto<TSaida>,
    ): Promise<TSaida> {
        // Qual é o registro, entre os excluídos.
        const consulta = this.apontar(dto, true);

        // A marca sai.
        const reativacao = {
            is_deleted: false,
            deleted_date: null,
        };

        const [gravado] = await consulta.update(reativacao).returning("id");
        if (!gravado) throw new ResourceNotFoundException(this.entidade.nome);

        // O registro de volta, no DTO de saída.
        const reativado = await this.responder(OperacaoEnum.REATIVAR, gravado.id, saida);

        return reativado;
    }

    // ── O espaço de cada repositório ────────────────────────────────────

    /** Aplica o filtro que não é um campo e devolve os outros. Vale para toda leitura. */
    protected listarCustom(_consulta: Consulta, filtros: Valores): Valores {
        return filtros;
    }

    /** Muda os dados antes de gravar um registro novo. */
    protected criarCustom(dados: Valores): Valores {
        return dados;
    }

    /** Muda os dados antes de gravar uma alteração. */
    protected alterarCustom(dados: Valores): Valores {
        return dados;
    }

    // ── Os passos ───────────────────────────────────────────────────────

    /** A tabela, dentro da transação aberta, se houver. */
    protected tabela(): Consulta {
        const conexao = transactionContext.getStore() ?? this.conexao;
        const tabela: Consulta = conexao(this.entidade.tabela);
        return tabela;
    }

    /** Monta a consulta com os filtros do DTO de entrada e os campos do DTO de saída. */
    private consultar(dto: Valores & Controles, saida: Dto, texto: ComparacaoEnum): Consulta {
        // Sem dizer a situação, só entram os registros ativos.
        const situacao: SituacaoEnum = dto.situacao ?? SituacaoEnum.ATIVOS;

        // O que controla a consulta não é filtro.
        const enviados = copiarCampos(dto, CONTROLES);
        this.validarFiltros(enviados);

        // Os excluídos, os ativos ou todos.
        const consulta = this.tabela();
        if (situacao !== SituacaoEnum.TODOS) this.situar(consulta, situacao === SituacaoEnum.EXCLUIDOS);

        // Os filtros próprios do repositório saem daqui.
        const restantes = this.listarCustom(consulta, enviados);

        // A busca, que procura em vários campos de uma vez.
        const termo = restantes.busca as string | undefined;
        if (termo) this.buscar(consulta, termo);

        // O que sobrou é filtro de um campo cada.
        const filtros = copiarCampos(restantes, [CAMPO_BUSCA]);

        // As outras tabelas que algum campo precisa.
        const campos = lerCampos(saida);
        this.juntar(consulta, Object.keys(filtros).concat(campos));

        // Cada filtro vira uma condição.
        for (const [nome, valor] of Object.entries(filtros)) {
            this.filtrar(consulta, this.campo(nome), valor, texto);
        }

        // Só vêm do banco os campos do DTO de saída.
        for (const nome of campos) {
            const coluna = this.conexao.raw(`${this.campo(nome)} AS "${nome}"`);
            consulta.select(coluna);
        }

        return consulta;
    }

    /** O mesmo termo em vários campos: basta um deles ter. */
    private buscar(consulta: Consulta, termo: string): void {
        // Só busca a entidade que diz em quais campos.
        const { busca, tabela } = this.entidade;
        if (!busca) throw new UnknownFieldException(tabela, CAMPO_BUSCA);

        // Uma condição e um valor para cada campo.
        const condicoes: string[] = [];
        const valores: string[] = [];
        for (const nome of busca) {
            condicoes.push(`${this.campo(nome)} ILIKE ?`);
            valores.push(`%${termo}%`);
        }

        // Basta um campo bater.
        consulta.whereRaw(`(${condicoes.join(" OR ")})`, valores);
    }

    /** Um filtro vazio, ou nenhum filtro, traria os dados de todo mundo. */
    private validarFiltros(filtros: Valores): void {
        const { tabela, principais } = this.entidade;

        // Filtro que veio sem valor é recusado.
        for (const [nome, valor] of Object.entries(filtros)) {
            if ((valor ?? null) === null) throw new EmptyFilterException(tabela, nome);
        }

        // Se a entidade declara filtros principais, um deles tem de vir.
        if (!principais) return;
        for (const nome of principais) {
            if (nome in filtros) return;
        }
        throw new MissingPrimaryFilterException(tabela);
    }

    /** Filtra ativos ou excluídos. Escrito por extenso, porque os índices do banco dependem deste texto. */
    private situar(consulta: Consulta, excluidos: boolean): Consulta {
        consulta.whereRaw(`${this.entidade.tabela}.is_deleted = ${excluidos}`);

        return consulta;
    }

    /** A condição de um filtro: lista é "um deles", texto pode ser um pedaço, o resto é igual. */
    private filtrar(consulta: Consulta, campo: string, valor: unknown, texto: ComparacaoEnum): void {
        // Código de tabela de tipo não conta como texto.
        const eTexto = typeof valor === "string" && !campo.startsWith(PREFIXO_TIPO);

        if (Array.isArray(valor)) consulta.whereRaw(`${campo} = ANY(?)`, [valor]);
        else if (eTexto && texto === ComparacaoEnum.CONTEM) consulta.whereRaw(`${campo} ILIKE ?`, [`%${valor}%`]);
        else consulta.whereRaw(`${campo} = ?`, [valor as Knex.Value]);
    }

    /** Junta cada tabela uma vez só, e só se algum campo precisar dela. */
    private juntar(consulta: Consulta, nomes: string[]): void {
        const { tabela } = this.entidade;

        // As tabelas de fora que os campos citam, sem repetir.
        const tabelas = new Set<string>();
        for (const nome of nomes) {
            const [origem] = this.campo(nome).split(".");
            if (origem !== tabela) tabelas.add(origem);
        }

        // A ligação é sempre pela coluna `<outra>_id`.
        for (const outra of tabelas) {
            consulta.joinRaw(`JOIN ${outra} ON ${outra}.id = ${tabela}.${outra}_id
                AND ${outra}.is_deleted = false`);
        }
    }

    /** A tela só ordena pelos campos que ela mostra. Fora disso, vale a ordem da entidade. */
    private ordenar(consulta: Consulta, dto: Controles, saida: Dto): void {
        // O campo pedido pela tela só vale se ela o mostra.
        const pedido = dto.ordenarPor;
        const mostrado = pedido !== undefined && lerCampos(saida).includes(pedido);
        const ordens = mostrado ? pedido : this.entidade.ordem;

        for (const ordem of ordens.split(", ")) {
            // A direção pedida pela tela vence a da entidade. Só entram no SQL os dois valores do enum.
            const [nome, sentido = DirecaoEnum.ASC] = ordem.split(" ");
            const descendo = (dto.direcao ?? (sentido as DirecaoEnum)) === DirecaoEnum.DESC;
            const aplicado = descendo ? DirecaoEnum.DESC : DirecaoEnum.ASC;

            consulta.orderByRaw(`${this.campo(nome)} ${aplicado}`);
        }
    }

    /** Uma página da consulta, com o total de registros e de páginas. */
    private async paginar(consulta: Consulta, dto: Controles): Promise<PaginatedResult<unknown>> {
        // Sem dizer, é a primeira página, com 20 linhas.
        const pagina = dto.pagina ?? 1;
        const itensPorPagina = dto.itensPorPagina ?? 20;

        // O total conta antes do corte.
        const totalItens = await this.totalizar(consulta);

        // Com `allRows`, não há corte: é uma página só.
        if (!dto.allRows) consulta.limit(itensPorPagina).offset((pagina - 1) * itensPorPagina);
        const paginaAtual = dto.allRows ? 1 : pagina;
        const totalPaginas = dto.allRows ? 1 : Math.ceil(totalItens / itensPorPagina);

        // A página.
        const itens = await consulta;
        const paginatedResult = new PaginatedResult({
            itens: itens,
            totalItens: totalItens,
            paginaAtual: paginaAtual,
            totalPaginas: totalPaginas,
        });

        return paginatedResult;
    }

    /** Conta com a mesma consulta da lista, para o total nunca discordar dela. */
    private async totalizar(consulta: Consulta): Promise<number> {
        // Uma cópia sem os campos e sem a ordem.
        const colunaTotal = {
            total: "*",
        };

        const contagem = consulta.clone().clearSelect().clearOrder().count(colunaTotal);

        // O banco devolve o número como texto.
        const [linha] = (await contagem) as { total: string }[];
        const total = Number(linha.total);

        return total;
    }

    /** Acha um registro só, pelos campos do `RecuperarDto`. Faltando algum, recusa. */
    private apontar(dto: object, excluidos: boolean): Consulta {
        // Entre os ativos ou entre os excluídos.
        const consulta = this.situar(this.tabela(), excluidos);

        // Todos os campos que apontam o registro.
        const quem = validarEstrutura(dto, this.entidade.entradas[OperacaoEnum.RECUPERAR][0]);
        for (const [nome, valor] of Object.entries(quem)) {
            this.filtrar(consulta, this.campo(nome), valor, ComparacaoEnum.IGUAL);
        }

        return consulta;
    }

    /** Só altera se ninguém tiver alterado depois da versão que a pessoa abriu. */
    private conferirVersao(consulta: Consulta, versao: string): void {
        consulta.whereRaw(`${this.entidade.tabela}.updated_date = ?::timestamptz`, [versao]);
    }

    /** Tira dos dados o que só aponta o registro. Sobra o que muda. */
    private separar(dados: Valores): Valores {
        // Os campos que apontam o registro não se alteram.
        const quem = lerCampos(this.entidade.entradas[OperacaoEnum.RECUPERAR][0]);
        const novos = copiarCampos(dados, quem);

        // Sem nada para mudar, não há o que gravar.
        if (Object.keys(novos).length === 0) throw new NothingToSaveException(this.entidade.tabela);

        return novos;
    }

    /** Troca cada campo pela coluna dele. O código de uma tabela de tipo vira o id. */
    private traduzir(dados: Valores): Valores {
        const colunas: Valores = {};

        for (const [nome, valor] of Object.entries(dados)) {
            const [tabela, coluna] = this.campo(nome).split(".");

            if (tabela === this.entidade.tabela) {
                // Campo da própria tabela. Objeto e lista são gravados como JSON.
                const json = valor?.constructor === Object || Array.isArray(valor);
                colunas[coluna.replace(LEITURA_COMO_TEXTO, "")] = json ? JSON.stringify(valor) : valor;
            } else if (tabela.startsWith(PREFIXO_TIPO)) {
                // Código de um tipo: grava o id que tem aquele código.
                colunas[`${tabela}_id`] = this.conexao(tabela)
                    .select("id")
                    .where(coluna, valor as string)
                    .whereRaw("is_deleted = false");
            } else {
                // Campo de outra tabela só se lê.
                throw new ReadOnlyFieldException(this.entidade.tabela, nome);
            }
        }

        return colunas;
    }

    /** Lê o que ficou gravado, no DTO de saída. */
    private async responder<TSaida>(
        operacao: keyof EntidadeSaidas,
        id: number,
        saida?: Dto<TSaida>,
    ): Promise<TSaida> {
        // O DTO dito na chamada, o da operação ou, na falta dos dois, o do recuperar.
        const { saidas } = this.entidade;
        const escolhida = (saida ?? saidas[operacao] ?? saidas[OperacaoEnum.RECUPERAR]) as Dto;

        // O registro, lido de volta.
        const quem = {
            id: id,
        };

        const [encontrado] = await this.consultar(quem, escolhida, ComparacaoEnum.IGUAL).limit(1);
        const gravado = encontrado as TSaida;

        return gravado;
    }

    /** O campo no SQL, sempre com a tabela dele: `usuario.login` ou `tipo_usuario.codigo`. */
    private campo(nome: string): string {
        // Só existe o que a entidade declara.
        const coluna = this.entidade.campos[nome];
        if (!coluna) throw new UnknownFieldException(this.entidade.tabela, nome);

        const campo = coluna.includes(".") ? coluna : `${this.entidade.tabela}.${coluna}`;

        return campo;
    }
}
