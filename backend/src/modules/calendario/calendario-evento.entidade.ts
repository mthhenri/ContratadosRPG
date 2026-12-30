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
import { criarEntidade, dto } from "../../core/generico";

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
        listar: [dto<CalendarioRecuperarDto>()],
        recuperar: [dto<CalendarioEventoInternoRecuperarDto>()],
        criar: [dto<CalendarioEventoCriarDto>()],
        alterar: [dto<CalendarioEventoAlterarDto>(), dto<CalendarioEventoOcultoAlterarDto>()],
        excluir: [dto<CalendarioEventoExcluirDto>()],
    },
    saidas: {
        listar: dto<CalendarioEventoInternoRecuperadoDto>(),
        recuperar: dto<CalendarioEventoInternoRecuperadoDto>(),
        criar: dto<CalendarioEventoCriadoDto>(),
        alterar: dto<CalendarioEventoAlteradoDto>(),
    },
});
