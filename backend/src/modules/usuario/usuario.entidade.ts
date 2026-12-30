import type {
    UsuarioAdministrativoCriarDto,
    UsuarioCriadoDto,
    UsuarioCriarDto,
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
import { criarEntidade, dto } from "../../core/generico";

/** A tabela `usuario`: os campos dela e o DTO de cada operação. */
export const USUARIO = criarEntidade({
    tabela: "usuario",
    nome: "Usuário",
    ordem: "nome",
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
        listar: [dto<UsuarioListarDto>()],
        recuperar: [dto<UsuarioRecuperarDto>()],
        criar: [dto<UsuarioAdministrativoCriarDto>(), dto<UsuarioCriarDto>()],
        alterar: [dto<UsuarioPerfilInternoAlterarDto>()],
        excluir: [dto<UsuarioExcluirDto>()],
        reativar: [dto<UsuarioReativarDto>()],
    },
    saidas: {
        listar: dto<UsuarioResumoDto>(),
        recuperar: dto<UsuarioRecuperadoDto>(),
        criar: dto<UsuarioCriadoDto>(),
        alterar: dto<UsuarioPerfilAlteradoDto>(),
        reativar: dto<UsuarioReativadoDto>(),
    },
});
