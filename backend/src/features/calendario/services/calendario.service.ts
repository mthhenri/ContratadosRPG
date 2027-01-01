import { Injectable } from "@nestjs/common";
import type {
    CalendarioAlteradoDto,
    CalendarioAlvoInternoRecuperarDto,
    CalendarioAnexoCriadoDto,
    CalendarioAnexoCriarDto,
    CalendarioAnexoDto,
    CalendarioAnexoExcluirDto,
    CalendarioAnexoInternoContarDto,
    CalendarioAnexoInternoCriarDto,
    CalendarioAnexoInternoExistirDto,
    CalendarioAnexoInternoListarDto,
    CalendarioAnexoInternoPaginaDto,
    CalendarioAnexoInternoRecuperarDto,
    CalendarioAnexoValidarDto,
    CalendarioEventoDto,
    CalendarioEventoInternoListarDto,
    CalendarioEventoInternoRecuperarDto,
    CalendarioHojeAlteradoDto,
    CalendarioHojeAlterarDto,
    CalendarioHojeInternoAlterarDto,
    CalendarioHojeInternoRecuperarDto,
    CalendarioJanelaValidarDto,
    CalendarioMembroRecuperarDto,
    CalendarioPaginaInternoAnunciarDto,
    CalendarioRecuperadoDto,
    CalendarioRecuperarDto,
} from "@contratados-rpg/shared/dtos/calendario";
import type { CampanhaMembroInternoRecuperarDto } from "@contratados-rpg/shared/dtos/campanha";
import { TipoCalendarioAnexoEnum } from "@contratados-rpg/shared/enums";
import {
    CALENDARIO_ANEXOS_MAXIMO_POR_LUGAR,
    CALENDARIO_JANELA_MAXIMA_DIAS,
    duracaoCalendarioDias,
    validarCalendarioData,
    validarCalendarioIntervalo,
} from "@contratados-rpg/shared/validators";
import {
    BusinessException, ResourceNotFoundException, UnauthorizedAccessException,
} from "../../../core/exceptions";
import { CampanhaGateway } from "../../../core/gateway/campanha.gateway";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { CampanhaRepository } from "../../campanha/repositories/campanha.repository";
import {
    type ContextoCalendario, ehMestre, podeAbrirAlvo, podeEditarEvento, podeEscrever, projetarAnexo,
} from "../calendario-visibilidade";
import { CalendarioAnexoRepository } from "../repositories/calendario-anexo.repository";
import { CalendarioEventoRepository } from "../repositories/calendario-evento.repository";

/** Como cada recusa de "não encontrado" chama o que não achou. */
const NOME_ACONTECIMENTO = "Acontecimento";
const NOME_ANEXO = "Anexo";
const NOME_DOCUMENTO = "Documento";
const NOME_PAGINA = "Página do caderno";

/**
 * O calendário do mundo do jogo: a leitura, o "hoje" e os anexos. Permissão e visibilidade valem para REST e
 * socket: o mestre mexe em tudo, o jogador só no que é seu e o espectador só lê. Acontecimento oculto e os anexos
 * dele nunca chegam a quem não é mestre, nem como "existe algo aqui". Os acontecimentos são da
 * `CalendarioEventoService`.
 */
@Injectable()
export class CalendarioService {
    constructor(
        private readonly calendarioEventoRepository: CalendarioEventoRepository,
        private readonly calendarioAnexoRepository: CalendarioAnexoRepository,
        private readonly campanhaRepository: CampanhaRepository,
        private readonly campanhaGateway: CampanhaGateway,
    ) {}

    // ── Leitura ─────────────────────────────────────────────────────────

    async recuperarCalendario(
        dto: CalendarioRecuperarDto, usuarioAtivo: JwtPayload,
    ): Promise<CalendarioRecuperadoDto> {
        // Quem pede é da campanha.
        const calendarioMembroRecuperarDto: CalendarioMembroRecuperarDto = {
            campanhaId: dto.campanhaId,
        };

        const membro = await this.recuperarMembro(calendarioMembroRecuperarDto, usuarioAtivo);

        // A janela pedida é um período válido e curto.
        const calendarioJanelaValidarDto: CalendarioJanelaValidarDto = {
            inicioData: dto.inicioData,
            fimData: dto.fimData,
        };

        this.validarJanela(calendarioJanelaValidarDto);

        // O "hoje" do jogo e os acontecimentos que este papel vê, buscados juntos.
        const calendarioHojeInternoRecuperarDto: CalendarioHojeInternoRecuperarDto = {
            campanhaId: dto.campanhaId,
        };

        const calendarioEventoInternoListarDto: CalendarioEventoInternoListarDto = {
            campanhaId: dto.campanhaId,
            inicioData: dto.inicioData,
            fimData: dto.fimData,
            incluiOcultos: ehMestre(membro),
        };

        const leituraHoje = this.campanhaRepository.recuperarCalendarioHoje(calendarioHojeInternoRecuperarDto);
        const leituraEventos = this.calendarioEventoRepository.listar(calendarioEventoInternoListarDto);
        const [hojeData, eventosGravados] = await Promise.all([leituraHoje, leituraEventos]);

        // Só os acontecimentos já filtrados entram: o anexo de um oculto nunca é lido para quem não o vê.
        const eventoIds: number[] = [];
        for (const evento of eventosGravados) eventoIds.push(evento.id);

        const calendarioAnexoInternoListarDto: CalendarioAnexoInternoListarDto = {
            campanhaId: dto.campanhaId,
            eventoIds: eventoIds,
            inicioData: dto.inicioData,
            fimData: dto.fimData,
        };

        const anexosGravados = await this.calendarioAnexoRepository.listarAnexos(calendarioAnexoInternoListarDto);

        // Cada anexo no recorte de quem pede, e os que estão presos a um dia.
        const anexos: CalendarioAnexoDto[] = [];
        const anexosDoDia: CalendarioAnexoDto[] = [];
        for (const gravado of anexosGravados) {
            const anexo = projetarAnexo(gravado, membro);
            anexos.push(anexo);
            if (anexo.anexoData !== null) anexosDoDia.push(anexo);
        }

        // Cada acontecimento com os anexos dele.
        const eventos: CalendarioEventoDto[] = [];
        for (const evento of eventosGravados) {
            const anexosEvento: CalendarioAnexoDto[] = [];
            for (const anexo of anexos) {
                if (anexo.eventoId === evento.id) anexosEvento.push(anexo);
            }

            const calendarioEventoDto: CalendarioEventoDto = {
                id: evento.id,
                campanhaId: evento.campanhaId,
                usuarioAutorId: evento.usuarioAutorId,
                titulo: evento.titulo,
                descricao: evento.descricao,
                inicioData: evento.inicioData,
                fimData: evento.fimData,
                cor: evento.cor,
                oculto: evento.oculto,
                editavel: podeEditarEvento(membro, evento),
                anexos: anexosEvento,
            };

            eventos.push(calendarioEventoDto);
        }

        const calendarioRecuperadoDto: CalendarioRecuperadoDto = {
            campanhaId: dto.campanhaId,
            hojeData: hojeData,
            inicioData: dto.inicioData,
            fimData: dto.fimData,
            eventos: eventos,
            anexosDoDia: anexosDoDia,
            podeAlterarHoje: ehMestre(membro),
            podeCriar: podeEscrever(membro),
        };

        return calendarioRecuperadoDto;
    }

    // ── Hoje ────────────────────────────────────────────────────────────

    async alterarHoje(dto: CalendarioHojeAlterarDto, usuarioAtivo: JwtPayload): Promise<CalendarioHojeAlteradoDto> {
        // Só o Mestre muda o "hoje".
        const calendarioMembroRecuperarDto: CalendarioMembroRecuperarDto = {
            campanhaId: dto.campanhaId,
        };

        const membro = await this.recuperarMembro(calendarioMembroRecuperarDto, usuarioAtivo);
        if (!ehMestre(membro)) {
            throw new UnauthorizedAccessException("Só o mestre muda o dia de hoje no jogo");
        }

        // Vazio limpa; o resto tem de ser uma data.
        if (dto.hojeData !== null && !validarCalendarioData(dto.hojeData)) {
            throw new BusinessException("Data de hoje inválida");
        }

        // A gravação.
        const calendarioHojeInternoAlterarDto: CalendarioHojeInternoAlterarDto = {
            campanhaId: dto.campanhaId,
            hojeData: dto.hojeData,
        };

        await this.campanhaRepository.alterarCalendarioHoje(calendarioHojeInternoAlterarDto);

        // A mesa inteira vê o "hoje".
        const calendarioAlteradoDto: CalendarioAlteradoDto = {
            campanhaId: dto.campanhaId,
        };

        this.emitir(calendarioAlteradoDto, true);

        const calendarioHojeAlteradoDto: CalendarioHojeAlteradoDto = {
            campanhaId: dto.campanhaId,
            hojeData: dto.hojeData,
        };

        return calendarioHojeAlteradoDto;
    }

    // ── Anexos ──────────────────────────────────────────────────────────

    async criarAnexo(dto: CalendarioAnexoCriarDto, usuarioAtivo: JwtPayload): Promise<CalendarioAnexoCriadoDto> {
        // Quem pede é da campanha e pode escrever.
        const calendarioMembroRecuperarDto: CalendarioMembroRecuperarDto = {
            campanhaId: dto.campanhaId,
        };

        const membro = await this.recuperarMembro(calendarioMembroRecuperarDto, usuarioAtivo);
        this.exigirEscrita(membro);

        // O que não veio é vazio, e o pedido tem de dizer um lugar e um alvo.
        const calendarioAnexoValidarDto: CalendarioAnexoValidarDto = {
            tipo: dto.tipo,
            eventoId: dto.eventoId ?? null,
            anexoData: dto.anexoData ?? null,
            documentoId: dto.documentoId ?? null,
            paginaCadernoId: dto.paginaCadernoId ?? null,
        };

        this.validarFormaDoAnexo(calendarioAnexoValidarDto);

        const { tipo, eventoId, anexoData, documentoId, paginaCadernoId } = calendarioAnexoValidarDto;

        // O lugar: um acontecimento que quem anexa vê, ou um dia válido.
        let eventoOculto = false;
        if (eventoId !== null) {
            const calendarioEventoInternoRecuperarDto: CalendarioEventoInternoRecuperarDto = {
                id: eventoId,
            };

            const evento = await this.calendarioEventoRepository.recuperar(calendarioEventoInternoRecuperarDto);
            if (!evento || evento.campanhaId !== dto.campanhaId || (evento.oculto && !ehMestre(membro))) {
                throw new ResourceNotFoundException(NOME_ACONTECIMENTO);
            }
            eventoOculto = evento.oculto;
        } else if (anexoData === null || !validarCalendarioData(anexoData)) {
            throw new BusinessException("Dia do anexo inválido");
        }

        // O alvo: só se anexa o que se pode abrir; o resto responde como inexistente.
        const calendarioAlvoInternoRecuperarDto: CalendarioAlvoInternoRecuperarDto = {
            campanhaId: dto.campanhaId,
            documentoId: documentoId,
            paginaCadernoId: paginaCadernoId,
        };

        const alvo = await this.calendarioAnexoRepository.recuperarAlvo(calendarioAlvoInternoRecuperarDto);
        if (!alvo || !podeAbrirAlvo(membro, alvo)) {
            const nomeAlvo = tipo === TipoCalendarioAnexoEnum.DOCUMENTO ? NOME_DOCUMENTO : NOME_PAGINA;
            throw new ResourceNotFoundException(nomeAlvo);
        }

        // O mesmo item não se anexa duas vezes no mesmo lugar.
        const calendarioAnexoInternoExistirDto: CalendarioAnexoInternoExistirDto = {
            campanhaId: dto.campanhaId,
            eventoId: eventoId,
            anexoData: anexoData,
            documentoId: documentoId,
            paginaCadernoId: paginaCadernoId,
        };

        const repetido = await this.calendarioAnexoRepository.existeAnexoDoLugar(calendarioAnexoInternoExistirDto);
        if (repetido) throw new BusinessException("Este item já está atrelado aqui");

        // Cada lugar tem um teto de anexos.
        const calendarioAnexoInternoContarDto: CalendarioAnexoInternoContarDto = {
            campanhaId: dto.campanhaId,
            eventoId: eventoId,
            anexoData: anexoData,
        };

        const total = await this.calendarioAnexoRepository.contarAnexosDoLugar(calendarioAnexoInternoContarDto);
        if (total >= CALENDARIO_ANEXOS_MAXIMO_POR_LUGAR) {
            throw new BusinessException(
                `Cada dia ou acontecimento aceita no máximo ${CALENDARIO_ANEXOS_MAXIMO_POR_LUGAR} anexos`,
            );
        }

        // A gravação.
        const calendarioAnexoInternoCriarDto: CalendarioAnexoInternoCriarDto = {
            campanhaId: dto.campanhaId,
            usuarioAutorId: usuarioAtivo.sub,
            tipo: tipo,
            eventoId: eventoId,
            anexoData: anexoData,
            documentoId: documentoId,
            paginaCadernoId: paginaCadernoId,
        };

        const id = await this.calendarioAnexoRepository.criarAnexo(calendarioAnexoInternoCriarDto);

        // O anexo de um acontecimento oculto só avisa o mestre.
        const calendarioAlteradoDto: CalendarioAlteradoDto = {
            campanhaId: dto.campanhaId,
        };

        this.emitir(calendarioAlteradoDto, !eventoOculto);

        const calendarioAnexoCriadoDto: CalendarioAnexoCriadoDto = {
            id: id,
            campanhaId: dto.campanhaId,
        };

        return calendarioAnexoCriadoDto;
    }

    async excluirAnexo(dto: CalendarioAnexoExcluirDto, usuarioAtivo: JwtPayload): Promise<void> {
        // O anexo tem de existir.
        const calendarioAnexoInternoRecuperarDto: CalendarioAnexoInternoRecuperarDto = {
            id: dto.id,
        };

        const anexo = await this.calendarioAnexoRepository.recuperarAnexo(calendarioAnexoInternoRecuperarDto);
        if (!anexo) throw new ResourceNotFoundException(NOME_ANEXO);

        // Quem pede é da campanha e pode escrever.
        const calendarioMembroRecuperarDto: CalendarioMembroRecuperarDto = {
            campanhaId: anexo.campanhaId,
        };

        const membro = await this.recuperarMembro(calendarioMembroRecuperarDto, usuarioAtivo);
        this.exigirEscrita(membro);

        // O anexo de um acontecimento oculto não existe para quem não é Mestre.
        let eventoOculto = false;
        if (anexo.eventoId !== null) {
            const calendarioEventoInternoRecuperarDto: CalendarioEventoInternoRecuperarDto = {
                id: anexo.eventoId,
            };

            const evento = await this.calendarioEventoRepository.recuperar(calendarioEventoInternoRecuperarDto);
            eventoOculto = evento?.oculto ?? false;
            if (eventoOculto && !ehMestre(membro)) throw new ResourceNotFoundException(NOME_ANEXO);
        }

        // Só quem anexou ou o Mestre.
        if (!ehMestre(membro) && anexo.usuarioAutorId !== usuarioAtivo.sub) {
            throw new UnauthorizedAccessException("Só o autor do anexo ou o mestre o remove");
        }

        await this.calendarioAnexoRepository.excluirAnexo(dto);

        const calendarioAlteradoDto: CalendarioAlteradoDto = {
            campanhaId: anexo.campanhaId,
        };

        this.emitir(calendarioAlteradoDto, !eventoOculto);
    }

    /**
     * Chamada pelo Caderno quando uma página muda de privacidade ou é apagada: o que um anexo dela mostra muda
     * para a mesa. Só avisa se há anexo ativo, e o de acontecimento oculto avisa só o mestre.
     */
    async anunciarMudancaDePagina(dto: CalendarioPaginaInternoAnunciarDto): Promise<void> {
        // Onde os anexos desta página aparecem.
        const calendarioAnexoInternoPaginaDto: CalendarioAnexoInternoPaginaDto = {
            paginaCadernoId: dto.paginaCadernoId,
        };

        const onde = await this.calendarioAnexoRepository.recuperarVisibilidadeDaPagina(
            calendarioAnexoInternoPaginaDto,
        );

        // Sem anexo, ninguém precisa saber.
        const calendarioAlteradoDto: CalendarioAlteradoDto = {
            campanhaId: dto.campanhaId,
        };

        if (onde.publico) this.emitir(calendarioAlteradoDto, true);
        else if (onde.oculto) this.emitir(calendarioAlteradoDto, false);
    }

    // ── Validações ──────────────────────────────────────────────────────

    /** Só quem é da campanha chega ao calendário dela. */
    async recuperarMembro(dto: CalendarioMembroRecuperarDto, usuarioAtivo: JwtPayload): Promise<ContextoCalendario> {
        // A participação de quem pede.
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        const membro = await this.campanhaRepository.recuperarMembro(campanhaMembroInternoRecuperarDto);
        if (!membro) throw new UnauthorizedAccessException();

        const contexto: ContextoCalendario = {
            usuarioId: usuarioAtivo.sub,
            papel: membro.papel,
        };

        return contexto;
    }

    private exigirEscrita(contexto: ContextoCalendario): void {
        if (!podeEscrever(contexto)) {
            throw new UnauthorizedAccessException("O espectador só lê o calendário");
        }
    }

    private validarFormaDoAnexo(dto: CalendarioAnexoValidarDto): void {
        // Um lugar só: o dia ou o acontecimento.
        if ((dto.eventoId !== null) === (dto.anexoData !== null)) {
            throw new BusinessException("Atrele a um dia ou a um acontecimento, não aos dois");
        }

        // Um alvo só, e do tipo que o pedido diz.
        const ehDocumento = dto.tipo === TipoCalendarioAnexoEnum.DOCUMENTO;
        const ehPagina = dto.tipo === TipoCalendarioAnexoEnum.PAGINA_CADERNO;
        if (
            (!ehDocumento && !ehPagina) ||
            (ehDocumento && (dto.documentoId === null || dto.paginaCadernoId !== null)) ||
            (ehPagina && (dto.paginaCadernoId === null || dto.documentoId !== null))
        ) {
            throw new BusinessException("O alvo do anexo não confere com o tipo");
        }
    }

    private validarJanela(dto: CalendarioJanelaValidarDto): void {
        // As duas datas vieram.
        if (typeof dto.inicioData !== "string" || typeof dto.fimData !== "string") {
            throw new BusinessException("Janela do calendário inválida");
        }

        // O período é válido e não passa do máximo.
        const motivo = validarCalendarioIntervalo(dto.inicioData, dto.fimData);
        const dias = motivo ? 0 : duracaoCalendarioDias(dto.inicioData, dto.fimData);
        if (motivo || dias > CALENDARIO_JANELA_MAXIMA_DIAS) {
            throw new BusinessException("Janela do calendário inválida");
        }
    }

    private emitir(dto: CalendarioAlteradoDto, visivelMesa: boolean): void {
        this.campanhaGateway.emitirCalendarioAlterado(dto, visivelMesa);
    }
}
