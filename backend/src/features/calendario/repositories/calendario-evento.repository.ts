import { Inject, Injectable } from "@nestjs/common";
import type { Knex } from "knex";
import { GenericRepository } from "../../../core/generics";
import { copiarCampos, juntarCampos, type Valores } from "../../../core/generics/values";
import { KNEX_CONNECTION } from "../../../database/database.provider";
import { CALENDARIO_EVENTO } from "../entities/calendario-evento.entidade";

/** Os filtros do período, que não são igualdade de campo. */
const FILTROS_PERIODO = ["inicioData", "fimData", "incluiOcultos"];

@Injectable()
export class CalendarioEventoRepository extends GenericRepository<typeof CALENDARIO_EVENTO> {
    constructor(@Inject(KNEX_CONNECTION) conexao: Knex) {
        super(conexao, CALENDARIO_EVENTO);
    }

    /** A tela pede um período, e volta tudo o que toca nele. */
    protected override listarCustom(consulta: Knex.QueryBuilder, filtros: Valores): Valores {
        // O período, quando a leitura o pede.
        if (filtros.inicioData && filtros.fimData) {
            const calendarioPeriodo = {
                inicioData: filtros.inicioData as string,
                fimData: filtros.fimData as string,
            };

            consulta.whereRaw(
                `calendario_evento.inicio_data <= :fimData::date AND
                 COALESCE(calendario_evento.fim_data, calendario_evento.inicio_data) >= :inicioData::date`,
                calendarioPeriodo,
            );
        }

        // Os ocultos ficam de fora para quem não pode vê-los.
        if (filtros.incluiOcultos === false) consulta.whereRaw("calendario_evento.oculto = false");

        // O resto é filtro de um campo cada.
        const restantes = copiarCampos(filtros, FILTROS_PERIODO);

        return restantes;
    }

    /** A tabela não tem o gatilho da data de alteração, então quem a grava é o repositório. */
    protected override alterarCustom(dados: Valores): Valores {
        const alteracao = {
            alteracaoDate: this.conexao.fn.now(),
        };

        const alterados = juntarCampos(dados, alteracao);

        return alterados;
    }
}
