import type { AgenteFichaDto, FichaAgenteRevisaoDto } from "./gravacao.dtos";

/** Partes que só o dono e o mestre veem. */
const PARTES_PRIVADAS: ReadonlySet<string> = new Set(["textos.historia", "textos.anotacoes"]);

/** A ficha para quem só visualiza. */
export function ocultarPrivado(ficha: AgenteFichaDto): AgenteFichaDto {
    return { ...ficha, textos: { ...ficha.textos, historia: "", anotacoes: "" } };
}

/** A revisão para quem só visualiza: continua na conta das revisões, mesmo sem nada dentro. */
export function ocultarPrivadoDaRevisao(revisao: FichaAgenteRevisaoDto): FichaAgenteRevisaoDto {
    return {
        ...revisao,
        mudancas: revisao.mudancas.filter(({ parte }) => !PARTES_PRIVADAS.has(parte)),
    };
}
