/* eslint-disable @typescript-eslint/unbound-method -- o `avisar` recebe o método e faz o bind. */
import { OperacaoEnum, SituacaoEnum } from "@contratados-rpg/shared/enums";
import { Transactional } from "../../database/transactional.decorator";
import type { TransactionService } from "../../database/transaction.service";
import { DtoNotAcceptedException, ResourceNotFoundException } from "../exceptions";
import type { JwtPayload } from "../session/jwt-payload.interface";
import type {
    Campos,
    Dto,
    Entidade,
    Entrada,
    EntradaPadrao,
    Filtros,
    Listagem,
    Operacao,
    EntidadeSaidas,
    Registro,
    Saida,
    SaidaPadrao,
} from "./entity";
import { separarCampos, validarEstrutura } from "./structure";
import type { GenericRepository } from "./generic.repository";
import { juntarCampos } from "./values";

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
 * Os dois últimos parâmetros de cada método ninguém escreve: o `tools/dto-type.js` preenche.
 *
 * A REGRA ESTÁ ESCRITA EM `generics.md`, passo a passo. Para mudar um comportamento, mude o texto.
 */
export abstract class GenericService<TEntidade extends Entidade> {
    constructor(private readonly repository: GenericRepository<TEntidade>) {}

    /** A transação do repositório. É o que o `@Transactional()` usa. */
    get transactionService(): TransactionService {
        const { transactionService } = this.repository;

        return transactionService;
    }

    /** Entra o `ListarDto`, sai uma lista ou uma página do `ResumoDto`. */
    async listar<
        TEntrada extends Entrada<TEntidade, OperacaoEnum.LISTAR> = EntradaPadrao<TEntidade, OperacaoEnum.LISTAR>,
        TSaida extends Saida<TEntidade, TSaida> = SaidaPadrao<TEntidade, OperacaoEnum.LISTAR>,
    >(
        dto: NoInfer<TEntrada>,
        usuarioAtivo: UsuarioAtivo,
        entrada?: Dto<TEntrada>,
        saida?: Dto<TSaida>,
    ): Promise<Listagem<TEntrada, TSaida>> {
        // O DTO veio completo e no formato certo.
        const valido = this.validar(OperacaoEnum.LISTAR, dto, entrada);

        // A regra de negócio do módulo.
        const filtros = await this.listarCustom(valido, usuarioAtivo);

        // A leitura.
        const listados = (await this.repository.listar(filtros, saida)) as Listagem<TEntrada, TSaida>;

        return listados;
    }

    /** Entra o `RecuperarDto`, sai o `RecuperadoDto`. Não achou, responde 404. */
    async recuperar<
        TEntrada extends Entrada<TEntidade, OperacaoEnum.RECUPERAR> = EntradaPadrao<TEntidade, OperacaoEnum.RECUPERAR>,
        TSaida extends Saida<TEntidade, TSaida> = SaidaPadrao<TEntidade, OperacaoEnum.RECUPERAR>,
    >(
        dto: NoInfer<TEntrada>,
        usuarioAtivo: UsuarioAtivo,
        entrada?: Dto<TEntrada>,
        saida?: Dto<TSaida>,
    ): Promise<TSaida> {
        // O DTO veio completo e no formato certo.
        const valido = this.validar(OperacaoEnum.RECUPERAR, dto, entrada);

        // O registro, se a pessoa puder vê-lo.
        const registro = await this.localizar(valido, usuarioAtivo);

        // A resposta.
        const apresentado = await this.apresentar(OperacaoEnum.RECUPERAR, registro, saida);

        return apresentado;
    }

    /** Entra o `CriarDto`, sai o `CriadoDto`. */
    @Transactional()
    async criar<
        TEntrada extends Entrada<TEntidade, OperacaoEnum.CRIAR> = EntradaPadrao<TEntidade, OperacaoEnum.CRIAR>,
        TSaida extends Saida<TEntidade, TSaida> = SaidaPadrao<TEntidade, OperacaoEnum.CRIAR>,
    >(
        dto: NoInfer<TEntrada>,
        usuarioAtivo: UsuarioAtivo,
        entrada?: Dto<TEntrada>,
        saida?: Dto<TSaida>,
    ): Promise<TSaida> {
        // O DTO veio completo e no formato certo.
        const valido = this.validar(OperacaoEnum.CRIAR, dto, entrada);

        // A regra de negócio do módulo.
        const dados = await this.criarCustom(valido, usuarioAtivo);

        // A gravação.
        const registro = await this.repository.criar(dados, this.registro);

        // A mesa só é avisada depois de tudo gravado.
        this.avisar(this.criarConcluido, registro, usuarioAtivo);

        // A resposta.
        const apresentado = await this.apresentar(OperacaoEnum.CRIAR, registro, saida);

        return apresentado;
    }

    /** Entra o `AlterarDto`, sai o `AlteradoDto`. Grava só o que veio. */
    @Transactional()
    async alterar<
        TEntrada extends Entrada<TEntidade, OperacaoEnum.ALTERAR> = EntradaPadrao<TEntidade, OperacaoEnum.ALTERAR>,
        TSaida extends Saida<TEntidade, TSaida> = SaidaPadrao<TEntidade, OperacaoEnum.ALTERAR>,
    >(
        dto: NoInfer<TEntrada>,
        usuarioAtivo: UsuarioAtivo,
        entrada?: Dto<TEntrada>,
        saida?: Dto<TSaida>,
    ): Promise<TSaida> {
        // O DTO veio completo e no formato certo.
        const valido = this.validar(OperacaoEnum.ALTERAR, dto, entrada);

        // O que diz qual é o registro.
        const quem = this.apontar(valido);

        // O registro como está hoje, se a pessoa puder vê-lo.
        const antes = await this.localizar(quem, usuarioAtivo);

        // A regra de negócio do módulo.
        const dados = await this.alterarCustom(valido, antes, usuarioAtivo);

        // O que muda, junto com o que diz qual é o registro.
        const alteracao = juntarCampos(dados, quem);

        // A gravação.
        const registro = await this.repository.alterar(alteracao, this.registro);

        // A mesa só é avisada depois de tudo gravado.
        this.avisar(this.alterarConcluido, registro, antes, usuarioAtivo);

        // A resposta.
        const apresentado = await this.apresentar(OperacaoEnum.ALTERAR, registro, saida);

        return apresentado;
    }

    /** Entra o `ExcluirDto`. Nada é apagado do banco, só marcado como excluído. */
    @Transactional()
    async excluir<
        TEntrada extends Entrada<TEntidade, OperacaoEnum.EXCLUIR> = EntradaPadrao<TEntidade, OperacaoEnum.EXCLUIR>,
    >(dto: NoInfer<TEntrada>, usuarioAtivo: UsuarioAtivo, entrada?: Dto<TEntrada>): Promise<void> {
        // O DTO veio completo e no formato certo.
        const valido = this.validar(OperacaoEnum.EXCLUIR, dto, entrada);

        // O que diz qual é o registro.
        const quem = this.apontar(valido);

        // O registro, se a pessoa puder vê-lo.
        const registro = await this.localizar(quem, usuarioAtivo);

        // A regra de negócio do módulo.
        await this.excluirCustom(valido, registro, usuarioAtivo);

        // A gravação.
        await this.repository.excluir(quem);

        // A mesa só é avisada depois de tudo gravado.
        this.avisar(this.excluirConcluido, registro, usuarioAtivo);
    }

    /** Entra o `ReativarDto`, sai o `ReativadoDto`. Desfaz o excluir. */
    @Transactional()
    async reativar<
        TEntrada extends Entrada<TEntidade, OperacaoEnum.REATIVAR> = EntradaPadrao<TEntidade, OperacaoEnum.REATIVAR>,
        TSaida extends Saida<TEntidade, TSaida> = SaidaPadrao<TEntidade, OperacaoEnum.REATIVAR>,
    >(
        dto: NoInfer<TEntrada>,
        usuarioAtivo: UsuarioAtivo,
        entrada?: Dto<TEntrada>,
        saida?: Dto<TSaida>,
    ): Promise<TSaida> {
        // O DTO veio completo e no formato certo.
        const valido = this.validar(OperacaoEnum.REATIVAR, dto, entrada);

        // O que diz qual é o registro.
        const quem = this.apontar(valido);

        // O registro, procurado entre os excluídos.
        const excluido = await this.localizar(quem, usuarioAtivo, SituacaoEnum.EXCLUIDOS);

        // A regra de negócio do módulo.
        await this.reativarCustom(valido, excluido, usuarioAtivo);

        // A gravação.
        const registro = await this.repository.reativar(quem, this.registro);

        // A mesa só é avisada depois de tudo gravado.
        this.avisar(this.reativarConcluido, registro, usuarioAtivo);

        // A resposta.
        const apresentado = await this.apresentar(OperacaoEnum.REATIVAR, registro, saida);

        return apresentado;
    }

    // ── O espaço de negócio ─────────────────────────────────────────────
    // Recebe o DTO já conferido, qualquer um dos que a operação aceita. Para recusar, lança o erro.

    /** Quem pode listar, e o que muda nos filtros. */
    protected listarCustom(
        dto: Entrada<TEntidade, OperacaoEnum.LISTAR>,
        _usuarioAtivo: UsuarioAtivo,
    ): Talvez<Filtros<TEntidade>> {
        return dto;
    }

    /** Quem pode ver o registro. Vale também para alterar, excluir e reativar. */
    protected recuperarCustom(_registro: Registro<TEntidade>, _usuarioAtivo: UsuarioAtivo): Talvez<void> {}

    /** Quem pode criar, e o que vai ser gravado. */
    protected criarCustom(
        dto: Entrada<TEntidade, OperacaoEnum.CRIAR>,
        _usuarioAtivo: UsuarioAtivo,
    ): Talvez<Campos<TEntidade>> {
        return dto;
    }

    /** Quem pode alterar, e o que vai ser gravado. Recebe o registro como ele está hoje. */
    protected alterarCustom(
        dto: Entrada<TEntidade, OperacaoEnum.ALTERAR>,
        _registro: Registro<TEntidade>,
        _usuarioAtivo: UsuarioAtivo,
    ): Talvez<Campos<TEntidade>> {
        return dto;
    }

    /** Quem pode excluir, e o que sai junto com o registro. */
    protected excluirCustom(
        _dto: Entrada<TEntidade, OperacaoEnum.EXCLUIR>,
        _registro: Registro<TEntidade>,
        _usuarioAtivo: UsuarioAtivo,
    ): Talvez<void> {}

    /** Quem pode trazer de volta um registro excluído. */
    protected reativarCustom(
        _dto: Entrada<TEntidade, OperacaoEnum.REATIVAR>,
        _registro: Registro<TEntidade>,
        _usuarioAtivo: UsuarioAtivo,
    ): Talvez<void> {}

    // ── O espaço do aviso ───────────────────────────────────────────────
    // Roda depois que tudo ficou gravado. É o lugar de avisar a mesa em tempo real.

    protected criarConcluido(_registro: Registro<TEntidade>, _usuarioAtivo: UsuarioAtivo): void {}

    protected alterarConcluido(
        _registro: Registro<TEntidade>,
        _antes: Registro<TEntidade>,
        _usuarioAtivo: UsuarioAtivo,
    ): void {}

    protected excluirConcluido(_registro: Registro<TEntidade>, _usuarioAtivo: UsuarioAtivo): void {}

    protected reativarConcluido(_registro: Registro<TEntidade>, _usuarioAtivo: UsuarioAtivo): void {}

    // ── Os passos ───────────────────────────────────────────────────────

    /** Confere o DTO e descarta o que veio a mais. Com mais de um aceito, precisa dizer qual é. */
    private validar<TOperacao extends Operacao>(
        operacao: TOperacao,
        dto: object,
        entrada?: Dto,
    ): Entrada<TEntidade, TOperacao> {
        // Os DTOs que a entidade aceita nesta operação.
        const aceitas: readonly Dto[] = this.entidade.entradas[operacao] ?? [];

        // O que a chamada disse ou, se só há um, ele.
        const escolhida = entrada ?? (aceitas.length === 1 ? aceitas[0] : undefined);

        if (!escolhida || !aceitas.includes(escolhida)) {
            const recusada = escolhida ?? "chamada sem DTO";
            throw new DtoNotAcceptedException(this.entidade.nome, operacao, recusada);
        }

        const valido = validarEstrutura(dto, escolhida) as Entrada<TEntidade, TOperacao>;

        return valido;
    }

    /** Separa o que aponta o registro, pelo `RecuperarDto`. */
    private apontar(dto: object): object {
        const tipo = this.entidade.entradas[OperacaoEnum.RECUPERAR][0];

        const quem = this.validar(OperacaoEnum.RECUPERAR, dto, tipo);

        return quem;
    }

    /** Acha o registro e confere se a pessoa pode ver. Não achou, responde 404. */
    private async localizar(
        quem: object,
        usuarioAtivo: UsuarioAtivo,
        situacao: SituacaoEnum = SituacaoEnum.ATIVOS,
    ): Promise<Registro<TEntidade>> {
        // Procura entre os ativos ou entre os excluídos.
        const controles = {
            situacao: situacao,
        };

        const filtros = juntarCampos(quem, controles);
        const registro = await this.repository.recuperar(filtros, this.registro);
        if (!registro) throw new ResourceNotFoundException(this.entidade.nome);

        // A regra de quem pode ver.
        await this.recuperarCustom(registro, usuarioAtivo);

        return registro;
    }

    /** Põe o registro no DTO de saída. Só volta ao banco se ele pedir um campo que não veio. */
    private async apresentar<TSaida>(
        operacao: keyof EntidadeSaidas,
        registro: Registro<TEntidade>,
        saida?: Dto<TSaida>,
    ): Promise<TSaida> {
        const { id } = registro as { id: number };
        const escolhida = (saida ?? this.entidade.saidas[operacao] ?? this.registro) as Dto;

        // O registro que já está na mão, se ele tiver todos os campos.
        const separado = separarCampos(escolhida, registro);

        const apontado = {
            id: id,
        };

        const lido = separado ?? (await this.repository.recuperar(apontado, escolhida));
        const apresentado = lido as TSaida;

        return apresentado;
    }

    /** Roda o aviso depois que a transação for confirmada. Se ela for desfeita, ninguém sabe. */
    private avisar<TArgumentos extends unknown[]>(
        aviso: (...argumentos: TArgumentos) => void,
        ...argumentos: TArgumentos
    ): void {
        const avisoPronto = aviso.bind(this, ...argumentos) as () => void;

        this.repository.transactionService.afterCommit(avisoPronto);
    }

    private get entidade(): TEntidade {
        const { entidade } = this.repository;

        return entidade;
    }

    /** O DTO com tudo o que as regras precisam ver do registro. */
    private get registro(): Dto<Registro<TEntidade>> {
        const registro = this.entidade.saidas[OperacaoEnum.RECUPERAR] as Dto<Registro<TEntidade>>;

        return registro;
    }
}
