import { inteiro, objeto } from "./conferencia";
import { CODIGO } from "./formato";
import type { FichaAgenteAlterarDto, FichaAgenteRestaurarDto } from "./gravacao.dtos";

/** Uma tela que ficou horas sem conexão manda em mais de um envio. */
export const MAXIMO_MUDANCAS_POR_ENVIO = 100;
const MAXIMO_REVISAO = 2_147_483_647;

const ENVIO = objeto<Pick<FichaAgenteAlterarDto, "codigo" | "revisao">>({
    codigo: CODIGO, revisao: inteiro(0, MAXIMO_REVISAO),
});

/** O problema de um pedido de volta, ou `null`. */
export function conferirRestauracao(
    { codigo, revisao }: Pick<FichaAgenteRestaurarDto, "codigo" | "revisao">,
): string | null {
    return ENVIO.conferir({ codigo, revisao }, "envio");
}

/** O problema de um envio, ou `null`. Cada mudança é conferida quando é aplicada. */
export function conferirEnvio(
    { codigo, revisao, mudancas }: Pick<FichaAgenteAlterarDto, "codigo" | "revisao" | "mudancas">,
): string | null {
    const problema = conferirRestauracao({ codigo, revisao });
    if (problema) return problema;
    return Array.isArray(mudancas) && mudancas.length > 0
        && mudancas.length <= MAXIMO_MUDANCAS_POR_ENVIO
        ? null : `envio.mudancas: esperava de 1 a ${MAXIMO_MUDANCAS_POR_ENVIO} mudanças`;
}
