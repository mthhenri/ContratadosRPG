import { Component, computed, effect, inject, input, untracked } from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import type { CenaResumoDto } from "@contratados-rpg/shared/dtos/cena";
import { CenaTipoEnum } from "@contratados-rpg/shared/enums";

import { Icone } from "../../../../shared/icone/icone.component";
import { Tooltip } from "../../../../shared/tooltip/tooltip.directive";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { Chip } from "../../../../shared/ui/chip/chip.component";
import { Esqueleto } from "../../../../shared/ui/esqueleto/esqueleto.component";
import { CenasDaCampanha } from "../../cenas-da-campanha";
import { DocumentosDaCena } from "../../documentos-da-cena";
import { acharIconeCena, rotularTipoCena } from "../../rotulos-cena";

/** Onde a sessão está: quantas cenas já foram, a de agora e as próximas, na ordem do Mestre. */
@Component({
  selector: "app-roteiro",
  imports: [Botao, Cartao, Chip, Esqueleto, Icone, RouterLink, Tooltip],
  providers: [DocumentosDaCena],
  templateUrl: "./roteiro.component.html",
  styleUrl: "./roteiro.component.scss",
})
export class Roteiro {
  protected readonly estado = inject(CenasDaCampanha);
  protected readonly documentos = inject(DocumentosDaCena);
  private readonly router = inject(Router);

  readonly campanhaId = input.required<number>();

  protected readonly acharIcone = acharIconeCena;
  protected readonly rotularTipo = rotularTipoCena;
  protected readonly proxima = computed(() =>
    (this.estado.ativa() ? null : this.estado.planejadas()[0] ?? null));
  protected readonly seguintes = computed(() =>
    this.estado.planejadas().slice(this.proxima() ? 1 : 0));
  private readonly investigacaoId = computed(() => {
    const ativa = this.estado.ativa();
    return ativa?.tipo === CenaTipoEnum.INVESTIGACAO ? ativa.id : null;
  });
  protected readonly apoio = computed(() => {
    const documentos = this.documentos.documentos();
    if (this.investigacaoId() === null || !documentos) return "";
    const quantos = `${documentos.length} ${documentos.length === 1 ? "documento" : "documentos"}`;
    const noPalco = this.documentos.noPalco();
    return noPalco ? `${quantos} · “${noPalco.titulo}” no palco` : quantos;
  });

  constructor() {
    effect(() => {
      const [campanhaId, cenaId] = [this.campanhaId(), this.investigacaoId()];
      if (cenaId === null) return;
      untracked(() => this.documentos.abrir({ campanhaId, cenaId, assistindo: false }));
    });
  }

  protected async abrir(cena: CenaResumoDto): Promise<void> {
    if (!await this.estado.abrirCena(cena)) return;
    void this.router.navigate(["/campanhas", this.campanhaId(), "cenas", cena.id]);
  }
}
