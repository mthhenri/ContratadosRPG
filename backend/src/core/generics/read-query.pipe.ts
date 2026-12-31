import { Injectable, type PipeTransform } from "@nestjs/common";
import { dto, type Dto } from "./entity";
import { lerFormatos } from "./structure";

/**
 * Monta o DTO a partir do endereço, onde todo valor chega como texto:
 * `@Query(new ReadQuery<UsuarioListarDto>())`.
 */
@Injectable()
export class ReadQuery<TDto extends object> implements PipeTransform {
    constructor(private readonly tipo?: Dto<TDto>) {}

    transform(query: Record<string, string>): object {
        const formatos = lerFormatos(dto(this.tipo));
        const lido: Record<string, unknown> =
            "pagina" in formatos
                ? {
                      pagina: 1,
                      itensPorPagina: 20,
                      ordenarPor: "",
                      direcao: "ASC",
                  }
                : {};

        for (const [campo, texto] of Object.entries(query)) {
            // Filtro em branco na tela é filtro que não veio.
            if (texto === "") continue;

            const formato = String(formatos[campo] ?? formatos[`${campo}?`]);
            if (formato.startsWith("number")) lido[campo] = Number(texto);
            else if (formato.startsWith("boolean")) lido[campo] = texto === "true";
            else lido[campo] = texto;
        }
        return lido;
    }
}
