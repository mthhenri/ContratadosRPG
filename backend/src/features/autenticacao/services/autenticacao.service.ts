import { Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import type {
  UsuarioAdministrativoCriarDto,
  UsuarioAutenticadoDto,
  UsuarioAutenticarDto,
  UsuarioCriadoDto,
  UsuarioCriarDto,
  UsuarioLoginRecuperarDto,
  UsuarioInternoRecuperadoDto,
} from '@contratados-rpg/shared/dtos/usuario';
import { TipoUsuarioEnum } from '@contratados-rpg/shared/enums';
import { BusinessException } from '../../../core/exceptions';
import { UsuarioRepository } from '../../usuario/repositories/usuario.repository';
import { UsuarioService } from '../../usuario/services/usuario.service';
import { SessionTokenService } from '../../../core/session/session-token.service';

/**
 * Regras de autenticação (SYSTEM.SPEC §12): registro com senha encriptada (bcrypt),
 * validação de duplicidade de login e login com emissão de JWT. Toda a inteligência vive
 * aqui — a controller apenas repassa (proibição #2). As queries de usuário vêm do
 * `UsuarioRepository` (módulo dono — proibição #23).
 */
@Injectable()
export class AutenticacaoService {
  constructor(
    private readonly usuarioRepository: UsuarioRepository,
    private readonly usuarioService: UsuarioService,
    private readonly sessionTokenService: SessionTokenService,
  ) {}

  /**
   * Registra um novo usuário: recusa login duplicado, encripta a senha com bcrypt e
   * persiste. Retorna os dados públicos do usuário criado — **sem** a senha.
   */
  async registrar(dto: UsuarioCriarDto): Promise<UsuarioCriadoDto> {
    // Quem se registra sozinho entra como conta normal: o tipo vai por cima do que veio.
    const usuarioAdministrativoCriarDto: UsuarioAdministrativoCriarDto = {
      login: dto.login,
      senha: dto.senha,
      nome: dto.nome,
      tipo: TipoUsuarioEnum.NORMAL,
    };

    return this.usuarioService.criar(usuarioAdministrativoCriarDto, null);
  }

  /**
   * Autentica um usuário pelo login e senha e retorna um JWT + os dados básicos. Login
   * inexistente e senha incorreta produzem a **mesma** mensagem (não revela qual falhou).
   */
  async autenticar(dto: UsuarioAutenticarDto): Promise<UsuarioAutenticadoDto> {
    const usuarioLoginRecuperarDto: UsuarioLoginRecuperarDto = {
      login: dto.login,
    };

    const usuarioEncontrado =
      await this.usuarioRepository.recuperar<UsuarioInternoRecuperadoDto>(usuarioLoginRecuperarDto);
    const senhaConfere =
      usuarioEncontrado !== null && (await bcrypt.compare(dto.senha, usuarioEncontrado.senha));
    if (!usuarioEncontrado || !senhaConfere) {
      throw new BusinessException('Login ou senha inválidos');
    }

    return this.sessionTokenService.emitirSessao(usuarioEncontrado);
  }
}
