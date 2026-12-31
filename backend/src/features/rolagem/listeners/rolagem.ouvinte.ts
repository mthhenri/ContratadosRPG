import { Injectable, type OnModuleInit } from "@nestjs/common";
import { AvisosInternos } from "../../../core/gateway/avisos-internos";
import { RolagemService } from "../services/rolagem.service";

/** Refaz o feed de rolagens quando muda quem pode ver a ficha que rolou. */
@Injectable()
export class RolagemOuvinte implements OnModuleInit {
    constructor(
        private readonly rolagemService: RolagemService,
        private readonly avisosInternos: AvisosInternos,
    ) {}

    onModuleInit(): void {
        this.avisosInternos.ouvir("fichaMudouDeRecorte", (dto) =>
            this.rolagemService.invalidarRecortesDaFicha(dto));
    }
}
