import { Injectable } from "@nestjs/common";
import type {
    CalendarioAlteradoDto,
    CalendarioEventoAnexosInternoExcluirDto,
    CalendarioEventoAlterarDto,
    CalendarioEventoAutorValidarDto,
    CalendarioEventoCriarDto,
    CalendarioEventoExcluirDto,
    CalendarioEventoInternoAlterarDto,
    CalendarioEventoInternoCriarDto,
    CalendarioEventoInternoListarDto,
    CalendarioEventoInternoRecuperadoDto,
    CalendarioEventoInternoRecuperarDto,
    CalendarioEventoOcultoAlteradoDto,
    CalendarioEventoOcultoAlterarDto,
    CalendarioEventoOcultoInternoAlterarDto,
    CalendarioEventoTextoValidadoDto,
    CalendarioEventoTextoValidarDto,
    CalendarioMembroRecuperarDto,
    CalendarioRecuperarDto,
} from "@contratados-rpg/shared/dtos/calendario";
import {
    CALENDARIO_DESCRICAO_MAXIMA,
    CALENDARIO_TITULO_MAXIMO,
    normalizarCalendarioCor,
    validarCalendarioIntervalo,
} from "@contratados-rpg/shared/validators";
import {
    BusinessException, ResourceNotFoundException, UnauthorizedAccessException,
} from "../../../core/exceptions";
import { CampanhaGateway } from "../../../core/gateway/campanha.gateway";
import { GenericService } from "../../../core/generics";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { ehMestre, podeEditarEvento, podeEscrever } from "../calendario-visibilidade";
import type { CALENDARIO_EVENTO } from "../entities/calendario-evento.entidade";
import { CalendarioAnexoRepository } from "../repositories/calendario-anexo.repository";
import { CalendarioEventoRepository } from "../repositories/calendario-evento.repository";
import { CalendarioService } from "./calendario.service";

/** Como a recusa de "não encontrado" chama o acontecimento. */
const NOME_ACONTECIMENTO = "Acontecimento";

/**
 * Os acontecimentos do calendário. Para quem não é Mestre, um acontecimento oculto não existe: responde 404 e
 * o aviso dele só vai à sala do mestre.
 */
@Injectable()
export class CalendarioEventoService extends GenericService<typeof CALENDARIO_EVENTO> {
    constructor(
        private readonly calendarioEventoRepository: CalendarioEventoRepository,
        private readonly calendarioAnexoRepository: CalendarioAnexoRepository,
        private readonly calendarioService: CalendarioService,
        private readonly campanhaGateway: CampanhaGateway,
    ) {
        super(calendarioEventoRepository);
    }

    // ── Regras de negócio ───────────────────────────────────────────────

    /** Quem não é Mestre não recebe os ocultos. */
    protected override async listarCustom(dto: CalendarioRecuperarDto, usuarioAtivo: JwtPayload) {
        // Quem pede é da campanha.
        const calendarioMembroRecuperarDto: CalendarioMembroRecuperarDto = {
            campanhaId: dto.campanhaId,
        };

        const membro = await this.calendarioService.recuperarMembro(calendarioMembroRecuperarDto, usuarioAtivo);

        // O período, no recorte deste papel.
        const calendarioEventoInternoListarDto: CalendarioEventoInternoListarDto = {
            campanhaId: dto.campanhaId,
            inicioData: dto.inicioData,
            fimData: dto.fimData,
            incluiOcultos: ehMestre(membro),
        };

        return calendarioEventoInternoListarDto;
    }

    protected override async recuperarCustom(
        evento: CalendarioEventoInternoRecuperadoDto, usuarioAtivo: JwtPayload,
    ) {
        // Quem pede é da campanha.
        const calendarioMembroRecuperarDto: CalendarioMembroRecuperarDto = {
            campanhaId: evento.campanhaId,
        };

        const membro = await this.calendarioService.recuperarMembro(calendarioMembroRecuperarDto, usuarioAtivo);

        // O oculto só existe para o Mestre.
        if (evento.oculto && !ehMestre(membro)) throw new ResourceNotFoundException(NOME_ACONTECIMENTO);
    }

    protected override async criarCustom(dto: CalendarioEventoCriarDto, usuarioAtivo: JwtPayload) {
        // Quem pede é da campanha.
        const calendarioMembroRecuperarDto: CalendarioMembroRecuperarDto = {
            campanhaId: dto.campanhaId,
        };

        const membro = await this.calendarioService.recuperarMembro(calendarioMembroRecuperarDto, usuarioAtivo);

        // O espectador não escreve, e só o Mestre cria oculto.
        if (!podeEscrever(membro)) {
            throw new UnauthorizedAccessException("O espectador só lê o calendário");
        }
        if (dto.oculto && !ehMestre(membro)) {
            throw new UnauthorizedAccessException("Só o mestre oculta um acontecimento");
        }

        // Os textos, o período e a cor.
        const calendarioEventoTextoValidarDto: CalendarioEventoTextoValidarDto = {
            titulo: dto.titulo,
            descricao: dto.descricao,
            inicioData: dto.inicioData,
            fimData: dto.fimData,
            cor: dto.cor,
        };

        const texto = this.validarTexto(calendarioEventoTextoValidarDto);

        // O acontecimento como vai ser gravado, no nome de quem pede.
        const calendarioEventoInternoCriarDto: CalendarioEventoInternoCriarDto = {
            campanhaId: dto.campanhaId,
            usuarioAutorId: usuarioAtivo.sub,
            titulo: texto.titulo,
            descricao: texto.descricao,
            inicioData: dto.inicioData,
            fimData: texto.fimData,
            cor: texto.cor,
            oculto: dto.oculto,
        };

        return calendarioEventoInternoCriarDto;
    }

    protected override async alterarCustom(
        dto: CalendarioEventoAlterarDto,
        evento: CalendarioEventoInternoRecuperadoDto,
        usuarioAtivo: JwtPayload,
    ) {
        // Só o Mestre e quem criou.
        const calendarioEventoAutorValidarDto: CalendarioEventoAutorValidarDto = {
            campanhaId: evento.campanhaId,
            usuarioAutorId: evento.usuarioAutorId,
        };

        await this.validarAutor(calendarioEventoAutorValidarDto, usuarioAtivo);

        // Os textos, o período e a cor.
        const calendarioEventoTextoValidarDto: CalendarioEventoTextoValidarDto = {
            titulo: dto.titulo,
            descricao: dto.descricao,
            inicioData: dto.inicioData,
            fimData: dto.fimData,
            cor: dto.cor,
        };

        const texto = this.validarTexto(calendarioEventoTextoValidarDto);

        // A alteração como vai ser gravada.
        const calendarioEventoInternoAlterarDto: CalendarioEventoInternoAlterarDto = {
            id: dto.id,
            titulo: texto.titulo,
            descricao: texto.descricao,
            inicioData: dto.inicioData,
            fimData: texto.fimData,
            cor: texto.cor,
        };

        return calendarioEventoInternoAlterarDto;
    }

    protected override async excluirCustom(
        dto: CalendarioEventoExcluirDto,
        evento: CalendarioEventoInternoRecuperadoDto,
        usuarioAtivo: JwtPayload,
    ) {
        // Só o Mestre e quem criou.
        const calendarioEventoAutorValidarDto: CalendarioEventoAutorValidarDto = {
            campanhaId: evento.campanhaId,
            usuarioAutorId: evento.usuarioAutorId,
        };

        await this.validarAutor(calendarioEventoAutorValidarDto, usuarioAtivo);

        // Os anexos saem junto com o acontecimento.
        const calendarioEventoAnexosInternoExcluirDto: CalendarioEventoAnexosInternoExcluirDto = {
            eventoId: dto.id,
        };

        await this.calendarioAnexoRepository.excluirAnexosDoEvento(calendarioEventoAnexosInternoExcluirDto);
    }

    // ── Específicos ─────────────────────────────────────────────────────

    /** Oculta ou revela, só o Mestre. Repetir o que já vale não grava nem avisa a mesa. */
    async alterarOculto(
        dto: CalendarioEventoOcultoAlterarDto, usuarioAtivo: JwtPayload,
    ): Promise<CalendarioEventoOcultoAlteradoDto> {
        // O acontecimento, que para quem não é Mestre não existe se estiver oculto.
        const calendarioEventoInternoRecuperarDto: CalendarioEventoInternoRecuperarDto = {
            id: dto.id,
        };

        const evento = await this.recuperar(calendarioEventoInternoRecuperarDto, usuarioAtivo);

        // Quem não é Mestre não oculta nem revela.
        const calendarioMembroRecuperarDto: CalendarioMembroRecuperarDto = {
            campanhaId: evento.campanhaId,
        };

        const membro = await this.calendarioService.recuperarMembro(calendarioMembroRecuperarDto, usuarioAtivo);
        if (!ehMestre(membro)) {
            throw new UnauthorizedAccessException("Só o mestre oculta ou revela um acontecimento");
        }

        // O pedido diz se oculta ou revela.
        if (typeof dto.oculto !== "boolean") {
            throw new BusinessException("Informe se o acontecimento é oculto (verdadeiro ou falso)");
        }

        // Como o acontecimento fica.
        const calendarioEventoOcultoAlteradoDto: CalendarioEventoOcultoAlteradoDto = {
            id: dto.id,
            campanhaId: evento.campanhaId,
            oculto: dto.oculto,
        };

        // Já está assim: não há o que gravar.
        if (evento.oculto === dto.oculto) return calendarioEventoOcultoAlteradoDto;

        const calendarioEventoOcultoInternoAlterarDto: CalendarioEventoOcultoInternoAlterarDto = {
            id: dto.id,
            oculto: dto.oculto,
        };

        await this.calendarioEventoRepository.alterar(calendarioEventoOcultoInternoAlterarDto);

        // Ocultar e revelar mudam o que a mesa vê: o aviso vai à sala cheia.
        const calendarioAlteradoDto: CalendarioAlteradoDto = {
            campanhaId: evento.campanhaId,
        };

        this.campanhaGateway.emitirCalendarioAlterado(calendarioAlteradoDto, true);

        return calendarioEventoOcultoAlteradoDto;
    }

    // ── Avisos em tempo real ────────────────────────────────────────────

    protected override criarConcluido(evento: CalendarioEventoInternoRecuperadoDto) {
        this.avisarMesa(evento);
    }

    protected override alterarConcluido(evento: CalendarioEventoInternoRecuperadoDto) {
        this.avisarMesa(evento);
    }

    protected override excluirConcluido(evento: CalendarioEventoInternoRecuperadoDto) {
        this.avisarMesa(evento);
    }

    /** O aviso de um acontecimento oculto só chega à sala do mestre. */
    private avisarMesa(evento: CalendarioEventoInternoRecuperadoDto): void {
        const calendarioAlteradoDto: CalendarioAlteradoDto = {
            campanhaId: evento.campanhaId,
        };

        this.campanhaGateway.emitirCalendarioAlterado(calendarioAlteradoDto, !evento.oculto);
    }

    // ── Validações ──────────────────────────────────────────────────────

    private async validarAutor(dto: CalendarioEventoAutorValidarDto, usuarioAtivo: JwtPayload): Promise<void> {
        // Quem pede é da campanha.
        const calendarioMembroRecuperarDto: CalendarioMembroRecuperarDto = {
            campanhaId: dto.campanhaId,
        };

        const membro = await this.calendarioService.recuperarMembro(calendarioMembroRecuperarDto, usuarioAtivo);

        // É o Mestre, ou quem criou.
        if (!podeEditarEvento(membro, dto)) {
            throw new UnauthorizedAccessException("Só o autor do acontecimento ou o mestre o altera");
        }
    }

    /** Confere os textos, o período e a cor, e os devolve do jeito que se gravam. */
    private validarTexto(dto: CalendarioEventoTextoValidarDto): CalendarioEventoTextoValidadoDto {
        // O título, sem os espaços das pontas.
        const titulo = dto.titulo.trim();
        if (titulo.length < 1 || titulo.length > CALENDARIO_TITULO_MAXIMO) {
            throw new BusinessException(`O título tem de 1 a ${CALENDARIO_TITULO_MAXIMO} caracteres`);
        }

        // A descrição vazia é o mesmo que não ter.
        const descricao = dto.descricao?.trim() || null;
        if (descricao && descricao.length > CALENDARIO_DESCRICAO_MAXIMA) {
            throw new BusinessException(`A descrição tem no máximo ${CALENDARIO_DESCRICAO_MAXIMA} caracteres`);
        }

        // O período.
        const fimData = dto.fimData ?? null;
        const motivo = validarCalendarioIntervalo(dto.inicioData, fimData);
        if (motivo) throw new BusinessException(motivo);

        // A cor, em minúsculas.
        const cor = normalizarCalendarioCor(dto.cor);
        if (!cor) throw new BusinessException("Cor inválida: use o formato #rrggbb");

        const calendarioEventoTextoValidadoDto: CalendarioEventoTextoValidadoDto = {
            titulo: titulo,
            descricao: descricao,
            fimData: fimData,
            cor: cor,
        };

        return calendarioEventoTextoValidadoDto;
    }
}
