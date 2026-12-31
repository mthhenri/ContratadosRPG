import { OperacaoEnum } from "@contratados-rpg/shared/enums";
import type {
    FichaAcessoConcederDto,
    FichaAcessoConcedidoDto,
    FichaAcessoInternoRecuperadoDto,
    FichaAcessoInternoRecuperarDto,
    FichaAcessoResumoDto,
    FichaAcessoRevogarDto,
    FichaAcessosListarDto,
} from "@contratados-rpg/shared/dtos/ficha";
import { criarEntidade, dto } from "../../../core/generics";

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
        [OperacaoEnum.LISTAR]: [dto<FichaAcessosListarDto>()],
        [OperacaoEnum.RECUPERAR]: [dto<FichaAcessoInternoRecuperarDto>()],
        [OperacaoEnum.CRIAR]: [dto<FichaAcessoConcederDto>()],
        [OperacaoEnum.EXCLUIR]: [dto<FichaAcessoRevogarDto>()],
    },
    saidas: {
        [OperacaoEnum.LISTAR]: dto<FichaAcessoResumoDto>(),
        [OperacaoEnum.RECUPERAR]: dto<FichaAcessoInternoRecuperadoDto>(),
        [OperacaoEnum.CRIAR]: dto<FichaAcessoConcedidoDto>(),
    },
});
