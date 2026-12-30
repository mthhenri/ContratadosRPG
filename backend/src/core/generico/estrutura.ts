import { BusinessException } from "../exceptions";
import { dtos } from "./dtos-gerados";
import { dto as dtoTipo, type Dto } from "./entidade";

/**
 * Confere o que dá para saber só olhando o DTO: o campo veio, e veio no formato certo.
 * Devolve só os campos do DTO. O que veio a mais fica de fora.
 *
 *   validarEstrutura<UsuarioTipoAlterarDto>(dto)
 */
export function validarEstrutura<TDto extends object>(dto: NoInfer<TDto>, tipo?: Dto<TDto>): TDto {
    const valores = dto as Record<string, unknown>;
    const erros: string[] = [], conferido: Record<string, unknown> = {};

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
    if (erros.length > 0) throw new BusinessException("Dados inválidos", erros);
    return conferido as TDto;
}

/** O formato é um tipo (`"string"`, `"number|null"`), uma lista de valores ou um objeto. */
function temFormato(valor: unknown, formato: unknown): boolean {
    if (Array.isArray(formato)) return formato.includes(valor);
    if (typeof formato === "object") return typeof valor === "object" && valor !== null;

    const texto = formato as string;
    if (valor === null) return texto.endsWith("|null");
    return typeof valor === texto.replace("|null", "") && !Number.isNaN(valor);
}

/** O registro só com os campos do DTO, ou `null` se faltar algum. */
export function separarCampos(tipo: Dto, registro: object): object | null {
    const valores = registro as Record<string, unknown>;
    const campos = lerCampos(tipo);

    if (campos.some((campo) => !(campo in valores))) return null;
    return Object.fromEntries(campos.map((campo) => [campo, valores[campo]]));
}

/** Os campos do DTO e o formato de cada um: `{ "nome": "string", "tipo?": ["ADMIN", "NORMAL"] }`. */
export function lerFormatos(tipo: Dto): Readonly<Record<string, unknown>> {
    return dtos[tipo as unknown as keyof typeof dtos];
}

/** Os nomes dos campos do DTO. */
export function lerCampos(tipo: Dto): string[] {
    return Object.keys(lerFormatos(tipo)).map((campo) => campo.replace("?", ""));
}
