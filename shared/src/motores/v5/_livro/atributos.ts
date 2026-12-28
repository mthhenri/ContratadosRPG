import { ATRIBUTOS, type AtributosDto } from "../atributos";

/** Atributos para teste: 1 em tudo, menos no que for informado. */
export function criarAtributos(parcial: Partial<AtributosDto> = {}): AtributosDto {
    const base = Object.fromEntries(ATRIBUTOS.map((atributo) => [atributo, 1])) as AtributosDto;
    return { ...base, ...parcial };
}
