import { Injectable, type OnModuleInit } from "@nestjs/common";
import { AvisosInternos } from "../../../core/gateway/avisos-internos";
import { EncontroService } from "../services/encontro.service";

/** Atualiza a Iniciativa quando a ficha de um combatente muda em outra tela (m7-17). */
@Injectable()
export class EncontroOuvinte implements OnModuleInit {
    constructor(
        private readonly encontroService: EncontroService,
        private readonly avisosInternos: AvisosInternos,
    ) {}

    /** Uma falha aqui, como um combate apagado no meio, não pode atingir quem gravou a ficha. */
    onModuleInit(): void {
        this.avisosInternos.ouvir("fichaMudou", (ficha) =>
            this.encontroService.sincronizarFichaAlterada(ficha.id, ficha.campanhaId)
                .catch(() => undefined));
    }
}
