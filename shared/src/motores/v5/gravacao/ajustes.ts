import type { NumeroAlvoDto } from "../comum";
import { conferirAlvo } from "../preparador";

// Os nomes antigos: eles saem quando ninguém mais os usar.

export { montarIdAjuste } from "../preparador";

/** Repassa ao motor da ficha o número que um ajuste muda. */
export function validarAlvo(alvo: NumeroAlvoDto): string | null {
    return conferirAlvo(alvo);
}
