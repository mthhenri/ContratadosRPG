import type { Knex } from "knex";
import {
    ComparacaoEnum, DirecaoEnum, OperacaoEnum, SituacaoEnum,
} from "@contratados-rpg/shared/enums";
import { PaginatedResult } from "@contratados-rpg/shared/interfaces";
import { transactionContext, TransactionService } from "../../database/transaction.service";
import {
    EmptyFilterException, MissingPrimaryFilterException, NothingToSaveException,
    ReadOnlyFieldException, ResourceConflictException, ResourceNotFoundException,
    UnknownFieldException,
} from "../exceptions";
import type {
    Campos, Controles, Dto, Entidade, Filtros, Saida, SaidaPadrao,
} from "./entity";
import { lerCampos, validarEstrutura } from "./structure";

type Valores = Record<string, unknown>;
type Linha = Valores & { readonly id: number };
type Consulta = Knex.QueryBuilder<Linha, Linha[]>;
type Pagina = { readonly pagina: number };

/** As tabelas de tipo guardam um código, sempre comparado por inteiro. */
const PREFIXO_TIPO = "tipo_";
/** Na entidade, diz para ler a data como texto. Na gravação, sai. */
const LEITURA_COMO_TEXTO = "::text";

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

    constructor(protected readonly conexao: Knex, readonly entidade: TEntidade) {
        this.transactionService = new TransactionService(conexao);
    }

    /** Todos os registros que passam nos filtros. */
    async listar<
        TSaida extends Saida<TEntidade, TSaida> = SaidaPadrao<TEntidade, OperacaoEnum.LISTAR>,
    >(
        dto: Filtros<TEntidade> & Pagina, saida?: Dto<TSaida>,
    ): Promise<PaginatedResult<TSaida>>;
    async listar<
        TSaida extends Saida<TEntidade, TSaida> = SaidaPadrao<TEntidade, OperacaoEnum.LISTAR>,
    >(
        dto: Filtros<TEntidade>, saida?: Dto<TSaida>,
    ): Promise<TSaida[]>;
    async listar(
        dto: Valores & Controles,
        saida: Dto = this.entidade.saidas[OperacaoEnum.LISTAR],
    ): Promise<unknown> {
        const consulta = this.consultar(dto, saida, ComparacaoEnum.CONTEM);
        this.ordenar(consulta, dto, saida);
        const listados = await (dto.pagina ? this.paginar(consulta, dto) : consulta);
        return listados;
    }

    /** Um listar que só retorna um. Sem achar, devolve `null`. */
    async recuperar<TSaida extends Saida<TEntidade, TSaida> = SaidaPadrao<TEntidade, OperacaoEnum.RECUPERAR>>(
        dto: Filtros<TEntidade>, saida?: Dto<TSaida>,
    ): Promise<TSaida | null> {
        const padrao = this.entidade.saidas[OperacaoEnum.RECUPERAR];
        const [encontrado = null] = await this.consultar(dto, saida ?? padrao, ComparacaoEnum.IGUAL).limit(1);
        const recuperado = encontrado as TSaida | null;
        return recuperado;
    }

    /** Quantos registros o filtro acha. */
    async contar(dto: Filtros<TEntidade>): Promise<number> {
        const consulta = this.consultar(dto, this.entidade.saidas[OperacaoEnum.LISTAR], ComparacaoEnum.IGUAL);
        const total = await this.totalizar(consulta);
        return total;
    }

    /** Grava um registro novo. */
    async criar<TSaida extends Saida<TEntidade, TSaida> = SaidaPadrao<TEntidade, OperacaoEnum.CRIAR>>(
        dto: Campos<TEntidade>, saida?: Dto<TSaida>,
    ): Promise<TSaida> {
        const dados = this.criarCustom(dto);
        const colunas = this.traduzir(dados);

        const agora = this.conexao.fn.now();
        const [{ id }] = await this.tabela()
            .insert({ ...colunas, created_date: agora, updated_date: agora, is_deleted: false })
            .returning("id");
        const criado = await this.responder(OperacaoEnum.CRIAR, id, saida);
        return criado;
    }

    /** Grava só o que veio. Com `updatedDate`, recusa se alguém alterou antes. */
    async alterar<TSaida extends Saida<TEntidade, TSaida> = SaidaPadrao<TEntidade, OperacaoEnum.ALTERAR>>(
        dto: Campos<TEntidade> & { readonly updatedDate?: unknown }, saida?: Dto<TSaida>,
    ): Promise<TSaida> {
        const { updatedDate, ...dados } = this.alterarCustom(dto);
        const consulta = this.apontar(dto, false);
        if (updatedDate) this.conferirVersao(consulta, updatedDate as string);

        // A data da alteração quem muda é o gatilho da tabela.
        const colunas = this.traduzir(this.separar(dados));
        const [gravado] = await consulta.update(colunas).returning("id");
        if (!gravado && updatedDate) {
            throw new ResourceConflictException("Alguém alterou isto antes de você. Recarregue a tela.");
        }
        if (!gravado) throw new ResourceNotFoundException(this.entidade.nome);
        const alterado = await this.responder(OperacaoEnum.ALTERAR, gravado.id, saida);
        return alterado;
    }

    /** Marca como excluído. Nada é apagado do banco. */
    async excluir(dto: Campos<TEntidade>): Promise<void> {
        await this.apontar(dto, false)
            .update({ is_deleted: true, deleted_date: this.conexao.fn.now() });
    }

    /** Desfaz o excluir. */
    async reativar<TSaida extends Saida<TEntidade, TSaida> = SaidaPadrao<TEntidade, OperacaoEnum.REATIVAR>>(
        dto: Campos<TEntidade>, saida?: Dto<TSaida>,
    ): Promise<TSaida> {
        const [gravado] = await this.apontar(dto, true)
            .update({ is_deleted: false, deleted_date: null })
            .returning("id");
        if (!gravado) throw new ResourceNotFoundException(this.entidade.nome);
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
        // O que controla a consulta não é filtro.
        const {
            situacao = SituacaoEnum.ATIVOS, ordenarPor, direcao, pagina, itensPorPagina, allRows,
            ...enviados
        } = dto;
        this.validarFiltros(enviados);

        const consulta = this.tabela();
        if (situacao !== SituacaoEnum.TODOS) {
            this.situar(consulta, situacao === SituacaoEnum.EXCLUIDOS);
        }

        // Os filtros próprios do repositório saem daqui, e sobram os campos.
        const { busca, ...filtros } = this.listarCustom(consulta, enviados);
        if (busca) this.buscar(consulta, busca as string);

        // As outras tabelas que algum campo precisa.
        const campos = lerCampos(saida);
        this.juntar(consulta, [...Object.keys(filtros), ...campos]);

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
        const { busca, tabela } = this.entidade;
        if (!busca) throw new UnknownFieldException(tabela, "busca");

        const condicoes: string[] = [];
        const valores: string[] = [];
        for (const nome of busca) {
            condicoes.push(`${this.campo(nome)} ILIKE ?`);
            valores.push(`%${termo}%`);
        }

        consulta.whereRaw(`(${condicoes.join(" OR ")})`, valores);
    }

    /** Um filtro vazio, ou nenhum filtro, traria os dados de todo mundo. */
    private validarFiltros(filtros: Valores): void {
        const { tabela, principais } = this.entidade;

        for (const [nome, valor] of Object.entries(filtros)) {
            if ((valor ?? null) === null) throw new EmptyFilterException(tabela, nome);
        }

        if (!principais) return;
        for (const nome of principais) {
            if (nome in filtros) return;
        }
        throw new MissingPrimaryFilterException(tabela);
    }

    /** Escrito por extenso, porque os índices do banco dependem deste texto. */
    private situar(consulta: Consulta, excluidos: boolean): Consulta {
        consulta.whereRaw(`${this.entidade.tabela}.is_deleted = ${excluidos}`);
        return consulta;
    }

    private filtrar(
        consulta: Consulta,
        campo: string,
        valor: unknown,
        texto: ComparacaoEnum,
    ): void {
        const eTexto = typeof valor === "string" && !campo.startsWith(PREFIXO_TIPO);

        if (Array.isArray(valor)) consulta.whereRaw(`${campo} = ANY(?)`, [valor]);
        else if (eTexto && texto === ComparacaoEnum.CONTEM) consulta.whereRaw(`${campo} ILIKE ?`, [`%${valor}%`]);
        else consulta.whereRaw(`${campo} = ?`, [valor as Knex.Value]);
    }

    /** Junta cada tabela uma vez só, e só se algum campo precisar dela. */
    private juntar(consulta: Consulta, nomes: string[]): void {
        const { tabela } = this.entidade;

        const tabelas = new Set<string>();
        for (const nome of nomes) {
            const [origem] = this.campo(nome).split(".");
            if (origem !== tabela) tabelas.add(origem);
        }

        for (const outra of tabelas) {
            consulta.joinRaw(`JOIN ${outra} ON ${outra}.id = ${tabela}.${outra}_id
                AND ${outra}.is_deleted = false`);
        }
    }

    /** A tela só ordena pelos campos que ela mostra. Fora disso, vale a ordem da entidade. */
    private ordenar(consulta: Consulta, dto: Controles, saida: Dto): void {
        const { ordenarPor, direcao } = dto;
        const mostrado = ordenarPor !== undefined && lerCampos(saida).includes(ordenarPor);
        const ordens = mostrado ? ordenarPor : this.entidade.ordem;

        for (const ordem of ordens.split(", ")) {
            const [nome, sentido = DirecaoEnum.ASC] = ordem.split(" ");
            const descendo = (direcao ?? sentido as DirecaoEnum) === DirecaoEnum.DESC;
            const aplicado = descendo ? DirecaoEnum.DESC : DirecaoEnum.ASC;

            consulta.orderByRaw(`${this.campo(nome)} ${aplicado}`);
        }
    }

    private async paginar(
        consulta: Consulta, { pagina = 1, itensPorPagina = 20, allRows }: Controles,
    ): Promise<PaginatedResult<unknown>> {
        const totalItens = await this.totalizar(consulta);
        if (!allRows) consulta.limit(itensPorPagina).offset((pagina - 1) * itensPorPagina);

        const paginados = new PaginatedResult({
            itens: await consulta,
            totalItens,
            paginaAtual: allRows ? 1 : pagina,
            totalPaginas: allRows ? 1 : Math.ceil(totalItens / itensPorPagina),
        });
        return paginados;
    }

    /** Conta com a mesma consulta da lista, para o total nunca discordar dela. */
    private async totalizar(consulta: Consulta): Promise<number> {
        const contagem = consulta.clone().clearSelect().clearOrder().count({ total: "*" });
        const [{ total: contado }] = await contagem as { total: string }[];
        const total = Number(contado);
        return total;
    }

    /** Acha um registro só, pelos campos do `RecuperarDto`. Faltando algum, recusa. */
    private apontar(dto: object, excluidos: boolean): Consulta {
        const consulta = this.situar(this.tabela(), excluidos);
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
        const quem = lerCampos(this.entidade.entradas[OperacaoEnum.RECUPERAR][0]);

        const novos: Valores = {};
        for (const [nome, valor] of Object.entries(dados)) {
            if (!quem.includes(nome)) novos[nome] = valor;
        }

        if (Object.keys(novos).length === 0) throw new NothingToSaveException(this.entidade.tabela);

        return novos;
    }

    /** Troca cada campo pela coluna dele. O código de uma tabela de tipo vira o id. */
    private traduzir(dados: Valores): Valores {
        const colunas: Valores = {};
        for (const [nome, valor] of Object.entries(dados)) {
            const [tabela, coluna] = this.campo(nome).split(".");

            if (tabela === this.entidade.tabela) {
                const json = valor?.constructor === Object || Array.isArray(valor);
                colunas[coluna.replace(LEITURA_COMO_TEXTO, "")] = json ? JSON.stringify(valor) : valor;
            } else if (tabela.startsWith(PREFIXO_TIPO)) {
                colunas[`${tabela}_id`] = this.conexao(tabela).select("id")
                    .where(coluna, valor as string).whereRaw("is_deleted = false");
            } else {
                throw new ReadOnlyFieldException(this.entidade.tabela, nome);
            }
        }
        return colunas;
    }

    /** Lê o que ficou gravado, no DTO de saída. */
    private async responder<TSaida>(
        operacao: keyof Entidade["saidas"], id: number, saida?: Dto<TSaida>,
    ): Promise<TSaida> {
        const { saidas } = this.entidade;
        const escolhida = (saida ?? saidas[operacao] ?? saidas[OperacaoEnum.RECUPERAR]) as Dto;
        const [encontrado] = await this.consultar({ id }, escolhida, ComparacaoEnum.IGUAL).limit(1);
        const gravado = encontrado as TSaida;
        return gravado;
    }

    /** O campo no SQL, sempre com a tabela dele: `usuario.login` ou `tipo_usuario.codigo`. */
    private campo(nome: string): string {
        const coluna = this.entidade.campos[nome];
        if (!coluna) throw new UnknownFieldException(this.entidade.tabela, nome);
        const campo = coluna.includes(".") ? coluna : `${this.entidade.tabela}.${coluna}`;
        return campo;
    }
}
