import { Component, computed, inject, input, output } from "@angular/core";
import type { RolagemResumoDto } from "@contratados-rpg/shared/dtos/rolagem";

import {
  HistoricoRolagensJanelaService,
} from "../../../../shared/historico-rolagens-sidebar/historico-rolagens-janela.service";
import {
  HistoricoRolagensSidebar,
} from "../../../../shared/historico-rolagens-sidebar/historico-rolagens-sidebar.component";
import { Icone } from "../../../../shared/icone/icone.component";
import { OverflowFade } from "../../../../shared/overflow-fade/overflow-fade.directive";
import { Tooltip } from "../../../../shared/tooltip/tooltip.directive";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";
import { EstadoVazio } from "../../../../shared/ui/estado-vazio/estado-vazio.component";
import type { AgenteDaCampanha } from "../../../campanha/agentes-da-campanha";
import { Esquadrao } from "../../../campanha/componentes/esquadrao/esquadrao.component";
import { LayoutInvestigacao } from "../../layout-investigacao";

/** O lado direito da Investigação: os agentes e as rolagens. Cada parte se recolhe sozinha. */
@Component({
  selector: "app-mesa-investigacao",
  imports: [
    BotaoIcone, Esquadrao, EstadoVazio, HistoricoRolagensSidebar, Icone, OverflowFade, Tooltip,
  ],
  templateUrl: "./mesa-investigacao.component.html",
  styleUrl: "./mesa-investigacao.component.scss",
  host: { "[class.mesa--ao-lado]": "layout.mesaAoLado()" },
})
export class MesaInvestigacao {
  protected readonly layout = inject(LayoutInvestigacao);
  private readonly janela = inject(HistoricoRolagensJanelaService);

  readonly campanhaId = input.required<number>();
  readonly agentes = input.required<readonly AgenteDaCampanha[]>();
  readonly rolagens = input.required<readonly RolagemResumoDto[]>();
  readonly carregandoRolagens = input(false);
  readonly temMais = input(false);
  readonly carregandoMais = input(false);
  /** Quem assiste, ou o Mestre numa prévia: nada se abre daqui. */
  readonly soLeitura = input(false);
  readonly fichaAberta = input<number | null>(null);
  readonly abriuFicha = output<number>();
  readonly carregarMais = output<void>();

  protected readonly emJanela = computed(() => this.janela.estaAbertaCampanha(this.campanhaId()));
}
