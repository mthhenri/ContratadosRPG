import { Injectable, type OnModuleInit } from "@nestjs/common";
import type { RolagemFichaRecortesInvalidarDto } from "@contratados-rpg/shared/dtos/rolagem";
import { AvisosInternos } from "../../../core/gateway/avisos-internos";
import { RolagemService } from "../services/rolagem.service";

type InvalidarRecortes = (dto: RolagemFichaRecortesInvalidarDto) => Promise<void>;

/** Refaz o feed de rolagens quando muda quem pode ver a ficha que rolou. */
@Injectable()
export class RolagemOuvinte implements OnModuleInit {
    constructor(
        private readonly rolagemService: RolagemService,
        private readonly avisosInternos: AvisosInternos,
    ) {}

    onModuleInit(): void {
        const invalidar = this.rolagemService.invalidarFichaRecortes.bind(this.rolagemService) as InvalidarRecortes;

        this.avisosInternos.ouvir("fichaMudouDeRecorte", invalidar);
    }
}
