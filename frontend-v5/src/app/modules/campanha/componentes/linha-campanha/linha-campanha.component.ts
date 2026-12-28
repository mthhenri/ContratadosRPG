import { Component, computed, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import type { CampanhaResumoDto } from "@contratados-rpg/shared/dtos/campanha";
import { TipoCampanhaMembroPapelEnum } from "@contratados-rpg/shared/enums";

import { Icone } from "../../../../shared/icone/icone.component";
import { Tooltip } from "../../../../shared/tooltip/tooltip.directive";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";
import { Chip } from "../../../../shared/ui/chip/chip.component";
import { CopiadorDeCodigo } from "../../copiar-codigo";
import { dizerHaQuantoTempo } from "../../ha-quanto-tempo";
import { PAPEIS } from "../../papel-membro";

/** Uma campanha na lista. */
@Component({
  selector: "app-linha-campanha",
  imports: [Botao, BotaoIcone, Chip, Icone, RouterLink, Tooltip],
  templateUrl: "./linha-campanha.component.html",
  styleUrl: "./linha-campanha.component.scss",
})
export class LinhaCampanha {
  readonly campanha = input.required<CampanhaResumoDto>();
  /** O relógio da lista, para o "há 3 min" andar sem nova leitura. */
  readonly agora = input.required<number>();

  protected readonly copiador = inject(CopiadorDeCodigo);
  protected readonly papel = computed(() => PAPEIS[this.campanha().papel]);
  protected readonly rota = computed(() => {
    const { id, papel } = this.campanha();
    return ["/campanhas", id, ...(papel === TipoCampanhaMembroPapelEnum.ESPECTADOR ? ["espectador"] : [])];
  });
  protected readonly alterada = computed(() =>
    dizerHaQuantoTempo(Date.parse(this.campanha().alteradoEm), this.agora()));
  protected readonly contagem = computed(() => {
    const { totalMembros, totalFichas } = this.campanha();
    return `${totalMembros} ${totalMembros === 1 ? "membro" : "membros"} · `
      + `${totalFichas} ${totalFichas === 1 ? "ficha" : "fichas"}`;
  });
  protected readonly minhaFicha = computed(() => {
    const minha = this.campanha().minhaFichaResumo;
    return minha && `${minha.nome} · Vida ${minha.vidaAtual}/${minha.vidaMaxima ?? "—"}`;
  });
}
