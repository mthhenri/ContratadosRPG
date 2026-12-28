import type { AgenteFichaDto } from "../gravacao";
import { criarFichaVazia } from "../gravacao";
import type { FichaDeProva } from "./fichas-de-prova";

/** Uma ficha de prova no formato em que o site a grava, depois de passar pelo JSON. */
export function guardarFichaDeProva({ id, agente, amplificadores, prestigio }: FichaDeProva): AgenteFichaDto {
    const vazia = criarFichaVazia(id);
    const codigos = new Map((agente.itens ?? []).map((item, indice) => [item.id, `item-${indice}`]));
    const ficha: AgenteFichaDto = {
        ...vazia,
        escolhas: {
            ...vazia.escolhas,
            formacao: { classe: agente.classe, arquetipo: agente.arquetipo ?? null },
            nivel: agente.nivel,
            atributos: agente.atributos,
            maestria: agente.maestria ?? null,
            habilidades: agente.habilidades.map((habilidade, indice) =>
                ({ id: `habilidade-${indice}`, habilidade })),
            itens: (agente.itens ?? []).map((item) => ({
                ...item, id: codigos.get(item.id)!, armaId: codigos.get(item.armaId ?? ""),
            })),
            fragmentos: (agente.fragmentos ?? []).map((fragmento) =>
                ({ ...fragmento, itemId: codigos.get(fragmento.itemId ?? "") })),
            amplificadores: amplificadores.map((amplificador, indice) =>
                ({ id: `amplificador-${indice}`, amplificador })),
        },
        estado: {
            ...vazia.estado, prestigio, lesoes: agente.lesoes ?? [], vidaAtual: 9999,
            energiaAtual: 9999,
        },
    };
    return JSON.parse(JSON.stringify(ficha)) as AgenteFichaDto;
}
