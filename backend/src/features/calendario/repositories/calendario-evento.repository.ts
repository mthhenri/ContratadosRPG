import { Inject, Injectable } from "@nestjs/common";
import type { Knex } from "knex";
import type { CalendarioEventoInternoListarDto } from "@contratados-rpg/shared/dtos/calendario";
import { GenericRepository } from "../../../core/generics";
import { KNEX_CONNECTION } from "../../../database/database.provider";
import { CALENDARIO_EVENTO } from "../entities/calendario-evento.entidade";

@Injectable()
export class CalendarioEventoRepository extends GenericRepository<typeof CALENDARIO_EVENTO> {
    constructor(@Inject(KNEX_CONNECTION) conexao: Knex) {
        super(conexao, CALENDARIO_EVENTO);
    }

    /** A tela pede um período, e volta tudo o que toca nele. */
    protected override listarCustom(
        consulta: Knex.QueryBuilder,
        dto: Partial<CalendarioEventoInternoListarDto>,
    ) {
        const { inicioData, fimData, incluiOcultos, ...filtros } = dto;
        if (inicioData && fimData) {
            consulta.whereRaw(
                `calendario_evento.inicio_data <= :fimData::date AND
                 COALESCE(calendario_evento.fim_data, calendario_evento.inicio_data) >= :inicioData::date`,
                { inicioData, fimData },
            );
        }
        if (incluiOcultos === false) consulta.whereRaw("calendario_evento.oculto = false");
        return filtros;
    }
}
