import { Component, computed, input, output } from "@angular/core";
import { RouterLink } from "@angular/router";

import { environment } from "../../../../../environments/environment";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { EstadoVazio } from "../../../../shared/ui/estado-vazio/estado-vazio.component";
import type { FalhaDaCampanha } from "../../falha-da-campanha";

/** O que aparece no lugar de uma campanha que não abriu, com o próximo passo de quem chegou ali. */
@Component({
  selector: "app-campanha-fechada",
  imports: [Botao, EstadoVazio, RouterLink],
  templateUrl: "./campanha-fechada.component.html",
  styleUrl: "./campanha-fechada.component.scss",
})
export class CampanhaFechada {
  readonly falha = input.required<FalhaDaCampanha>();
  readonly campanhaId = input.required<number>();
  /** Ponto de substituição dos testes: a configuração do build. */
  readonly enderecoSiteV4 = input(environment.enderecoSiteV4);
  readonly tentouDeNovo = output<void>();

  /** O login é por endereço: quem não está no outro site entra lá e volta para esta campanha. */
  protected readonly noOutroSite = computed(() => (this.enderecoSiteV4()
    ? `${this.enderecoSiteV4()}/campanhas/${this.campanhaId()}`
    : null));
}
