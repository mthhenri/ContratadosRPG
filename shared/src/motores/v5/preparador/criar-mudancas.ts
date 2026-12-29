import type {
    AgenteEstadoDto as Estado, ComCodigoDto as ComCodigo, MudancaDto as Mudanca,
} from "../gravacao/gravacao.dtos";

// Como um motor diz o que muda na ficha guardada. Ele só devolve a lista: quem grava é quem chamou.

// Os campos do estado que são um número.
type CampoNumero = {
    [TCampo in keyof Estado]: Estado[TCampo] extends number ? TCampo : never
}[keyof Estado];

/** Troca o valor de um campo do estado. */
export function definirEstado(campo: keyof Estado, valor: unknown): Mudanca {
    return { tipo: "DEFINIR", parte: `estado.${campo}`, valor };
}

/** Soma num número do estado. Somar 0 não muda nada. */
export function somarEstado(campo: CampoNumero, diferenca: number): readonly Mudanca[] {
    if (diferenca === 0) return [];

    return [{ tipo: "SOMAR", parte: `estado.${campo}`, diferenca }];
}

/** Troca campos de um item de uma lista. `null` apaga o campo. */
export function alterarItem(
    parte: string, id: string, campos: Readonly<Record<string, unknown>>,
): Mudanca {
    return { tipo: "ALTERAR", parte, id, campos };
}

/** Tira estes itens de uma lista. */
export function tirarItens(parte: string, itens: readonly ComCodigo[]): readonly Mudanca[] {
    return itens.map(({ id }) => ({ tipo: "TIRAR", parte, id }));
}
