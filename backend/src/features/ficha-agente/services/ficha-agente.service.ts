import { randomUUID } from "node:crypto";
import { Injectable } from "@nestjs/common";
import type {
    FichaCombateSincronizarDto,
    FichaInternoCriarDto,
    FichaRecortesEmitirDto, FichaRecuperadaDto,
    FichaRecuperarDto,
} from "@contratados-rpg/shared/dtos/ficha";
import type { UsuarioRecuperarDto } from "@contratados-rpg/shared/dtos/usuario";
import { TipoFichaEnum, TipoMotorEnum } from "@contratados-rpg/shared/enums";
import { obterMotor } from "@contratados-rpg/shared/motores/motor";
import { resumirAgente } from "@contratados-rpg/shared/motores/v5/ficha";
import { MomentoTurnoEnum } from "@contratados-rpg/shared/motores/v5/enums";
import {
    aplicarMudancas,
    assinarFichaAgente,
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
    type FichaAgenteTurnoLimparDto,
    type FichaAgenteTurnoPassarDto,
    type FichaAgenteAlterarDto,
    type FichaAgenteAssinarDto,
    type FichaAgenteCriarDto,
    type FichaAgenteHistoricoListarDto,
    type FichaAgenteInternoAlterarDto,
    type FichaAgenteInternoRecuperadaDto,
    type FichaAgenteRecuperadaDto,
    type FichaAgenteRestaurarDto,
    type FichaAgenteRevisaoDto,
    type FichaAgenteRevisoesDto,
    type FichaAgenteRevisoesListarDto,
    type FichaCopiaOrigemDto,
    type FichaMudancaInternoCriarDto,
    type FichaMudancaInternoRecuperarDto,
    type FichaMudancaInternoResumoDto,
    type FichaMudancasDesfazerInternoListarDto,
    type FichaMudancasHistoricoInternoListarDto,
    type FichaMudancasInternoListarDto,
    type MudancaDto,
    type MudancasAssinarDto,
    type TurnoPassarDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";
import {
    BusinessException,
    ResourceConflictException,
    ResourceNotFoundException,
    UnauthorizedAccessException,
} from "../../../core/exceptions";
import { recuperarMotorDaRequisicao, validarMotorDaFicha } from "../../../core/motor";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { TransactionService } from "../../../database/transaction.service";
import { Transactional } from "../../../database/transactional.decorator";
import { FichaRepository } from "../../ficha/repositories/ficha.repository";
import { FichaService } from "../../ficha/services/ficha.service";
import { UsuarioRepository } from "../../usuario/repositories/usuario.repository";
import { FichaAgenteGateway } from "../gateways/ficha-agente.gateway";
import { FichaMudancaRepository } from "../repositories/ficha-mudanca.repository";

/** Mais revisões que isto numa resposta pesam mais que abrir a ficha de novo. */
const MAXIMO_REVISOES = 200;
const HISTORICO_POR_PAGINA = 50;
const NOME_FICHA = "Ficha";
const NOME_USUARIO = "Usuário";

const PARTE_CONDICOES = "estado.condicoes";
const PARTE_TURNO = "estado.emTurno";

const MENSAGEM_SITE_ERRADO = "Esta criação é das regras 5.0.0. Use o site dessa versão.";
const MENSAGEM_FICHA_DE_OUTRA_VERSAO = "Esta ficha não é de um agente das regras 5.0.0.";
const MENSAGEM_FICHA_MUDOU = "Esta ficha mudou. Abra-a de novo.";
const MENSAGEM_PONTO_INVALIDO = "Escolha um ponto anterior ao de agora.";

/** As mudanças a gravar, dada a ficha já segurada no banco. */
type MontarMudancas = (ficha: AgenteFichaDto, revisao: number) => Promise<readonly MudancaDto[]>;

/** Quem está mudando e a hora, para os ajustes. */
interface Assinatura {
    readonly autorId: number;
    readonly autorNome: string;
    readonly data: string;
}

/** Um pedido de gravação, já com a permissão conferida. */
interface Gravacao {
    readonly registro: FichaRecuperadaDto;
    readonly codigo: string;
    readonly revisaoBase: number;
    readonly revisaoRestaurada: number | null;
    readonly montarMudancas: MontarMudancas;
    /** O combate já vai avisar a mesa desta mudança, junto com o que mais mudou nele. */
    readonly combateAvisa: boolean;
}

/** Uma revisão nova, com o que é preciso para avisar quem está com a ficha ou a campanha aberta. */
interface GravacaoFeita {
    readonly registro: FichaRecuperadaDto;
    readonly revisao: FichaAgenteRevisoesDto;
    readonly campanhaId: number | null;
    readonly antes: AgenteFichaDto;
    readonly depois: AgenteFichaDto;
}

/** O que a transação devolve: a resposta e, se houve revisão nova, o aviso a dar. */
interface GravacaoResultado {
    readonly revisoes: FichaAgenteRevisoesDto;
    readonly nova: GravacaoFeita | null;
}

/** A ficha já gravada, com o que a resposta de `alterar` olha. */
interface RevisaoAtual {
    readonly ficha: AgenteFichaDto;
    readonly revisao: number;
}

interface RegistroAberto {
    readonly registro: FichaRecuperadaDto;
    readonly podeEditar: boolean;
}

/** O que monta a resposta de uma ficha aberta. */
interface FichaAberta {
    readonly registro: Pick<FichaRecuperadaDto, "id" | "usuarioId" | "campanhaId" | "imagemUrl">;
    readonly ficha: AgenteFichaDto;
    readonly revisao: number;
    readonly podeEditar: boolean;
    readonly copiaDe: FichaCopiaOrigemDto | null;
}

/** O turno que o combate está passando, e as condições que acabaram nele. */
interface TurnoPassagem {
    readonly comeca: boolean;
    readonly jaPassou: boolean;
    readonly acabaram: AgenteCondicaoDto[];
}

/** O envio marcado na ficha quando o combate passa o turno. */
interface TurnoMarca {
    readonly id: number;
    readonly codigo: string;
}

function definirTurno(emTurno: boolean): MudancaDto {
    const mudancaDto: MudancaDto = {
        tipo: "DEFINIR",
        parte: PARTE_TURNO,
        valor: emTurno,
    };

    return mudancaDto;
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
        private readonly fichaRepository: FichaRepository,
        private readonly fichaMudancaRepository: FichaMudancaRepository,
        private readonly usuarioRepository: UsuarioRepository,
        private readonly transactionService: TransactionService,
        private readonly fichaAgenteGateway: FichaAgenteGateway,
    ) {}

    // ── A ficha ─────────────────────────────────────────────────────────

    /** Cria a ficha solta, no acervo de quem pediu. Em campanha, só a partir da M15. */
    async criarFicha(dto: FichaAgenteCriarDto, usuarioAtivo: JwtPayload): Promise<FichaAgenteRecuperadaDto> {
        // Só pelo site da 5.0.0, e com a ficha no formato.
        if (recuperarMotorDaRequisicao() !== TipoMotorEnum.V5) throw new BusinessException(MENSAGEM_SITE_ERRADO);
        const problema = conferirFicha(dto.ficha);
        if (problema) throw new BusinessException(problema);

        // Os ajustes saem com o nome de quem criou.
        const assinatura = await this.montarAssinatura(usuarioAtivo);
        const fichaAgenteAssinarDto: FichaAgenteAssinarDto = {
            ficha: dto.ficha,
            autorId: assinatura.autorId,
            autorNome: assinatura.autorNome,
            data: assinatura.data,
        };

        const ficha = assinarFichaAgente(fichaAgenteAssinarDto);

        // A gravação.
        const fichaInternoCriarDto: FichaInternoCriarDto = {
            campanhaId: null,
            usuarioId: usuarioAtivo.sub,
            tipo: TipoFichaEnum.JOGADOR,
            motor: TipoMotorEnum.V5,
            nome: ficha.nome,
            cor: ficha.cor,
            dados: separarDados(ficha) as never,
        };

        const registro = await this.fichaRepository.criarFicha(fichaInternoCriarDto);

        // A resposta.
        const fichaAberta: FichaAberta = {
            registro: registro,
            ficha: ficha,
            revisao: 0,
            podeEditar: true,
            copiaDe: null,
        };

        const recuperada = this.montarRecuperada(fichaAberta);

        return recuperada;
    }

    async recuperarFicha(dto: FichaRecuperarDto, usuarioAtivo: JwtPayload): Promise<FichaAgenteRecuperadaDto> {
        // A ficha, que a pessoa tem de poder ver.
        const aberto = await this.abrirRegistro(dto, usuarioAtivo);
        const encontrada = await this.fichaRepository.recuperarAgente(dto);
        const gravada = this.exigirFicha(encontrada);
        const ficha = this.lerGravada(gravada);

        // De onde ela veio, se for uma cópia.
        let copiaDe: FichaCopiaOrigemDto | null = null;
        if (gravada.fichaOrigemId !== null) {
            const fichaCopiaOrigemDto: FichaCopiaOrigemDto = {
                fichaId: gravada.fichaOrigemId,
                data: gravada.criadaEm.toISOString(),
            };

            copiaDe = fichaCopiaOrigemDto;
        }

        // A resposta.
        const fichaAberta: FichaAberta = {
            registro: aberto.registro,
            ficha: ficha,
            revisao: gravada.revisao,
            podeEditar: aberto.podeEditar,
            copiaDe: copiaDe,
        };

        const recuperada = this.montarRecuperada(fichaAberta);

        return recuperada;
    }

    // ── As gravações ────────────────────────────────────────────────────

    /** Aplica as mudanças e devolve tudo que mudou desde a revisão de quem pediu. */
    async alterarFicha(dto: FichaAgenteAlterarDto, usuarioAtivo: JwtPayload): Promise<FichaAgenteRevisoesDto> {
        // O envio no formato, numa ficha que a pessoa edita.
        const problema = conferirEnvio(dto);
        if (problema) throw new BusinessException(problema);
        const registro = await this.abrirParaEditar(dto, usuarioAtivo);
        const assinatura = await this.montarAssinatura(usuarioAtivo);

        // A gravação.
        const montarMudancas = this.montarEnvio.bind(this, dto, assinatura) as MontarMudancas;
        const gravacao: Gravacao = {
            registro: registro,
            codigo: dto.codigo,
            revisaoBase: dto.revisao,
            revisaoRestaurada: null,
            montarMudancas: montarMudancas,
            combateAvisa: false,
        };

        const revisoes = await this.gravarFicha(gravacao, usuarioAtivo);

        return revisoes;
    }

    /** Volta a um ponto anterior com uma revisão nova: nada some do registro. */
    async restaurarFicha(dto: FichaAgenteRestaurarDto, usuarioAtivo: JwtPayload): Promise<FichaAgenteRevisoesDto> {
        // O pedido no formato, numa ficha que a pessoa edita.
        const problema = conferirRestauracao(dto);
        if (problema) throw new BusinessException(problema);
        const registro = await this.abrirParaEditar(dto, usuarioAtivo);

        // A gravação.
        const montarMudancas = this.montarVolta.bind(this, dto) as MontarMudancas;
        const gravacao: Gravacao = {
            registro: registro,
            codigo: dto.codigo,
            revisaoBase: dto.revisao,
            revisaoRestaurada: dto.revisao,
            montarMudancas: montarMudancas,
            combateAvisa: false,
        };

        const revisoes = await this.gravarFicha(gravacao, usuarioAtivo);

        return revisoes;
    }

    // ── O registro ──────────────────────────────────────────────────────

    async listarRevisoes(
        dto: FichaAgenteRevisoesListarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<FichaAgenteRevisoesDto> {
        // A ficha, que a pessoa tem de poder ver.
        const fichaRecuperarDto: FichaRecuperarDto = {
            id: dto.id,
        };

        const aberto = await this.abrirRegistro(fichaRecuperarDto, usuarioAtivo);
        const encontrada = await this.fichaRepository.recuperarAgente(fichaRecuperarDto);
        const gravada = this.exigirFicha(encontrada);

        // O que mudou desde a revisão pedida.
        const atual: RevisaoAtual = {
            ficha: this.lerGravada(gravada),
            revisao: gravada.revisao,
        };

        const revisoes = await this.montarRevisoes(dto, atual);
        if (aberto.podeEditar) return revisoes;

        // Quem só visualiza não recebe o que é privado.
        const fichaAgenteRevisoesDto: FichaAgenteRevisoesDto = {
            id: revisoes.id,
            revisao: revisoes.revisao,
            resumo: revisoes.resumo,
            revisoes: revisoes.revisoes?.map(ocultarPrivadoDaRevisao) ?? null,
        };

        return fichaAgenteRevisoesDto;
    }

    async listarHistorico(
        dto: FichaAgenteHistoricoListarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<FichaAgenteRevisaoDto[]> {
        // Só quem edita vê o histórico.
        const fichaRecuperarDto: FichaRecuperarDto = {
            id: dto.id,
        };

        await this.abrirParaEditar(fichaRecuperarDto, usuarioAtivo);

        // A página pedida.
        const fichaMudancasHistoricoInternoListarDto: FichaMudancasHistoricoInternoListarDto = {
            fichaId: dto.id,
            antesDe: dto.antesDe ?? null,
            limite: HISTORICO_POR_PAGINA,
        };

        const mudancas = await this.fichaMudancaRepository.listarHistorico(fichaMudancasHistoricoInternoListarDto);
        const historico = this.montarHistorico(mudancas);

        return historico;
    }

    // ── O turno do combate ──────────────────────────────────────────────

    /**
     * Passa o tempo na ficha quando o combate chega ao turno do agente ou sai dele, e devolve as
     * condições que acabaram. Quem chama já conferiu que a pessoa pode passar a vez: o jogador que
     * termina o turno começa o do próximo, mesmo sem poder abrir a ficha dele.
     *
     * Quem já marcou o turno na própria ficha não conta duas vezes. Se o tempo deste turno já passou,
     * porque o Mestre voltou e avançou de novo, só a marca do turno muda.
     */
    async passarTurno(dto: FichaAgenteTurnoPassarDto, usuarioAtivo: JwtPayload): Promise<readonly AgenteCondicaoDto[]> {
        // O tempo deste turno já passou na ficha?
        const fichaMudancaInternoRecuperarDto: FichaMudancaInternoRecuperarDto = {
            fichaId: dto.id,
            codigo: dto.codigo,
        };

        const jaPassou = await this.fichaMudancaRepository.avaliarCodigoGravado(fichaMudancaInternoRecuperarDto);

        // A marca do turno, com o tempo quando ainda não passou.
        const passagem: TurnoPassagem = {
            comeca: dto.momento === MomentoTurnoEnum.COMECO,
            jaPassou: jaPassou,
            acabaram: [],
        };

        const marca: TurnoMarca = {
            id: dto.id,
            codigo: jaPassou ? randomUUID() : dto.codigo,
        };

        // A gravação.
        const montarMudancas = this.montarPassagem.bind(this, passagem) as MontarMudancas;
        await this.marcarTurno(marca, montarMudancas, usuarioAtivo);

        const acabaram = passagem.acabaram;

        return acabaram;
    }

    /** O combate começou ou acabou: ninguém está no turno, e o tempo não passa. */
    async limparTurno(dto: FichaAgenteTurnoLimparDto, usuarioAtivo: JwtPayload): Promise<void> {
        // Um envio que nunca se repete: a marca sempre entra.
        const marca: TurnoMarca = {
            id: dto.id,
            codigo: randomUUID(),
        };

        const montarMudancas = this.montarTurnoLimpo.bind(this) as MontarMudancas;
        await this.marcarTurno(marca, montarMudancas, usuarioAtivo);
    }

    private async marcarTurno(
        marca: TurnoMarca,
        montarMudancas: MontarMudancas,
        usuarioAtivo: JwtPayload,
    ): Promise<void> {
        // Ficha que já não existe não tem turno.
        const fichaRecuperarDto: FichaRecuperarDto = {
            id: marca.id,
        };

        const registro = await this.fichaRepository.recuperarPorId(fichaRecuperarDto);
        if (!registro) return;

        // A revisão de agora é a base da gravação.
        const encontrada = await this.fichaRepository.recuperarAgente(fichaRecuperarDto);
        const gravada = this.exigirFicha(encontrada);
        const gravacao: Gravacao = {
            registro: registro,
            codigo: marca.codigo,
            revisaoBase: gravada.revisao,
            revisaoRestaurada: null,
            montarMudancas: montarMudancas,
            combateAvisa: true,
        };

        await this.gravarFicha(gravacao, usuarioAtivo);
    }

    // ── O que cada gravação muda ────────────────────────────────────────

    /** As mudanças que a tela mandou, assinadas. */
    private montarEnvio(
        dto: FichaAgenteAlterarDto,
        assinatura: Assinatura,
        _ficha: AgenteFichaDto,
        revisao: number,
    ): Promise<readonly MudancaDto[]> {
        // Uma tela à frente da ficha não existe.
        if (dto.revisao > revisao) throw new ResourceConflictException(MENSAGEM_FICHA_MUDOU);

        // Com o nome de quem mandou.
        const mudancasAssinarDto: MudancasAssinarDto = {
            mudancas: dto.mudancas,
            autorId: assinatura.autorId,
            autorNome: assinatura.autorNome,
            data: assinatura.data,
        };

        const assinadas = assinarMudancas(mudancasAssinarDto);
        const resposta = Promise.resolve(assinadas);

        return resposta;
    }

    /** As mudanças que levam a ficha de agora até o ponto escolhido. */
    private async montarVolta(
        dto: FichaAgenteRestaurarDto,
        ficha: AgenteFichaDto,
        revisao: number,
    ): Promise<readonly MudancaDto[]> {
        // Só se volta para trás.
        if (dto.revisao >= revisao) throw new BusinessException(MENSAGEM_PONTO_INVALIDO);

        // Como desfazer cada revisão posterior.
        const fichaMudancasDesfazerInternoListarDto: FichaMudancasDesfazerInternoListarDto = {
            fichaId: dto.id,
            depoisDe: dto.revisao,
        };

        const desfazer =
            await this.fichaMudancaRepository.listarMudancasDesfazer(fichaMudancasDesfazerInternoListarDto);

        // A ficha como estava naquele ponto.
        let anterior = ficha;
        for (const mudancas of desfazer) {
            anterior = aplicarMudancas(anterior, mudancas);
        }

        const volta = compararFichas(ficha, anterior);

        return volta;
    }

    /** A marca do turno e, se o tempo ainda não passou, o que ele muda. */
    private montarPassagem(passagem: TurnoPassagem, ficha: AgenteFichaDto): Promise<readonly MudancaDto[]> {
        const mudancas = this.listarMudancasTurno(passagem, ficha);
        const resposta = Promise.resolve(mudancas);

        return resposta;
    }

    private listarMudancasTurno(passagem: TurnoPassagem, ficha: AgenteFichaDto): MudancaDto[] {
        // Quem já marcou o turno na própria ficha não conta duas vezes.
        const mudancas: MudancaDto[] = [];
        if (Boolean(ficha.estado.emTurno) === passagem.comeca) return mudancas;

        // O tempo deste turno já passou: só a marca muda.
        if (passagem.jaPassou) {
            const marca = definirTurno(passagem.comeca);
            mudancas.push(marca);
            return mudancas;
        }

        // O tempo passa.
        const passarTempo = passagem.comeca ? comecarTurno : terminarTurno;
        const turnoPassarDto: TurnoPassarDto = {
            ficha: ficha,
            criarCodigo: randomUUID,
        };

        const passadas = passarTempo(turnoPassarDto);

        // As condições que acabaram com ele.
        const tiradas = new Set<string>();
        for (const mudanca of passadas) {
            mudancas.push(mudanca);
            if (mudanca.tipo === "TIRAR" && mudanca.parte === PARTE_CONDICOES) tiradas.add(mudanca.id);
        }

        for (const condicao of ficha.estado.condicoes) {
            if (tiradas.has(condicao.id)) passagem.acabaram.push(condicao);
        }

        return mudancas;
    }

    private montarTurnoLimpo(ficha: AgenteFichaDto): Promise<readonly MudancaDto[]> {
        // Só quem está no turno sai dele.
        const mudancas: MudancaDto[] = [];
        if (ficha.estado.emTurno) {
            const marca = definirTurno(false);
            mudancas.push(marca);
        }

        const resposta = Promise.resolve(mudancas);

        return resposta;
    }

    // ── A gravação ──────────────────────────────────────────────────────

    /** Grava e, depois de estar no banco, avisa quem tem a ficha ou a campanha dela aberta. */
    private async gravarFicha(gravacao: Gravacao, usuarioAtivo: JwtPayload): Promise<FichaAgenteRevisoesDto> {
        const resultado = await this.registrarGravacao(gravacao, usuarioAtivo);

        // Sem revisão nova não há o que avisar.
        if (resultado.nova) {
            const avisar = this.avisarMudanca.bind(this, gravacao, resultado.nova) as () => void;
            this.transactionService.afterCommit(avisar);
        }

        const revisoes = resultado.revisoes;

        return revisoes;
    }

    /**
     * Segura a ficha, aplica e registra. O envio que já foi gravado, e o que não muda nada, só
     * devolvem o que mudou desde a revisão base.
     */
    @Transactional()
    private async registrarGravacao(gravacao: Gravacao, usuarioAtivo: JwtPayload): Promise<GravacaoResultado> {
        // A ficha, segurada até o fim.
        const id = gravacao.registro.id;
        const fichaRecuperarDto: FichaRecuperarDto = {
            id: id,
        };

        const encontrada = await this.fichaRepository.recuperarAgenteParaAlterar(fichaRecuperarDto);
        const gravada = this.exigirFicha(encontrada);
        const antes = this.lerGravada(gravada);
        const fichaAgenteRevisoesListarDto: FichaAgenteRevisoesListarDto = {
            id: id,
            depoisDe: gravacao.revisaoBase,
        };

        // O envio repetido não grava de novo.
        const fichaMudancaInternoRecuperarDto: FichaMudancaInternoRecuperarDto = {
            fichaId: id,
            codigo: gravacao.codigo,
        };

        const repetido = await this.fichaMudancaRepository.avaliarCodigoGravado(fichaMudancaInternoRecuperarDto);
        const semGravar: RevisaoAtual = {
            ficha: antes,
            revisao: gravada.revisao,
        };

        if (repetido) {
            const inalterado = await this.montarSemRevisaoNova(fichaAgenteRevisoesListarDto, semGravar);
            return inalterado;
        }

        // O que muda, e como desfazer.
        const mudancas = await gravacao.montarMudancas(antes, gravada.revisao);
        const depois = this.aplicarMudancasFicha(antes, mudancas);
        const mudancasDesfazer = compararFichas(depois, antes);
        if (mudancasDesfazer.length === 0) {
            const inalterado = await this.montarSemRevisaoNova(fichaAgenteRevisoesListarDto, semGravar);
            return inalterado;
        }

        // A ficha nova e a linha do registro.
        const revisao = gravada.revisao + 1;
        const fichaAgenteInternoAlterarDto: FichaAgenteInternoAlterarDto = {
            id: id,
            nome: depois.nome,
            cor: depois.cor,
            dados: separarDados(depois),
            revisao: revisao,
        };

        await this.fichaRepository.alterarAgente(fichaAgenteInternoAlterarDto);

        const fichaMudancaInternoCriarDto: FichaMudancaInternoCriarDto = {
            fichaId: id,
            usuarioId: usuarioAtivo.sub,
            codigo: gravacao.codigo,
            revisao: revisao,
            revisaoBase: gravacao.revisaoBase,
            revisaoRestaurada: gravacao.revisaoRestaurada,
            mudancas: mudancas,
            mudancasDesfazer: mudancasDesfazer,
        };

        await this.fichaMudancaRepository.criarMudanca(fichaMudancaInternoCriarDto);

        // A resposta leva tudo desde a base; o aviso, só a revisão nova.
        const atual: RevisaoAtual = {
            ficha: depois,
            revisao: revisao,
        };

        const revisoes = await this.montarRevisoes(fichaAgenteRevisoesListarDto, atual);
        const revisaoNova = await this.montarRevisaoNova(gravacao, atual);
        const nova: GravacaoFeita = {
            registro: gravacao.registro,
            revisao: revisaoNova,
            campanhaId: gravada.campanhaId,
            antes: antes,
            depois: depois,
        };

        const resultado: GravacaoResultado = {
            revisoes: revisoes,
            nova: nova,
        };

        return resultado;
    }

    /** O que o aviso leva: só a revisão que acabou de entrar. */
    private async montarRevisaoNova(gravacao: Gravacao, atual: RevisaoAtual): Promise<FichaAgenteRevisoesDto> {
        const fichaAgenteRevisoesListarDto: FichaAgenteRevisoesListarDto = {
            id: gravacao.registro.id,
            depoisDe: atual.revisao - 1,
        };

        const revisoes = await this.montarRevisoes(fichaAgenteRevisoesListarDto, atual);

        return revisoes;
    }

    private async montarSemRevisaoNova(
        dto: FichaAgenteRevisoesListarDto,
        atual: RevisaoAtual,
    ): Promise<GravacaoResultado> {
        const revisoes = await this.montarRevisoes(dto, atual);
        const resultado: GravacaoResultado = {
            revisoes: revisoes,
            nova: null,
        };

        return resultado;
    }

    private avisarMudanca(gravacao: Gravacao, nova: GravacaoFeita): void {
        // Quem está com a ficha aberta.
        this.fichaAgenteGateway.emitirMudanca(nova.revisao);

        // As listas da campanha.
        const antes = this.montarRegistro(nova, nova.antes);
        const depois = this.montarRegistro(nova, nova.depois);
        const fichaRecortesEmitirDto: FichaRecortesEmitirDto = {
            anterior: antes,
            posterior: depois,
        };

        this.fichaService.emitirRecortesAlterados(fichaRecortesEmitirDto);

        // O combate aberto, se o que ele mostra mudou.
        if (gravacao.combateAvisa || nova.campanhaId === null) return;
        if (this.resumirCombate(antes) === this.resumirCombate(depois)) return;

        const fichaCombateSincronizarDto: FichaCombateSincronizarDto = {
            id: gravacao.registro.id,
            campanhaId: nova.campanhaId,
        };

        this.fichaService.sincronizarCombate(fichaCombateSincronizarDto);
    }

    /** O registro como a `FichaService` o lê, com o nome, a cor e os dados deste momento. */
    private montarRegistro(gravacao: GravacaoFeita, ficha: AgenteFichaDto): FichaRecuperadaDto {
        const registro = gravacao.registro;
        const fichaRecuperadaDto: FichaRecuperadaDto = {
            id: registro.id,
            campanhaId: gravacao.campanhaId,
            usuarioId: registro.usuarioId,
            nome: ficha.nome,
            cor: ficha.cor,
            imagemUrl: registro.imagemUrl,
            imagemFoco: registro.imagemFoco,
            oculta: registro.oculta,
            tipo: registro.tipo,
            motor: registro.motor,
            dados: separarDados(ficha) as never,
        };

        return fichaRecuperadaDto;
    }

    private resumirCombate(registro: FichaRecuperadaDto): string {
        const motor = obterMotor(TipoMotorEnum.V5);
        const mostrado = [registro.nome, registro.cor, motor.resumirAgenteEmCombate?.(registro.dados)];
        const resumo = JSON.stringify(mostrado);

        return resumo;
    }

    private aplicarMudancasFicha(ficha: AgenteFichaDto, mudancas: readonly MudancaDto[]): AgenteFichaDto {
        try {
            const alterada = aplicarMudancas(ficha, mudancas);
            return alterada;
        } catch (erro: unknown) {
            if (erro instanceof MudancaInvalidaErro) throw new BusinessException(erro.message);
            throw erro;
        }
    }

    // ── O que as respostas montam ───────────────────────────────────────

    private async montarRevisoes(
        dto: FichaAgenteRevisoesListarDto,
        atual: RevisaoAtual,
    ): Promise<FichaAgenteRevisoesDto> {
        const agente = montarAgente(atual.ficha);
        const resumo = resumirAgente(agente);

        // Uma tela à frente da ficha tem uma cópia que não existe: ela abre de novo.
        let revisoes: FichaAgenteRevisaoDto[] | null = null;
        if (dto.depoisDe <= atual.revisao && atual.revisao - dto.depoisDe <= MAXIMO_REVISOES) {
            const fichaMudancasInternoListarDto: FichaMudancasInternoListarDto = {
                fichaId: dto.id,
                depoisDe: dto.depoisDe,
                ate: atual.revisao,
                limite: MAXIMO_REVISOES,
            };

            const mudancas = await this.fichaMudancaRepository.listarMudancas(fichaMudancasInternoListarDto);
            revisoes = this.montarHistorico(mudancas);
        }

        const fichaAgenteRevisoesDto: FichaAgenteRevisoesDto = {
            id: dto.id,
            revisao: atual.revisao,
            resumo: resumo,
            revisoes: revisoes,
        };

        return fichaAgenteRevisoesDto;
    }

    private montarHistorico(mudancas: readonly FichaMudancaInternoResumoDto[]): FichaAgenteRevisaoDto[] {
        const historico: FichaAgenteRevisaoDto[] = [];
        for (const mudanca of mudancas) {
            const revisao = this.montarRevisao(mudanca);
            historico.push(revisao);
        }

        return historico;
    }

    private montarRevisao(mudanca: FichaMudancaInternoResumoDto): FichaAgenteRevisaoDto {
        const fichaAgenteRevisaoDto: FichaAgenteRevisaoDto = {
            revisao: mudanca.revisao,
            revisaoBase: mudanca.revisaoBase,
            codigo: mudanca.codigo,
            autorId: mudanca.autorId,
            autorNome: mudanca.autorNome ?? "",
            data: mudanca.data.toISOString(),
            mudancas: mudanca.mudancas,
            revisaoRestaurada: mudanca.revisaoRestaurada ?? undefined,
        };

        return fichaAgenteRevisaoDto;
    }

    private montarRecuperada(aberta: FichaAberta): FichaAgenteRecuperadaDto {
        const agente = montarAgente(aberta.ficha);
        const fichaAgenteRecuperadaDto: FichaAgenteRecuperadaDto = {
            id: aberta.registro.id,
            usuarioId: aberta.registro.usuarioId,
            campanhaId: aberta.registro.campanhaId,
            imagemUrl: aberta.registro.imagemUrl,
            podeEditar: aberta.podeEditar,
            revisao: aberta.revisao,
            copiaDe: aberta.copiaDe,
            resumo: resumirAgente(agente),
            ficha: aberta.podeEditar ? aberta.ficha : ocultarPrivado(aberta.ficha),
        };

        return fichaAgenteRecuperadaDto;
    }

    private async montarAssinatura(usuarioAtivo: JwtPayload): Promise<Assinatura> {
        // O nome de quem muda, como está hoje.
        const usuarioRecuperarDto: UsuarioRecuperarDto = {
            id: usuarioAtivo.sub,
        };

        const usuario = await this.usuarioRepository.recuperar(usuarioRecuperarDto);
        if (!usuario) throw new ResourceNotFoundException(NOME_USUARIO);

        const assinatura: Assinatura = {
            autorId: usuarioAtivo.sub,
            autorNome: usuario.nome,
            data: new Date().toISOString(),
        };

        return assinatura;
    }

    // ── Validações ──────────────────────────────────────────────────────

    /** A ficha, com a permissão conferida e a versão certa. */
    private async abrirRegistro(dto: FichaRecuperarDto, usuarioAtivo: JwtPayload): Promise<RegistroAberto> {
        // O que a pessoa alcança.
        const fichaRecuperarDto: FichaRecuperarDto = {
            id: dto.id,
        };

        const comPermissao = await this.fichaService.recuperarFichaComPermissao(fichaRecuperarDto, usuarioAtivo);
        // Só ficha de agente 5.0.0.
        const ficha = comPermissao.ficha;
        if (ficha.motor !== TipoMotorEnum.V5 || ficha.tipo !== TipoFichaEnum.JOGADOR) {
            throw new BusinessException(MENSAGEM_FICHA_DE_OUTRA_VERSAO);
        }
        validarMotorDaFicha(ficha);

        const aberto: RegistroAberto = {
            registro: ficha,
            podeEditar: comPermissao.podeEditar,
        };

        return aberto;
    }

    private async abrirParaEditar(dto: FichaRecuperarDto, usuarioAtivo: JwtPayload): Promise<FichaRecuperadaDto> {
        // Quem só visualiza não passa.
        const aberto = await this.abrirRegistro(dto, usuarioAtivo);
        if (!aberto.podeEditar) throw new UnauthorizedAccessException();

        const registro = aberto.registro;

        return registro;
    }

    private lerGravada(gravada: FichaAgenteInternoRecuperadaDto): AgenteFichaDto {
        const ficha = lerFicha(gravada.nome, gravada.cor, gravada.dados);

        return ficha;
    }

    private exigirFicha(ficha: FichaAgenteInternoRecuperadaDto | null): FichaAgenteInternoRecuperadaDto {
        if (!ficha) throw new ResourceNotFoundException(NOME_FICHA);

        return ficha;
    }
}
