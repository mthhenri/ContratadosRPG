import type {
    FichaAcessoConcederDto,
    FichaAcessoConcedidoDto,
    FichaAcessoInternoRecuperadoDto,
    FichaAcessoInternoRecuperarDto,
    FichaAcessoResumoDto,
    FichaAcessoRevogarDto,
    FichaAcessosListarDto,
} from "@contratados-rpg/shared/dtos/ficha";
import { criarEntidade, dto } from "../../core/generico";

/** A tabela `usuario_ficha_acesso`: quem pode ver uma ficha que não é sua. */
export const FICHA_ACESSO = criarEntidade({
    tabela: "usuario_ficha_acesso",
    nome: "Acesso à ficha",
    ordem: "nome",
    principais: ["id", "fichaId"],
    campos: {
        id: "id",
        fichaId: "ficha_id",
        usuarioId: "usuario_id",
        nome: "usuario.nome",
    },
    entradas: {
        listar: [dto<FichaAcessosListarDto>()],
        recuperar: [dto<FichaAcessoInternoRecuperarDto>()],
        criar: [dto<FichaAcessoConcederDto>()],
        excluir: [dto<FichaAcessoRevogarDto>()],
    },
    saidas: {
        listar: dto<FichaAcessoResumoDto>(),
        recuperar: dto<FichaAcessoInternoRecuperadoDto>(),
        criar: dto<FichaAcessoConcedidoDto>(),
    },
});
