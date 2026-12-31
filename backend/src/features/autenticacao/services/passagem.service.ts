import { createHash, randomBytes } from "node:crypto";
import { Injectable } from "@nestjs/common";
import type {
    UsuarioAutenticadoDto,
    UsuarioPassagemAcessoValidarDto,
    UsuarioPassagemCriadaDto,
    UsuarioPassagemInternoConsumirDto,
    UsuarioPassagemInternoCriarDto,
    UsuarioPassagemTrocarDto,
} from "@contratados-rpg/shared/dtos/usuario";
import { TipoMotorEnum } from "@contratados-rpg/shared/enums";
import { BusinessException, UnauthorizedAccessException } from "../../../core/exceptions";
import { MENSAGEM_ACESSO_ANTECIPADO, tipoAlcancaMotor } from "../../../core/motor";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { SessionTokenService } from "../../../core/session/session-token.service";
import { PassagemRepository } from "../repositories/passagem.repository";

/** 256 bits: não há como adivinhar um código no minuto em que ele vale. */
const BYTES_CODIGO = 32;

/** Formato do código emitido: `BYTES_CODIGO` em base64url. */
const FORMATO_CODIGO = /^[\w-]{43}$/;

/** A mesma para todo código que não serve. */
const MENSAGEM_PASSAGEM_INVALIDA = "Este link de entrada venceu ou já foi usado";

/**
 * Passagem do site da 4.1.4 para o da 5.0.0 com a conta aberta (m13-04): um código de uso único, que
 * vale 1 minuto, trocado por uma sessão própria do outro site. A sessão nunca viaja no endereço.
 */
@Injectable()
export class PassagemService {
    constructor(
        private readonly passagemRepository: PassagemRepository,
        private readonly sessionTokenService: SessionTokenService,
    ) {}

    /** Emite o código para a conta do pedido. O banco recebe só o resumo dele. */
    async criarPassagem(usuarioAtivo: JwtPayload): Promise<UsuarioPassagemCriadaDto> {
        // Só quem alcança a 5.0.0 pede passagem para lá.
        const usuarioPassagemAcessoValidarDto: UsuarioPassagemAcessoValidarDto = {
            tipo: usuarioAtivo.tipo,
        };

        this.validarAcesso(usuarioPassagemAcessoValidarDto);

        // O código, que só existe nesta resposta.
        const bytes = randomBytes(BYTES_CODIGO);
        const codigo = bytes.toString("base64url");

        // O banco guarda o resumo.
        const usuarioPassagemInternoCriarDto: UsuarioPassagemInternoCriarDto = {
            usuarioId: usuarioAtivo.sub,
            tokenVersao: usuarioAtivo.tokenVersao,
            codigoHash: this.resumirCodigo(codigo),
        };

        await this.passagemRepository.criarPassagem(usuarioPassagemInternoCriarDto);

        // A resposta.
        const usuarioPassagemCriadaDto: UsuarioPassagemCriadaDto = {
            codigo: codigo,
        };

        return usuarioPassagemCriadaDto;
    }

    /** Gasta o código e abre a sessão. Todo código que não serve recebe a mesma resposta. */
    async trocarPassagem(dto?: UsuarioPassagemTrocarDto): Promise<UsuarioAutenticadoDto> {
        // Código fora do formato nem chega ao banco.
        const codigo: unknown = dto?.codigo;
        if (typeof codigo !== "string" || !FORMATO_CODIGO.test(codigo)) {
            throw new BusinessException(MENSAGEM_PASSAGEM_INVALIDA);
        }

        // A conta do código, que fica gasto.
        const usuarioPassagemInternoConsumirDto: UsuarioPassagemInternoConsumirDto = {
            codigoHash: this.resumirCodigo(codigo),
        };

        const usuario = await this.passagemRepository.consumirPassagem(usuarioPassagemInternoConsumirDto);
        if (!usuario) throw new BusinessException(MENSAGEM_PASSAGEM_INVALIDA);

        // O tipo da conta pode ter mudado desde o pedido.
        const usuarioPassagemAcessoValidarDto: UsuarioPassagemAcessoValidarDto = {
            tipo: usuario.tipo,
        };

        this.validarAcesso(usuarioPassagemAcessoValidarDto);

        // A sessão.
        const sessao = this.sessionTokenService.emitirSessao(usuario);

        return sessao;
    }

    private validarAcesso(dto: UsuarioPassagemAcessoValidarDto): void {
        if (!tipoAlcancaMotor(dto.tipo, TipoMotorEnum.V5)) {
            throw new UnauthorizedAccessException(MENSAGEM_ACESSO_ANTECIPADO);
        }
    }

    private resumirCodigo(codigo: string): string {
        const calculo = createHash("sha256").update(codigo);
        const resumo = calculo.digest("hex");

        return resumo;
    }
}
