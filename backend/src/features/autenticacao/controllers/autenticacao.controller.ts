import { Body, Controller, Post } from '@nestjs/common';
import type {
  UsuarioAutenticadoDto,
  UsuarioAutenticarDto,
  UsuarioCriadoDto,
  UsuarioCriarDto,
  UsuarioPassagemCriadaDto,
  UsuarioPassagemTrocarDto,
} from '@contratados-rpg/shared/dtos/usuario';
import { ActiveUser, Public } from '../../../core/decorators';
import { DocumentarController } from '../../../core/openapi';
import { AutenticacaoService } from '../services/autenticacao.service';
import type { JwtPayload } from '../../../core/session/jwt-payload.interface';
import { PassagemService } from '../services/passagem.service';

/**
 * Endpoints de autenticação — registro, login e passagem entre os sites. Controller burra: só expõe
 * a rota, aplica `@Public()` a quem dispensa JWT (pedir a passagem exige sessão) e repassa
 * à service (proibição #2). A saída é embrulhada em `StandardResponse<T>` pelo interceptor.
 */
@Controller('autenticacao')
@DocumentarController('Autenticação')
export class AutenticacaoController {
  constructor(
    private readonly autenticacaoService: AutenticacaoService,
    private readonly passagemService: PassagemService,
  ) {}

  @Public()
  @Post('registro')
  registrar(@Body() dto: UsuarioCriarDto): Promise<UsuarioCriadoDto> {
    return this.autenticacaoService.registrar(dto);
  }

  @Public()
  @Post('login')
  logar(@Body() dto: UsuarioAutenticarDto): Promise<UsuarioAutenticadoDto> {
    return this.autenticacaoService.autenticar(dto);
  }

  @Post('passagem')
  criarPassagem(@ActiveUser() usuarioAtivo: JwtPayload): Promise<UsuarioPassagemCriadaDto> {
    return this.passagemService.criar(usuarioAtivo);
  }

  @Public()
  @Post('passagem/trocar')
  trocarPassagem(@Body() dto: UsuarioPassagemTrocarDto): Promise<UsuarioAutenticadoDto> {
    return this.passagemService.trocar(dto);
  }
}
