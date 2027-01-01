import type { PipeTransform } from "@nestjs/common";
import { BuscaCampanhaFonteEnum } from "@contratados-rpg/shared/enums";

const SEPARADOR_FONTES = ",";

/** Normaliza uma query CSV/repetida; códigos e permissões são validados pela service. */
export class BuscaCampanhaFontesPipe
    implements PipeTransform<string | string[] | undefined, BuscaCampanhaFonteEnum[] | undefined>
{
    transform(valor: string | string[] | undefined): BuscaCampanhaFonteEnum[] | undefined {
        // Ausência continua ausência: a service aplica as fontes do papel.
        if (valor === undefined) {
            return undefined;
        }

        // Um parâmetro ou vários viram a mesma lista.
        const valores = Array.isArray(valor) ? valor : [valor];

        // Cada um pode trazer mais de uma fonte, separadas por vírgula; vazio não conta.
        const fontes: BuscaCampanhaFonteEnum[] = [];

        for (const item of valores) {
            for (const parte of item.split(SEPARADOR_FONTES)) {
                const fonte = parte.trim() as BuscaCampanhaFonteEnum;

                if (fonte.length > 0) {
                    fontes.push(fonte);
                }
            }
        }

        return fontes;
    }
}
