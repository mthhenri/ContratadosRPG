import { Injectable } from "@nestjs/common";
import type {
    CalendarioEventoAlterarDto,
    CalendarioEventoCriarDto,
    CalendarioEventoExcluirDto,
    CalendarioEventoInternoRecuperadoDto,
    CalendarioEventoOcultoAlterarDto,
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
import { CampanhaRepository } from "../../campanha/repositories/campanha.repository";
import { CalendarioAnexoRepository } from "../repositories/calendario-anexo.repository";
import type { CALENDARIO_EVENTO } from "../entities/calendario-evento.entidade";
import { CalendarioEventoRepository } from "../repositories/calendario-evento.repository";
import { type ContextoCalendario, ehMestre, podeEscrever } from "../calendario-visibilidade";

@Injectable()
export class CalendarioEventoService extends GenericService<typeof CALENDARIO_EVENTO> {
    constructor(
        calendarioEventoRepository: CalendarioEventoRepository,
        private readonly calendarioAnexoRepository: CalendarioAnexoRepository,
        private readonly campanhaRepository: CampanhaRepository,
        private readonly campanhaGateway: CampanhaGateway,
    ) {
        super(calendarioEventoRepository);
    }

    // ── Regras de negócio ───────────────────────────────────────────────

    protected override async listarCustom(dto: CalendarioRecuperarDto, usuarioAtivo: JwtPayload) {
        const membro = await this.recuperarMembro(dto, usuarioAtivo);
        return { ...dto, incluiOcultos: ehMestre(membro) };
    }

    /** Para quem não é Mestre, um acontecimento oculto não existe. */
    protected override async recuperarCustom(
        evento: CalendarioEventoInternoRecuperadoDto, usuarioAtivo: JwtPayload,
    ) {
        const membro = await this.recuperarMembro(evento, usuarioAtivo);
        if (evento.oculto && !ehMestre(membro)) throw new ResourceNotFoundException("Acontecimento");
    }

    protected override async criarCustom(dto: CalendarioEventoCriarDto, usuarioAtivo: JwtPayload) {
        const membro = await this.recuperarMembro(dto, usuarioAtivo);
        if (!podeEscrever(membro)) {
            throw new UnauthorizedAccessException("O espectador só lê o calendário");
        }
        if (dto.oculto && !ehMestre(membro)) {
            throw new UnauthorizedAccessException("Só o mestre oculta um acontecimento");
        }
        return { ...dto, ...this.validarTexto(dto), usuarioAutorId: usuarioAtivo.sub };
    }

    /** O DTO de ocultar só o Mestre usa. O outro, o Mestre e quem criou. */
    protected override async alterarCustom(
        dto: CalendarioEventoAlterarDto | CalendarioEventoOcultoAlterarDto,
        evento: CalendarioEventoInternoRecuperadoDto,
        usuarioAtivo: JwtPayload,
    ) {
        if ("oculto" in dto) {
            const membro = await this.recuperarMembro(evento, usuarioAtivo);
            if (ehMestre(membro)) return dto;
            throw new UnauthorizedAccessException("Só o mestre oculta ou revela um acontecimento");
        }
        await this.validarAutor(evento, usuarioAtivo);
        return { ...dto, ...this.validarTexto(dto) };
    }

    /** Os anexos saem junto com o acontecimento. */
    protected override async excluirCustom(
        dto: CalendarioEventoExcluirDto,
        evento: CalendarioEventoInternoRecuperadoDto,
        usuarioAtivo: JwtPayload,
    ) {
        await this.validarAutor(evento, usuarioAtivo);
        await this.calendarioAnexoRepository.excluirAnexosDoEvento({ eventoId: dto.id });
    }

    // ── Avisos em tempo real ────────────────────────────────────────────

    protected override criarConcluido(evento: CalendarioEventoInternoRecuperadoDto) {
        this.avisarMesa(evento, !evento.oculto);
    }

    /** Ocultar e revelar mudam o que a mesa vê, por isso basta um dos dois lados ser visível. */
    protected override alterarConcluido(
        evento: CalendarioEventoInternoRecuperadoDto, antes: CalendarioEventoInternoRecuperadoDto,
    ) {
        this.avisarMesa(evento, !evento.oculto || !antes.oculto);
    }

    protected override excluirConcluido(evento: CalendarioEventoInternoRecuperadoDto) {
        this.avisarMesa(evento, !evento.oculto);
    }

    private avisarMesa(
        { campanhaId }: CalendarioEventoInternoRecuperadoDto, visivelMesa: boolean,
    ): void {
        this.campanhaGateway.emitirCalendarioAlterado({ campanhaId }, visivelMesa);
    }

    // ── Validações ──────────────────────────────────────────────────────

    /** Só quem é da campanha chega ao calendário dela. */
    private async recuperarMembro(
        { campanhaId }: { readonly campanhaId: number }, usuarioAtivo: JwtPayload,
    ): Promise<ContextoCalendario> {
        const usuarioId = usuarioAtivo.sub;
        const membro = await this.campanhaRepository.recuperarMembro({ campanhaId, usuarioId });
        if (!membro) throw new UnauthorizedAccessException();
        return { usuarioId, papel: membro.papel };
    }

    private async validarAutor(
        evento: CalendarioEventoInternoRecuperadoDto, usuarioAtivo: JwtPayload,
    ): Promise<void> {
        const membro = await this.recuperarMembro(evento, usuarioAtivo);
        const autor = podeEscrever(membro) && evento.usuarioAutorId === membro.usuarioId;
        if (!ehMestre(membro) && !autor) {
            throw new UnauthorizedAccessException("Só o autor do acontecimento ou o mestre o altera");
        }
    }

    /** Confere os textos, o período e a cor, e devolve os três do jeito que se grava. */
    private validarTexto(dto: CalendarioEventoCriarDto | CalendarioEventoAlterarDto) {
        const titulo = dto.titulo.trim();
        if (titulo.length < 1 || titulo.length > CALENDARIO_TITULO_MAXIMO) {
            throw new BusinessException(`O título tem de 1 a ${CALENDARIO_TITULO_MAXIMO} caracteres`);
        }
        const descricao = dto.descricao?.trim() || null;
        if (descricao && descricao.length > CALENDARIO_DESCRICAO_MAXIMA) {
            throw new BusinessException(
                `A descrição tem no máximo ${CALENDARIO_DESCRICAO_MAXIMA} caracteres`,
            );
        }
        const motivo = validarCalendarioIntervalo(dto.inicioData, dto.fimData);
        if (motivo) throw new BusinessException(motivo);

        const cor = normalizarCalendarioCor(dto.cor);
        if (!cor) throw new BusinessException("Cor inválida: use o formato #rrggbb");
        return { titulo, descricao, cor };
    }
}
