import type { DirecaoEnum, SituacaoEnum, TipoUsuarioEnum } from '../../enums';
import { PaginatedResult } from '../../interfaces';

/**
 * DTOs do módulo `usuario` — entrada/saída da API de autenticação (registro e login,
 * m2-02) e os DTOs internos service ↔ repository. Seguem a fórmula
 * `Entidade + Complemento? + Verbo + Dto` (CONVENTIONS / skill `dto-conventions`):
 * entrada no infinitivo, saída no particípio, `Interno` marca o que nunca chega ao
 * frontend (carrega o hash da senha).
 *
 * A `senha` **nunca** volta ao cliente: os DTOs de saída pública (`UsuarioCriadoDto`,
 * `UsuarioAutenticadoDto`) não a expõem; só os `*Interno*` a carregam, como hash bcrypt.
 */

/**
 * Entrada de registro (`AutenticacaoService.registrar`). A `senha` chega em claro e é
 * encriptada (bcrypt) na service antes de persistir.
 */
export interface UsuarioCriarDto {
  readonly login: string;
  readonly senha: string;
  readonly nome: string;
}

/** Saída de registro — o usuário criado, **sem** a senha. */
export interface UsuarioCriadoDto {
  readonly id: number;
  readonly login: string;
  readonly nome: string;
}

/** Entrada de login (`AutenticacaoService.autenticar`) — credenciais. */
export interface UsuarioAutenticarDto {
  readonly login: string;
  readonly senha: string;
}

/** Saída de login — o JWT emitido + os dados básicos do usuário, **sem** a senha. */
export interface UsuarioAutenticadoDto {
  readonly token: string;
  readonly id: number;
  readonly login: string;
  readonly nome: string;
  readonly tipo: TipoUsuarioEnum;
}

/** Entrada administrativa de criação de conta, com escolha explícita do tipo. */
export interface UsuarioAdministrativoCriarDto {
  readonly login: string;
  readonly senha: string;
  readonly nome: string;
  readonly tipo: TipoUsuarioEnum;
}

/**
 * Entrada interna do `UsuarioRepository.criarUsuario` — a `senha` já é o **hash bcrypt**
 * (a encriptação acontece na service, nunca no repositório).
 */
export interface UsuarioInternoCriarDto {
  readonly login: string;
  readonly senha: string;
  readonly nome: string;
  readonly tipo: TipoUsuarioEnum;
  readonly tokenVersao: number;
}

/** Entrada interna de busca de usuário pelo `login` (validação de duplicidade e login). */
export interface UsuarioLoginRecuperarDto {
  readonly login: string;
}

/**
 * Saída interna da busca por login — carrega o **hash** da senha para o `bcrypt.compare`
 * da service. `Interno` porque nunca trafega ao frontend.
 */
export interface UsuarioInternoRecuperadoDto {
  readonly id: number;
  readonly login: string;
  readonly senha: string;
  readonly nome: string;
  readonly tipo: TipoUsuarioEnum;
  readonly tokenVersao: number;
}

/** Entrada interna da consulta leve de sessão usada pelo guard global. */
export interface UsuarioSessaoRecuperarDto {
  readonly id: number;
}

/** Estado atual da sessão persistida, consultado a cada requisição autenticada. */
export interface UsuarioSessaoDto {
  readonly tipo: TipoUsuarioEnum;
  readonly tokenVersao: number;
  readonly isDeleted: boolean;
}

/**
 * Entrada de recuperação individual do usuário (m2-03 — perfil self-service). O `id` vem do
 * JWT (`@ActiveUser().sub`), injetado no DTO pela controller — nunca primitivo solto.
 */
export interface UsuarioRecuperarDto {
  readonly id: number;
}

/**
 * Saída do perfil do usuário autenticado (m2-03) — os dados públicos, **sem** a senha.
 */
export interface UsuarioRecuperadoDto {
  readonly id: number;
  readonly login: string;
  readonly nome: string;
  readonly tipo: TipoUsuarioEnum;
}

/**
 * Entrada pública da troca da própria senha (m2-03): a `senhaAtual` (validada por
 * `bcrypt.compare` na service) e a `novaSenha` (encriptada antes de persistir). Complemento
 * `Senha` inteiro antes do verbo (CONVENTIONS / skill `dto-conventions`).
 */
export interface UsuarioSenhaAlterarDto {
  readonly senhaAtual: string;
  readonly novaSenha: string;
}

/** Saída da troca de senha — os dados públicos do usuário, **sem** a senha. */
export interface UsuarioSenhaAlteradaDto {
  readonly id: number;
  readonly login: string;
  readonly nome: string;
}

/**
 * Entrada interna do `UsuarioRepository.alterarSenha` — o `id` do usuário e a `senha` já
 * como **hash bcrypt** (a encriptação acontece na service, nunca no repositório). `Interno`
 * porque carrega o hash e nunca trafega ao frontend.
 */
export interface UsuarioSenhaInternoAlterarDto {
  readonly id: number;
  readonly senha: string;
}

/**
 * Entrada pública da alteração dos dados de perfil do próprio usuário autenticado (m2-11):
 * `nome` e `login`. Complemento `Perfil` inteiro antes do verbo (CONVENTIONS / skill
 * `dto-conventions`). O `id` vem do JWT (`@ActiveUser().sub`), nunca do corpo.
 */
export interface UsuarioPerfilAlterarDto {
  readonly nome: string;
  readonly login: string;
}

/** Saída da alteração de perfil — os dados públicos do usuário, **sem** a senha. */
export interface UsuarioPerfilAlteradoDto {
  readonly id: number;
  readonly login: string;
  readonly nome: string;
}

/**
 * Entrada interna do `UsuarioRepository.alterarPerfil` (m2-11) — o `id` do usuário (do
 * token) e os campos alterados (`nome`, `login`). `Interno` porque o `id` é injetado pela
 * service a partir do JWT, nunca chega no corpo da requisição.
 */
export interface UsuarioPerfilInternoAlterarDto {
  readonly id: number;
  readonly nome: string;
  readonly login: string;
}

/**
 * Entrada da exclusão (soft delete) da própria conta (m2-11). O `id` vem do JWT
 * (`@ActiveUser().sub`), injetado no DTO pela controller — nunca primitivo solto.
 */
export interface UsuarioExcluirDto {
  readonly id: number;
}

/** Filtros e paginação da gestão administrativa de contas. */
export interface UsuarioListarDto {
  readonly pagina: number;
  readonly itensPorPagina: number;
  readonly ordenarPor: string;
  readonly direcao: DirecaoEnum;
  readonly allRows?: boolean;
  readonly login?: string;
  readonly nome?: string;
  readonly busca?: string;
  readonly tipo?: TipoUsuarioEnum;
  readonly situacao?: SituacaoEnum;
}

/** Recorte de uma conta exibido na listagem administrativa. */
export interface UsuarioResumoDto {
  readonly id: number;
  readonly login: string;
  readonly nome: string;
  readonly tipo: TipoUsuarioEnum;
  readonly tipoDescricao: string;
  readonly isDeleted: boolean;
}

/** Resultado paginado da listagem administrativa. */
export class UsuarioListadosDto extends PaginatedResult<UsuarioResumoDto> {}

/** Entrada interna para reverter o soft delete de uma conta. */
export interface UsuarioReativarDto {
  readonly id: number;
}

/** Conta reativada, sem qualquer dado de senha. */
export interface UsuarioReativadoDto {
  readonly id: number;
  readonly login: string;
  readonly nome: string;
}

/** Entrada administrativa para alterar o tipo de uma conta ativa. */
export interface UsuarioTipoAlterarDto {
  readonly id: number;
  readonly tipo: TipoUsuarioEnum;
}

/** Conta retornada depois da troca administrativa de tipo. */
export interface UsuarioTipoAlteradoDto {
  readonly id: number;
  readonly login: string;
  readonly nome: string;
  readonly tipo: TipoUsuarioEnum;
  readonly tipoDescricao: string;
}

/** Entrada administrativa para redefinir a senha sem exigir a senha atual. */
export interface UsuarioSenhaResetarDto {
  readonly id: number;
  readonly novaSenha: string;
}

/** Confirmação pública da redefinição de senha, sem expor senha ou hash. */
export interface UsuarioSenhaResetadaDto {
  readonly id: number;
  readonly login: string;
  readonly nome: string;
}

/** Filtro interno da contagem de administradores ativos. */
export interface UsuarioAdminAtivoContarDto {
  readonly idExcluido?: number;
}

/** A conta que a segurança procura, mesmo que excluída. */
export interface UsuarioSessaoInternoRecuperarDto {
  readonly id: number;
  readonly situacao: SituacaoEnum;
}

/** Quantas contas há de um tipo. */
export interface UsuarioTipoContarDto {
  readonly tipo: TipoUsuarioEnum;
}

/** Desconecta a conta de todos os aparelhos. */
export interface UsuarioTokenRevogarDto {
  readonly id: number;
}

/** O login que se quer usar e, numa alteração, a conta que já pode tê-lo. */
export interface UsuarioLoginValidarDto {
  readonly login: string;
  readonly id?: number;
}

/** Entrada administrativa para substituir a sessão atual pela identidade da conta alvo. */
export interface UsuarioImpersonarDto {
  readonly id: number;
}

/** Identidade persistida necessária para emitir uma sessão, sem senha ou hash. */
export interface UsuarioIdentidadeSessaoDto {
  readonly id: number;
  readonly login: string;
  readonly nome: string;
  readonly tipo: TipoUsuarioEnum;
  readonly tokenVersao: number;
}

/** Dados internos usados para registrar a auditoria de uma impersonação bem-sucedida. */
export interface UsuarioImpersonacaoInternoRegistrarDto {
  readonly adminOrigemId: number;
  readonly usuarioAlvoId: number;
}

/** Código de uso único que abre o outro site com a mesma conta (m13-04). Vale 1 minuto. */
export interface UsuarioPassagemCriadaDto {
  readonly codigo: string;
}

/** Entrada da troca do código por uma sessão própria do site que o recebeu. */
export interface UsuarioPassagemTrocarDto {
  readonly codigo: string;
}

/** Persistência da passagem: só o resumo do código e a versão de token da conta na hora do pedido. */
export interface UsuarioPassagemInternoCriarDto {
  readonly usuarioId: number;
  readonly tokenVersao: number;
  readonly codigoHash: string;
}

/** Consumo atômico da passagem, pelo resumo do código. */
export interface UsuarioPassagemInternoConsumirDto {
  readonly codigoHash: string;
}

/** O tipo da conta que pede ou gasta uma passagem. */
export interface UsuarioPassagemAcessoValidarDto {
  readonly tipo: TipoUsuarioEnum;
}
