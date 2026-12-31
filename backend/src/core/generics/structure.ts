import { BusinessException } from "../exceptions";
import { dtos } from "./generated-dtos";
import { dto as dtoTipo, type Dto } from "./entity";

/**
 * Confere o que dá para saber só olhando o DTO: o campo veio, e veio no formato certo.
 * Devolve só os campos do DTO. O que veio a mais fica de fora.
 *
 *   validarEstrutura<UsuarioTipoAlterarDto>(dto)
 */
export function validarEstrutura<TDto extends object>(dto: NoInfer<TDto>, tipo?: Dto<TDto>): TDto {
    const valores = dto as Record<string, unknown>;
    // Todos os erros são juntados, para responder de uma vez.
    const erros: string[] = [];
    const conferido: Record<string, unknown> = {};

    // Cada campo que o DTO declara.

    for (const [chave, formato] of Object.entries(lerFormatos(dtoTipo(tipo)))) {
        const campo = chave.replace("?", "");
        const valor = valores[campo];

        if (valor === undefined) {
            if (campo === chave) erros.push(`${campo}: obrigatório`);
        } else if (!temFormato(valor, formato)) {
            erros.push(`${campo}: formato inválido`);
        } else {
            conferido[campo] = valor;
        }
    }
    // Um campo errado já recusa o pedido.
    if (erros.length > 0) throw new BusinessException("Dados inválidos", erros);

    const valido = conferido as TDto;

    return valido;
}

/** O formato é um tipo (`"string"`, `"number|null"`), uma lista de valores ou um objeto. */
function temFormato(valor: unknown, formato: unknown): boolean {
    const texto = String(formato);
    let confere = typeof valor === texto.replace("|null", "") && !Number.isNaN(valor);

    if (Array.isArray(formato)) confere = formato.includes(valor);
    else if (typeof formato === "object") confere = typeof valor === "object" && valor !== null;
    else if (valor === null) confere = texto.endsWith("|null");
    return confere;
}

/** O registro só com os campos do DTO, ou `null` se faltar algum. */
export function separarCampos(tipo: Dto, registro: object): object | null {
    const valores = registro as Record<string, unknown>;
    const campos = lerCampos(tipo);

    const separados: Record<string, unknown> = {};

    for (const campo of campos) {
        if (!(campo in valores)) return null;
        separados[campo] = valores[campo];
    }

    return separados;
}

/** Os campos do DTO e o formato de cada um: `{ "nome": "string", "tipo?": ["ADMIN", "NORMAL"] }`. */
export function lerFormatos(tipo: Dto): Readonly<Record<string, unknown>> {
    const formatos = dtos[tipo as unknown as keyof typeof dtos];
    return formatos;
}

/** Os nomes dos campos do DTO. */
export function lerCampos(tipo: Dto): string[] {
    const campos: string[] = [];

    // No formato, o campo opcional termina em `?`.
    for (const chave of Object.keys(lerFormatos(tipo))) {
        campos.push(chave.replace("?", ""));
    }

    return campos;
}
