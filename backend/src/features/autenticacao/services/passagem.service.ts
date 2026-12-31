import { createHash, randomBytes } from "node:crypto";
import { Injectable } from "@nestjs/common";
import type {
    UsuarioAutenticadoDto,
    UsuarioPassagemCriadaDto,
    UsuarioPassagemTrocarDto,
} from "@contratados-rpg/shared/dtos/usuario";
import { TipoMotorEnum, type TipoUsuarioEnum } from "@contratados-rpg/shared/enums";
import { BusinessException, UnauthorizedAccessException } from "../../../core/exceptions";
import { MENSAGEM_ACESSO_ANTECIPADO, tipoAlcancaMotor } from "../../../core/motor";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { PassagemRepository } from "../repositories/passagem.repository";
import { SessionTokenService } from "../../../core/session/session-token.service";

/** 256 bits: não há como adivinhar um código no minuto em que ele vale. */
const BYTES_CODIGO = 32;

/** Formato do código emitido: `BYTES_CODIGO` em base64url. */
const FORMATO_CODIGO = /^[\w-]{43}$/;

/**
 * Passagem do site da 4.1.4 para o da 5.0.0 com a conta aberta (m13-04): um código de uso único, que
 * vale 1 minuto, trocado por uma sessão própria do outro site. A sessão nunca viaja no endereço.
 */
@Injectable()
export class PassagemService {
    constructor(
        private readonly passagemRepositorio: PassagemRepository,
        private readonly sessionTokenService: SessionTokenService,
    ) {}

    /** Emite o código para a conta do pedido. O banco recebe só o resumo dele. */
    async criar(usuarioAtivo: JwtPayload): Promise<UsuarioPassagemCriadaDto> {
        this.validarAcesso(usuarioAtivo.tipo);
        const codigo = randomBytes(BYTES_CODIGO).toString("base64url");
        await this.passagemRepositorio.criar({
            usuarioId: usuarioAtivo.sub,
            tokenVersao: usuarioAtivo.tokenVersao,
            codigoHash: this.resumirCodigo(codigo),
        });
        return { codigo };
    }

    /** Gasta o código e abre a sessão. Todo código que não serve recebe a mesma resposta. */
    async trocar(dto?: UsuarioPassagemTrocarDto): Promise<UsuarioAutenticadoDto> {
        const codigo: unknown = dto?.codigo;
        const usuario = typeof codigo === "string" && FORMATO_CODIGO.test(codigo)
            ? await this.passagemRepositorio.consumir({ codigoHash: this.resumirCodigo(codigo) })
            : null;
        if (!usuario) {
            throw new BusinessException("Este link de entrada venceu ou já foi usado");
        }
        this.validarAcesso(usuario.tipo);
        return this.sessionTokenService.emitirSessao(usuario);
    }

    private validarAcesso(tipo: TipoUsuarioEnum): void {
        if (!tipoAlcancaMotor(tipo, TipoMotorEnum.V5)) {
            throw new UnauthorizedAccessException(MENSAGEM_ACESSO_ANTECIPADO);
        }
    }

    private resumirCodigo(codigo: string): string {
        return createHash("sha256").update(codigo).digest("hex");
    }
}
