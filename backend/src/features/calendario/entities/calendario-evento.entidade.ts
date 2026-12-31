import { OperacaoEnum } from "@contratados-rpg/shared/enums";
import type {
    CalendarioEventoAlteradoDto,
    CalendarioEventoAlterarDto,
    CalendarioEventoCriadoDto,
    CalendarioEventoCriarDto,
    CalendarioEventoExcluirDto,
    CalendarioEventoInternoRecuperadoDto,
    CalendarioEventoInternoRecuperarDto,
    CalendarioEventoOcultoAlterarDto,
    CalendarioRecuperarDto,
} from "@contratados-rpg/shared/dtos/calendario";
import { criarEntidade, dto } from "../../../core/generics";

/** A tabela `calendario_evento`: os campos dela e o DTO de cada operação. */
export const CALENDARIO_EVENTO = criarEntidade({
    tabela: "calendario_evento",
    nome: "Acontecimento",
    ordem: "inicioData, id",
    principais: ["id", "campanhaId"],
    campos: {
        id: "id",
        campanhaId: "campanha_id",
        usuarioAutorId: "usuario_autor_id",
        titulo: "titulo",
        descricao: "descricao",
        inicioData: "inicio_data::text",
        fimData: "fim_data::text",
        cor: "cor",
        oculto: "oculto",
    },
    entradas: {
        [OperacaoEnum.LISTAR]: [dto<CalendarioRecuperarDto>()],
        [OperacaoEnum.RECUPERAR]: [dto<CalendarioEventoInternoRecuperarDto>()],
        [OperacaoEnum.CRIAR]: [dto<CalendarioEventoCriarDto>()],
        [OperacaoEnum.ALTERAR]: [dto<CalendarioEventoAlterarDto>(), dto<CalendarioEventoOcultoAlterarDto>()],
        [OperacaoEnum.EXCLUIR]: [dto<CalendarioEventoExcluirDto>()],
    },
    saidas: {
        [OperacaoEnum.LISTAR]: dto<CalendarioEventoInternoRecuperadoDto>(),
        [OperacaoEnum.RECUPERAR]: dto<CalendarioEventoInternoRecuperadoDto>(),
        [OperacaoEnum.CRIAR]: dto<CalendarioEventoCriadoDto>(),
        [OperacaoEnum.ALTERAR]: dto<CalendarioEventoAlteradoDto>(),
    },
});
