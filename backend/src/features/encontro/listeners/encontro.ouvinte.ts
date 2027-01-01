import { Injectable, type OnModuleInit } from "@nestjs/common";
import type { EncontroFichaSincronizarDto } from "@contratados-rpg/shared/dtos/encontro";
import { AvisosInternos } from "../../../core/gateway/avisos-internos";
import { EncontroService } from "../services/encontro.service";

/** A ficha que mudou, como o aviso a traz. */
interface FichaMudada {
    readonly id: number;
    readonly campanhaId: number | null;
}

type AtualizarIniciativa = (ficha: FichaMudada) => Promise<void>;

/** Atualiza a Iniciativa quando a ficha de um combatente muda em outra tela (m7-17). */
@Injectable()
export class EncontroOuvinte implements OnModuleInit {
    constructor(
        private readonly encontroService: EncontroService,
        private readonly avisosInternos: AvisosInternos,
    ) {}

    onModuleInit(): void {
        // Passa a ouvir as mudanças de ficha.
        const atualizar = this.atualizarIniciativa.bind(this) as AtualizarIniciativa;

        this.avisosInternos.ouvir("fichaMudou", atualizar);
    }

    /** Uma falha aqui, como um combate apagado no meio, não pode atingir quem gravou a ficha. */
    private async atualizarIniciativa(ficha: FichaMudada): Promise<void> {
        const encontroFichaSincronizarDto: EncontroFichaSincronizarDto = {
            fichaId: ficha.id,
            campanhaId: ficha.campanhaId,
        };

        try {
            await this.encontroService.sincronizarFichaAlterada(encontroFichaSincronizarDto);
        } catch {
            return;
        }
    }
}
