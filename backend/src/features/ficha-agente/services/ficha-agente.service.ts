import { randomUUID } from "node:crypto";
import { Injectable } from "@nestjs/common";
import type { FichaRecuperarDto, FichaRecuperadaDto } from "@contratados-rpg/shared/dtos/ficha";
import { TipoFichaEnum, TipoMotorEnum } from "@contratados-rpg/shared/enums";
import { obterMotor } from "@contratados-rpg/shared/motores/motor";
import { resumirAgente } from "@contratados-rpg/shared/motores/v5/ficha";
import {
    aplicarMudancas,
    assinarMudancas,
    comecarTurno,
    compararFichas,
    conferirEnvio,
    conferirFicha,
    conferirRestauracao,
    lerFicha,
    montarAgente,
    MudancaInvalidaErro,
    ocultarPrivado,
    ocultarPrivadoDaRevisao,
    separarDados,
    terminarTurno,
    type AgenteCondicaoDto,
    type AgenteFichaDto,
    type FichaAgenteAlterarDto,
    type FichaAgenteCriarDto,
    type FichaAgenteHistoricoListarDto,
    type FichaAgenteInternoRecuperadaDto,
    type FichaAgenteRecuperadaDto,
    type FichaAgenteRestaurarDto,
    type FichaAgenteRevisaoDto,
    type FichaAgenteRevisoesDto,
    type FichaAgenteRevisoesListarDto,
    type FichaCopiaOrigemDto,
    type FichaMudancaInternoResumoDto,
    type MudancaDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";
import {
    BusinessException,
    ResourceConflictException,
    ResourceNotFoundException,
    UnauthorizedAccessException,
} from "../../../core/exceptions";
import { recuperarMotorDaRequisicao, validarMotorDaFicha } from "../../../core/motor";
import { TransactionService } from "../../../database/transaction.service";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { FichaRepository } from "../../ficha/repositories/ficha.repository";
import { FichaService } from "../../ficha/services/ficha.service";
import { UsuarioRepository } from "../../usuario/repositories/usuario.repository";
import { FichaAgenteGateway } from "../gateways/ficha-agente.gateway";
import { FichaMudancaRepository } from "../repositories/ficha-mudanca.repository";

/** Mais revisões que isto numa resposta pesam mais que abrir a ficha de novo. */
const MAXIMO_REVISOES = 200;
const HISTORICO_POR_PAGINA = 50;

interface Gravacao {
    readonly registro: FichaRecuperadaDto;
    readonly codigo: string;
    readonly revisaoBase: number;
    readonly revisaoRestaurada: number | null;
    /** As mudanças a gravar, dada a ficha já segurada no banco. */
    readonly montarMudancas: (
        ficha: AgenteFichaDto, revisao: number,
    ) => Promise<readonly MudancaDto[]>;
    /** O combate já vai avisar a mesa desta mudança, junto com o que mais mudou nele. */
    readonly combateAvisa?: boolean;
}

/** O começo ou o fim do turno de um agente, pedido pelo combate (m15-05). */
export interface AgenteTurnoPassarDto {
    readonly id: number;
    readonly momento: "COMECO" | "FIM";
    /** Um por turno do combate: voltar e avançar de novo não conta o tempo duas vezes. */
    readonly codigo: string;
}

/** Uma revisão nova, com o que é preciso para avisar quem está com a ficha ou a campanha aberta. */
interface GravacaoFeita {
    readonly revisao: FichaAgenteRevisoesDto;
    readonly campanhaId: number | null;
    readonly antes: AgenteFichaDto;
    readonly depois: AgenteFichaDto;
}

function definirTurno(emTurno: boolean): MudancaDto {
    return { tipo: "DEFINIR", parte: "estado.emTurno", valor: emTurno };
}

/**
 * A ficha de agente 5.0.0 (m13-05). Quem mexe manda só o que mudou, e a ficha fica segurada no
 * banco enquanto a mudança entra: duas pessoas ao mesmo tempo não apagam o trabalho uma da outra.
 * Regra de jogo não é conferida aqui, porque a ficha avisa e não proíbe; só o formato é.
 */
@Injectable()
export class FichaAgenteService {
    constructor(
        private readonly fichaService: FichaService,
        private readonly fichaRepositorio: FichaRepository,
        private readonly mudancaRepositorio: FichaMudancaRepository,
        private readonly usuarioRepository: UsuarioRepository,
        private readonly transactionService: TransactionService,
        private readonly gateway: FichaAgenteGateway,
    ) {}

    /** Cria a ficha solta, no acervo de quem pediu. Em campanha, só a partir da M15. */
    async criarFicha(
        dto: FichaAgenteCriarDto, usuarioAtivo: JwtPayload,
    ): Promise<FichaAgenteRecuperadaDto> {
        if (recuperarMotorDaRequisicao() !== TipoMotorEnum.V5) {
            throw new BusinessException("Esta criação é das regras 5.0.0. Use o site dessa versão.");
        }
        const problema = conferirFicha(dto.ficha);
        if (problema) throw new BusinessException(problema);
        const assinatura = await this.montarAssinatura(usuarioAtivo);
        const ficha: AgenteFichaDto = {
            ...dto.ficha,
            ajustes: dto.ficha.ajustes.map((ajuste) => ({ ...ajuste, ...assinatura })),
        };
        const criada = await this.fichaRepositorio.criarFicha({
            campanhaId: null,
            usuarioId: usuarioAtivo.sub,
            tipo: TipoFichaEnum.JOGADOR,
            motor: TipoMotorEnum.V5,
            nome: ficha.nome,
            cor: ficha.cor,
            dados: separarDados(ficha) as never,
        });
        return this.montarRecuperada(criada, {
            ficha, revisao: 0, podeEditar: true, copiaDe: null,
        });
    }

    async recuperarFicha(
        dto: FichaRecuperarDto, usuarioAtivo: JwtPayload,
    ): Promise<FichaAgenteRecuperadaDto> {
        const { registro, podeEditar } = await this.abrirRegistro(dto, usuarioAtivo);
        const gravada = this.exigirFicha(await this.fichaRepositorio.recuperarAgente(dto));
        const ficha = this.lerGravada(gravada);
        const { criadaEm, fichaOrigemId, revisao } = gravada;
        return this.montarRecuperada(registro, {
            ficha,
            revisao,
            podeEditar,
            copiaDe: fichaOrigemId === null
                ? null : { fichaId: fichaOrigemId, data: criadaEm.toISOString() },
        });
    }

    /** Aplica as mudanças e devolve tudo que mudou desde a revisão de quem pediu. */
    async alterarFicha(
        dto: FichaAgenteAlterarDto, usuarioAtivo: JwtPayload,
    ): Promise<FichaAgenteRevisoesDto> {
        const problema = conferirEnvio(dto);
        if (problema) throw new BusinessException(problema);
        const registro = await this.abrirParaEditar(dto, usuarioAtivo);
        const assinatura = await this.montarAssinatura(usuarioAtivo);
        return this.gravar({
            registro,
            codigo: dto.codigo,
            revisaoBase: dto.revisao,
            revisaoRestaurada: null,
            montarMudancas: (_ficha, revisao) => {
                if (dto.revisao > revisao) {
                    throw new ResourceConflictException("Esta ficha mudou. Abra-a de novo.");
                }
                return Promise.resolve(assinarMudancas({ ...assinatura, mudancas: dto.mudancas }));
            },
        }, usuarioAtivo);
    }

    /** Volta a um ponto anterior com uma revisão nova: nada some do registro. */
    async restaurarFicha(
        dto: FichaAgenteRestaurarDto, usuarioAtivo: JwtPayload,
    ): Promise<FichaAgenteRevisoesDto> {
        const problema = conferirRestauracao(dto);
        if (problema) throw new BusinessException(problema);
        const registro = await this.abrirParaEditar(dto, usuarioAtivo);
        return this.gravar({
            registro,
            codigo: dto.codigo,
            revisaoBase: dto.revisao,
            revisaoRestaurada: dto.revisao,
            montarMudancas: async (ficha, revisao) => {
                if (dto.revisao >= revisao) {
                    throw new BusinessException("Escolha um ponto anterior ao de agora.");
                }
                const desfazer = await this.mudancaRepositorio.listarMudancasDesfazer({
                    fichaId: dto.id, depoisDe: dto.revisao,
                });
                return compararFichas(ficha, desfazer.reduce(aplicarMudancas, ficha));
            },
        }, usuarioAtivo);
    }

    async listarRevisoes(
        dto: FichaAgenteRevisoesListarDto, usuarioAtivo: JwtPayload,
    ): Promise<FichaAgenteRevisoesDto> {
        const { podeEditar } = await this.abrirRegistro(dto, usuarioAtivo);
        const gravada = this.exigirFicha(await this.fichaRepositorio.recuperarAgente(dto));
        const revisoes = await this.montarRevisoes(
            dto, { ficha: this.lerGravada(gravada), revisao: gravada.revisao },
        );
        if (podeEditar) return revisoes;
        return {
            ...revisoes, revisoes: revisoes.revisoes?.map(ocultarPrivadoDaRevisao) ?? null,
        };
    }

    async listarHistorico(
        dto: FichaAgenteHistoricoListarDto, usuarioAtivo: JwtPayload,
    ): Promise<FichaAgenteRevisaoDto[]> {
        await this.abrirParaEditar(dto, usuarioAtivo);
        const mudancas = await this.mudancaRepositorio.listarHistorico({
            fichaId: dto.id, antesDe: dto.antesDe ?? null, limite: HISTORICO_POR_PAGINA,
        });
        return mudancas.map((mudanca) => this.montarRevisao(mudanca));
    }

    /**
     * Passa o tempo na ficha quando o combate chega ao turno do agente ou sai dele, e devolve as
     * condições que acabaram. Quem chama já conferiu que a pessoa pode passar a vez: o jogador que
     * termina o turno começa o do próximo, mesmo sem poder abrir a ficha dele.
     *
     * Quem já marcou o turno na própria ficha não conta duas vezes. Se o tempo deste turno já passou,
     * porque o Mestre voltou e avançou de novo, só a marca do turno muda.
     */
    async passarTurno(
        { id, momento, codigo }: AgenteTurnoPassarDto, usuarioAtivo: JwtPayload,
    ): Promise<readonly AgenteCondicaoDto[]> {
        const comeca = momento === "COMECO";
        const jaPassou = await this.mudancaRepositorio.avaliarCodigoGravado({
            fichaId: id, codigo,
        });
        let acabaram: readonly AgenteCondicaoDto[] = [];
        await this.marcarTurno({ id, codigo: jaPassou ? randomUUID() : codigo }, (ficha) => {
            if (Boolean(ficha.estado.emTurno) === comeca) return [];
            if (jaPassou) return [definirTurno(comeca)];
            const mudancas = (comeca ? comecarTurno : terminarTurno)(
                { ficha, criarCodigo: randomUUID },
            );
            const tiradas = new Set(mudancas.flatMap((mudanca) =>
                (mudanca.tipo === "TIRAR" && mudanca.parte === "estado.condicoes"
                    ? [mudanca.id] : [])));
            acabaram = ficha.estado.condicoes.filter((condicao) => tiradas.has(condicao.id));
            return mudancas;
        }, usuarioAtivo);
        return acabaram;
    }

    /** O combate começou ou acabou: ninguém está no turno, e o tempo não passa. */
    async limparTurno({ id }: FichaRecuperarDto, usuarioAtivo: JwtPayload): Promise<void> {
        await this.marcarTurno({ id, codigo: randomUUID() }, ({ estado }) =>
            (estado.emTurno ? [definirTurno(false)] : []), usuarioAtivo);
    }

    private async marcarTurno(
        { id, codigo }: { readonly id: number; readonly codigo: string },
        montar: (ficha: AgenteFichaDto) => readonly MudancaDto[],
        usuarioAtivo: JwtPayload,
    ): Promise<void> {
        const registro = await this.fichaRepositorio.recuperarPorId({ id });
        if (!registro) return;
        const { revisao } = this.exigirFicha(await this.fichaRepositorio.recuperarAgente({ id }));
        await this.gravar({
            registro, codigo, revisaoBase: revisao, revisaoRestaurada: null, combateAvisa: true,
            montarMudancas: (ficha) => Promise.resolve(montar(ficha)),
        }, usuarioAtivo);
    }

    /** A ficha, com a permissão conferida e a versão certa. */
    private async abrirRegistro(
        { id }: FichaRecuperarDto, usuarioAtivo: JwtPayload,
    ): Promise<{ readonly registro: FichaRecuperadaDto; readonly podeEditar: boolean }> {
        const { ficha, podeEditar } = await this.fichaService.recuperarFichaComPermissao(
            { id }, usuarioAtivo,
        );
        if (ficha.motor !== TipoMotorEnum.V5 || ficha.tipo !== TipoFichaEnum.JOGADOR) {
            throw new BusinessException("Esta ficha não é de um agente das regras 5.0.0.");
        }
        validarMotorDaFicha(ficha);
        return { registro: ficha, podeEditar };
    }

    private async abrirParaEditar(
        dto: FichaRecuperarDto, usuarioAtivo: JwtPayload,
    ): Promise<FichaRecuperadaDto> {
        const { registro, podeEditar } = await this.abrirRegistro(dto, usuarioAtivo);
        if (!podeEditar) throw new UnauthorizedAccessException();
        return registro;
    }

    /**
     * Segura a ficha, aplica e registra. O envio que já foi gravado, e o que não muda nada, só
     * devolvem o que mudou desde a revisão base. Quem tem a ficha ou a campanha dela aberta é avisado só
     * da revisão nova, depois de ela estar no banco.
     */
    private async gravar(
        gravacao: Gravacao, usuarioAtivo: JwtPayload,
    ): Promise<FichaAgenteRevisoesDto> {
        const {
            registro, codigo, combateAvisa, revisaoBase, revisaoRestaurada, montarMudancas,
        } = gravacao;
        const { id } = registro;
        const { revisoes, nova } = await this.transactionService.execute(async (): Promise<{
            readonly revisoes: FichaAgenteRevisoesDto;
            readonly nova?: GravacaoFeita;
        }> => {
            const gravada = this.exigirFicha(
                await this.fichaRepositorio.recuperarAgenteParaAlterar({ id }),
            );
            const antes = this.lerGravada(gravada);
            const responder = async (ficha: AgenteFichaDto, revisao: number) => ({
                revisoes: await this.montarRevisoes(
                    { id, depoisDe: revisaoBase }, { ficha, revisao },
                ),
            });
            if (await this.mudancaRepositorio.avaliarCodigoGravado({ fichaId: id, codigo })) {
                return responder(antes, gravada.revisao);
            }
            const mudancas = await montarMudancas(antes, gravada.revisao);
            const depois = this.aplicar(antes, mudancas);
            const mudancasDesfazer = compararFichas(depois, antes);
            if (mudancasDesfazer.length === 0) {
                return responder(antes, gravada.revisao);
            }
            const revisao = gravada.revisao + 1;
            await this.fichaRepositorio.alterarAgente({
                id, nome: depois.nome, cor: depois.cor, dados: separarDados(depois), revisao,
            });
            await this.mudancaRepositorio.criarMudanca({
                fichaId: id, usuarioId: usuarioAtivo.sub, codigo, revisao, revisaoBase,
                revisaoRestaurada, mudancas, mudancasDesfazer,
            });
            return {
                ...await responder(depois, revisao),
                nova: {
                    campanhaId: gravada.campanhaId, antes, depois,
                    revisao: await this.montarRevisoes(
                        { id, depoisDe: revisao - 1 }, { ficha: depois, revisao },
                    ),
                },
            };
        });
        if (nova) {
            this.transactionService.afterCommit(() => this.avisar(registro, nova, combateAvisa));
        }
        return revisoes;
    }

    private avisar(
        registro: FichaRecuperadaDto, nova: GravacaoFeita, combateAvisa = false,
    ): void {
        this.gateway.emitirMudanca(nova.revisao);
        const montar = (ficha: AgenteFichaDto): FichaRecuperadaDto => ({
            ...registro, campanhaId: nova.campanhaId, nome: ficha.nome, cor: ficha.cor,
            dados: separarDados(ficha) as never,
        });
        const [antes, depois] = [montar(nova.antes), montar(nova.depois)];
        this.fichaService.emitirRecortesAlterados(antes, depois);
        if (combateAvisa || nova.campanhaId === null) return;
        const resumir = ({ nome, cor, dados }: FichaRecuperadaDto): string => JSON.stringify([
            nome, cor, obterMotor(TipoMotorEnum.V5).resumirAgenteEmCombate?.(dados),
        ]);
        if (resumir(antes) === resumir(depois)) return;
        this.fichaService.sincronizarCombate({ id: registro.id, campanhaId: nova.campanhaId });
    }

    private aplicar(ficha: AgenteFichaDto, mudancas: readonly MudancaDto[]): AgenteFichaDto {
        try {
            return aplicarMudancas(ficha, mudancas);
        } catch (erro: unknown) {
            if (erro instanceof MudancaInvalidaErro) throw new BusinessException(erro.message);
            throw erro;
        }
    }

    private async montarRevisoes(
        { id, depoisDe }: FichaAgenteRevisoesListarDto,
        { ficha, revisao }: { readonly ficha: AgenteFichaDto; readonly revisao: number },
    ): Promise<FichaAgenteRevisoesDto> {
        const resumo = resumirAgente(montarAgente(ficha));
        // Uma tela à frente da ficha tem uma cópia que não existe: ela abre de novo.
        if (depoisDe > revisao || revisao - depoisDe > MAXIMO_REVISOES) {
            return { id, revisao, resumo, revisoes: null };
        }
        const mudancas = await this.mudancaRepositorio.listarMudancas({
            fichaId: id, depoisDe, ate: revisao, limite: MAXIMO_REVISOES,
        });
        return {
            id, revisao, resumo, revisoes: mudancas.map((mudanca) => this.montarRevisao(mudanca)),
        };
    }

    private montarRevisao(mudanca: FichaMudancaInternoResumoDto): FichaAgenteRevisaoDto {
        const { revisaoRestaurada, autorNome, data, ...revisao } = mudanca;
        return {
            ...revisao,
            autorNome: autorNome ?? "",
            data: data.toISOString(),
            ...(revisaoRestaurada === null ? {} : { revisaoRestaurada }),
        };
    }

    private montarRecuperada(
        registro: Pick<FichaRecuperadaDto, "id" | "usuarioId" | "campanhaId" | "imagemUrl">,
        aberta: {
            readonly ficha: AgenteFichaDto;
            readonly revisao: number;
            readonly podeEditar: boolean;
            readonly copiaDe: FichaCopiaOrigemDto | null;
        },
    ): FichaAgenteRecuperadaDto {
        const { ficha, revisao, podeEditar, copiaDe } = aberta;
        return {
            id: registro.id,
            usuarioId: registro.usuarioId,
            campanhaId: registro.campanhaId,
            imagemUrl: registro.imagemUrl,
            podeEditar,
            revisao,
            copiaDe,
            resumo: resumirAgente(montarAgente(ficha)),
            ficha: podeEditar ? ficha : ocultarPrivado(ficha),
        };
    }

    /** Quem está mudando e a hora, para os ajustes. */
    private async montarAssinatura(usuarioAtivo: JwtPayload): Promise<{
        readonly autorId: number; readonly autorNome: string; readonly data: string;
    }> {
        const usuario = await this.usuarioRepository.recuperar({ id: usuarioAtivo.sub });
        if (!usuario) throw new ResourceNotFoundException("Usuário");
        return {
            autorId: usuarioAtivo.sub, autorNome: usuario.nome, data: new Date().toISOString(),
        };
    }

    private lerGravada({ nome, cor, dados }: FichaAgenteInternoRecuperadaDto): AgenteFichaDto {
        return lerFicha(nome, cor, dados);
    }

    private exigirFicha(
        ficha: FichaAgenteInternoRecuperadaDto | null,
    ): FichaAgenteInternoRecuperadaDto {
        if (!ficha) throw new ResourceNotFoundException("Ficha");
        return ficha;
    }
}
