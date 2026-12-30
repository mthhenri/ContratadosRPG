import { ResourceNotFoundException } from "../exceptions";
import type { JwtPayload } from "../sessao/jwt-payload.interface";
import type {
    Campos, Dto, Entidade, Entrada, EntradaPadrao, Filtros, Listagem, Operacao, Registro, Saida,
    SaidaPadrao,
} from "./entidade";
import { separarCampos, validarEstrutura } from "./estrutura";
import type { RepositoryGenerico } from "./repository-generico";

/** Quem está logado. Só é `null` numa rota pública, como a do registro. */
export type UsuarioAtivo = JwtPayload | null;

/** O espaço custom pode consultar alguma coisa antes ou responder na hora. */
type Talvez<T> = T | Promise<T>;

/**
 * O que toda service ganha pronto. Todo método segue a mesma ordem:
 *
 *   1. segurança: a rota já conferiu quem está logado, e a service recebe quem é;
 *   2. estrutura: o DTO veio completo e no formato certo;
 *   3. negócio: o espaço `Custom` da operação;
 *   4. operação: o repositório lê ou grava;
 *   5. aviso: o espaço `Concluido`, depois que tudo ficou gravado.
 *
 * O DTO que entra e o que sai se dizem pelo tipo:
 *
 *   criar<UsuarioCriarDto>(dto, usuarioAtivo)
 *   criar<UsuarioCriarDto, UsuarioResumoDto>(dto, usuarioAtivo)
 *
 * Os dois últimos parâmetros de cada método ninguém escreve: o `tools/dto-tipo.js` preenche.
 *
 * A REGRA ESTÁ ESCRITA EM `generico.md`, passo a passo. Para mudar um comportamento, mude o texto.
 */
export abstract class ServiceGenerica<TEntidade extends Entidade> {
    constructor(private readonly repository: RepositoryGenerico<TEntidade>) {}

    /** Entra o `ListarDto`, sai uma lista ou uma página do `ResumoDto`. */
    async listar<
        TEntrada extends Entrada<TEntidade, "listar"> = EntradaPadrao<TEntidade, "listar">,
        TSaida extends Saida<TEntidade, TSaida> = SaidaPadrao<TEntidade, "listar">,
    >(
        dto: NoInfer<TEntrada>, usuarioAtivo: UsuarioAtivo,
        entrada?: Dto<TEntrada>, saida?: Dto<TSaida>,
    ): Promise<Listagem<TEntrada, TSaida>> {
        const valido = this.validar("listar", dto, entrada);
        const filtros = await this.listarCustom(valido, usuarioAtivo);
        const listados = await this.repository.listar(filtros, saida) as Listagem<TEntrada, TSaida>;
        return listados;
    }

    /** Entra o `RecuperarDto`, sai o `RecuperadoDto`. Não achou, responde 404. */
    async recuperar<
        TEntrada extends Entrada<TEntidade, "recuperar"> = EntradaPadrao<TEntidade, "recuperar">,
        TSaida extends Saida<TEntidade, TSaida> = SaidaPadrao<TEntidade, "recuperar">,
    >(
        dto: NoInfer<TEntrada>, usuarioAtivo: UsuarioAtivo,
        entrada?: Dto<TEntrada>, saida?: Dto<TSaida>,
    ): Promise<TSaida> {
        const valido = this.validar("recuperar", dto, entrada);
        const registro = await this.localizar(valido, usuarioAtivo);
        const apresentado = await this.apresentar("recuperar", registro, saida);
        return apresentado;
    }

    /** Entra o `CriarDto`, sai o `CriadoDto`. */
    async criar<
        TEntrada extends Entrada<TEntidade, "criar"> = EntradaPadrao<TEntidade, "criar">,
        TSaida extends Saida<TEntidade, TSaida> = SaidaPadrao<TEntidade, "criar">,
    >(
        dto: NoInfer<TEntrada>, usuarioAtivo: UsuarioAtivo,
        entrada?: Dto<TEntrada>, saida?: Dto<TSaida>,
    ): Promise<TSaida> {
        const valido = this.validar("criar", dto, entrada);

        const criado = await this.repository.transacaoService.executar(async () => {
            const dados = await this.criarCustom(valido, usuarioAtivo);
            const registro = await this.repository.criar(dados, this.registro);
            this.avisar(() => this.criarConcluido(registro, usuarioAtivo));
            const apresentado = await this.apresentar("criar", registro, saida);
            return apresentado;
        });
        return criado;
    }

    /** Entra o `AlterarDto`, sai o `AlteradoDto`. Grava só o que veio. */
    async alterar<
        TEntrada extends Entrada<TEntidade, "alterar"> = EntradaPadrao<TEntidade, "alterar">,
        TSaida extends Saida<TEntidade, TSaida> = SaidaPadrao<TEntidade, "alterar">,
    >(
        dto: NoInfer<TEntrada>, usuarioAtivo: UsuarioAtivo,
        entrada?: Dto<TEntrada>, saida?: Dto<TSaida>,
    ): Promise<TSaida> {
        const valido = this.validar("alterar", dto, entrada);
        const quem = this.apontar(valido);

        const alterado = await this.repository.transacaoService.executar(async () => {
            const antes = await this.localizar(quem, usuarioAtivo);
            const dados = await this.alterarCustom(valido, antes, usuarioAtivo);
            const registro = await this.repository.alterar({ ...dados, ...quem }, this.registro);
            this.avisar(() => this.alterarConcluido(registro, antes, usuarioAtivo));
            const apresentado = await this.apresentar("alterar", registro, saida);
            return apresentado;
        });
        return alterado;
    }

    /** Entra o `ExcluirDto`. Nada é apagado do banco, só marcado como excluído. */
    async excluir<
        TEntrada extends Entrada<TEntidade, "excluir"> = EntradaPadrao<TEntidade, "excluir">,
    >(
        dto: NoInfer<TEntrada>, usuarioAtivo: UsuarioAtivo, entrada?: Dto<TEntrada>,
    ): Promise<void> {
        const valido = this.validar("excluir", dto, entrada);
        const quem = this.apontar(valido);

        await this.repository.transacaoService.executar(async () => {
            const registro = await this.localizar(quem, usuarioAtivo);
            await this.excluirCustom(valido, registro, usuarioAtivo);
            await this.repository.excluir(quem);
            this.avisar(() => this.excluirConcluido(registro, usuarioAtivo));
        });
    }

    /** Entra o `ReativarDto`, sai o `ReativadoDto`. Desfaz o excluir. */
    async reativar<
        TEntrada extends Entrada<TEntidade, "reativar"> = EntradaPadrao<TEntidade, "reativar">,
        TSaida extends Saida<TEntidade, TSaida> = SaidaPadrao<TEntidade, "reativar">,
    >(
        dto: NoInfer<TEntrada>, usuarioAtivo: UsuarioAtivo,
        entrada?: Dto<TEntrada>, saida?: Dto<TSaida>,
    ): Promise<TSaida> {
        const valido = this.validar("reativar", dto, entrada);
        const quem = this.apontar(valido);

        const reativado = await this.repository.transacaoService.executar(async () => {
            const excluido = await this.localizar(quem, usuarioAtivo, "EXCLUIDOS");
            await this.reativarCustom(valido, excluido, usuarioAtivo);
            const registro = await this.repository.reativar(quem, this.registro);
            this.avisar(() => this.reativarConcluido(registro, usuarioAtivo));
            const apresentado = await this.apresentar("reativar", registro, saida);
            return apresentado;
        });
        return reativado;
    }

    // ── O espaço de negócio ─────────────────────────────────────────────
    // Recebe o DTO já conferido, qualquer um dos que a operação aceita. Para recusar, lança o erro.

    /** Quem pode listar, e o que muda nos filtros. */
    protected listarCustom(
        dto: Entrada<TEntidade, "listar">, _usuarioAtivo: UsuarioAtivo,
    ): Talvez<Filtros<TEntidade>> {
        return dto;
    }

    /** Quem pode ver o registro. Vale também para alterar, excluir e reativar. */
    protected recuperarCustom(
        _registro: Registro<TEntidade>, _usuarioAtivo: UsuarioAtivo,
    ): Talvez<void> {}

    /** Quem pode criar, e o que vai ser gravado. */
    protected criarCustom(
        dto: Entrada<TEntidade, "criar">, _usuarioAtivo: UsuarioAtivo,
    ): Talvez<Campos<TEntidade>> {
        return dto;
    }

    /** Quem pode alterar, e o que vai ser gravado. Recebe o registro como ele está hoje. */
    protected alterarCustom(
        dto: Entrada<TEntidade, "alterar">,
        _registro: Registro<TEntidade>,
        _usuarioAtivo: UsuarioAtivo,
    ): Talvez<Campos<TEntidade>> {
        return dto;
    }

    /** Quem pode excluir, e o que sai junto com o registro. */
    protected excluirCustom(
        _dto: Entrada<TEntidade, "excluir">,
        _registro: Registro<TEntidade>,
        _usuarioAtivo: UsuarioAtivo,
    ): Talvez<void> {}

    /** Quem pode trazer de volta um registro excluído. */
    protected reativarCustom(
        _dto: Entrada<TEntidade, "reativar">,
        _registro: Registro<TEntidade>,
        _usuarioAtivo: UsuarioAtivo,
    ): Talvez<void> {}

    // ── O espaço do aviso ───────────────────────────────────────────────
    // Roda depois que tudo ficou gravado. É o lugar de avisar a mesa em tempo real.

    protected criarConcluido(_registro: Registro<TEntidade>, _usuarioAtivo: UsuarioAtivo): void {}

    protected alterarConcluido(
        _registro: Registro<TEntidade>, _antes: Registro<TEntidade>, _usuarioAtivo: UsuarioAtivo,
    ): void {}

    protected excluirConcluido(_registro: Registro<TEntidade>, _usuarioAtivo: UsuarioAtivo): void {}

    protected reativarConcluido(
        _registro: Registro<TEntidade>, _usuarioAtivo: UsuarioAtivo,
    ): void {}

    // ── Os passos ───────────────────────────────────────────────────────

    /** Confere o DTO e descarta o que veio a mais. Com mais de um aceito, precisa dizer qual é. */
    private validar<TOperacao extends Operacao>(
        operacao: TOperacao, dto: object, entrada?: Dto,
    ): Entrada<TEntidade, TOperacao> {
        const aceitas: readonly Dto[] = this.entidade.entradas[operacao] ?? [];
        const escolhida = entrada ?? (aceitas.length === 1 ? aceitas[0] : undefined);

        if (!escolhida || !aceitas.includes(escolhida)) {
            const recusada = escolhida ?? "chamada sem DTO";
            throw new Error(`${this.entidade.nome}: ${operacao} não aceita ${recusada}`);
        }
        const valido = validarEstrutura(dto, escolhida) as Entrada<TEntidade, TOperacao>;
        return valido;
    }

    /** Separa o que aponta o registro, pelo `RecuperarDto`. */
    private apontar(dto: object): object {
        const quem = this.validar("recuperar", dto, this.entidade.entradas.recuperar[0]);
        return quem;
    }

    /** Acha o registro e confere se a pessoa pode ver. Não achou, responde 404. */
    private async localizar(
        quem: object, usuarioAtivo: UsuarioAtivo, situacao: "ATIVOS" | "EXCLUIDOS" = "ATIVOS",
    ): Promise<Registro<TEntidade>> {
        const registro = await this.repository.recuperar({ ...quem, situacao }, this.registro);
        if (!registro) throw new ResourceNotFoundException(this.entidade.nome);

        await this.recuperarCustom(registro, usuarioAtivo);
        return registro;
    }

    /** Põe o registro no DTO de saída. Só volta ao banco se ele pedir um campo que não veio. */
    private async apresentar<TSaida>(
        operacao: keyof Entidade["saidas"], registro: Registro<TEntidade>, saida?: Dto<TSaida>,
    ): Promise<TSaida> {
        const { id } = registro as { id: number };
        const escolhida = (saida ?? this.entidade.saidas[operacao] ?? this.registro) as Dto;

        const separado = separarCampos(escolhida, registro);
        const lido = separado ?? await this.repository.recuperar({ id }, escolhida);
        const apresentado = lido as TSaida;
        return apresentado;
    }

    /** Espera a transação terminar. Se ela for desfeita, ninguém é avisado. */
    private avisar(concluido: () => void): void {
        this.repository.transacaoService.aposConfirmar(concluido);
    }

    private get entidade(): TEntidade {
        const { entidade } = this.repository;
        return entidade;
    }

    /** O DTO com tudo o que as regras precisam ver do registro. */
    private get registro(): Dto<Registro<TEntidade>> {
        const registro = this.entidade.saidas.recuperar as Dto<Registro<TEntidade>>;
        return registro;
    }
}
