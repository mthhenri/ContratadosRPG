import { OperacaoEnum } from "@contratados-rpg/shared/enums";
import type {
    UsuarioAdministrativoCriarDto,
    UsuarioCriadoDto,
    UsuarioExcluirDto,
    UsuarioListarDto,
    UsuarioPerfilAlteradoDto,
    UsuarioPerfilInternoAlterarDto,
    UsuarioReativadoDto,
    UsuarioReativarDto,
    UsuarioRecuperadoDto,
    UsuarioRecuperarDto,
    UsuarioResumoDto,
} from "@contratados-rpg/shared/dtos/usuario";
import { criarEntidade, dto } from "../../../core/generics";

/** A tabela `usuario`: os campos dela e o DTO de cada operação. */
export const USUARIO = criarEntidade({
    tabela: "usuario",
    nome: "Usuário",
    ordem: "nome",
    busca: ["login", "nome"],
    campos: {
        id: "id",
        login: "login",
        senha: "senha",
        nome: "nome",
        tipo: "tipo_usuario.codigo",
        tipoDescricao: "tipo_usuario.descricao",
        tokenVersao: "token_versao",
        isDeleted: "is_deleted",
    },
    entradas: {
        [OperacaoEnum.LISTAR]: [dto<UsuarioListarDto>()],
        [OperacaoEnum.RECUPERAR]: [dto<UsuarioRecuperarDto>()],
        [OperacaoEnum.CRIAR]: [dto<UsuarioAdministrativoCriarDto>()],
        [OperacaoEnum.ALTERAR]: [dto<UsuarioPerfilInternoAlterarDto>()],
        [OperacaoEnum.EXCLUIR]: [dto<UsuarioExcluirDto>()],
        [OperacaoEnum.REATIVAR]: [dto<UsuarioReativarDto>()],
    },
    saidas: {
        [OperacaoEnum.LISTAR]: dto<UsuarioResumoDto>(),
        [OperacaoEnum.RECUPERAR]: dto<UsuarioRecuperadoDto>(),
        [OperacaoEnum.CRIAR]: dto<UsuarioCriadoDto>(),
        [OperacaoEnum.ALTERAR]: dto<UsuarioPerfilAlteradoDto>(),
        [OperacaoEnum.REATIVAR]: dto<UsuarioReativadoDto>(),
    },
});
