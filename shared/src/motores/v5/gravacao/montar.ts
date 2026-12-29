import type { AgenteCalcularDto } from "../ficha";
import { completarFicha, LeitorFicha, type FichaLida } from "../preparador";
import type { AgenteDadosDto, AgenteFichaDto } from "./gravacao.dtos";

// Como a ficha vai para o banco e volta. A ficha vazia e a entrega às contas são do motor da ficha,
// e aqui só ficam os nomes antigos.

export { criarFichaVazia, listarEscolhasNivel } from "../preparador";

/** Junta as colunas e o conteúdo guardado numa ficha completa, mesmo que falte uma parte. */
export function lerFicha(
    nome: string, cor: string | null, dados: Partial<AgenteDadosDto>,
): AgenteFichaDto {
    const { ajustes, escolhas, estado, formato, paraResolver, textos } = dados;
    const completa = completarFicha({
        formato, escolhas, estado, ajustes, textos, paraResolver,
    }) as AgenteFichaDto;

    // As colunas ficam como vieram. É pela falta da cor que o site recusa um rascunho estragado.
    return { ...completa, nome, cor };
}

/** O que vai para o banco num bloco só. O nome e a cor são colunas. */
export function separarDados(
    { formato, escolhas, estado, ajustes, textos, paraResolver }: AgenteFichaDto,
): AgenteDadosDto {
    return { formato, escolhas, estado, ajustes, textos, paraResolver };
}

/** Repassa ao motor da ficha a ficha guardada, para as contas a lerem. */
export function montarAgente(ficha: FichaLida): AgenteCalcularDto {
    return new LeitorFicha(ficha).montarAgente();
}
