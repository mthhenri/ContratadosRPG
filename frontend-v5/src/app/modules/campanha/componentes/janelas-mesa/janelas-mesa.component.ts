import { Component, computed, inject, signal, viewChild } from "@angular/core";

import { SessaoService } from "../../../../core/services/sessao.service";
import {
  BibliotecaFlutuante,
} from "../../../documento/componentes/biblioteca-flutuante/biblioteca-flutuante.component";
import { abrirFichaEmAba } from "../../../ficha/abrir-ficha";
import {
  FichaFlutuante,
} from "../../../ficha/componentes/ficha-flutuante/ficha-flutuante.component";
import { CadernoFlutuante } from "../../../pagina-caderno/caderno-flutuante.component";
import { CampanhaAberta } from "../../campanha-aberta";

/** As janelas que se arrastam sobre a campanha e as cenas: o Caderno, a Biblioteca e uma ficha. */
@Component({
  selector: "app-janelas-mesa",
  imports: [BibliotecaFlutuante, CadernoFlutuante, FichaFlutuante],
  template: `
    @if (campanha(); as campanha) {
      <app-caderno-flutuante
        [campanhaId]="campanha.id"
        [campanhaNome]="campanha.nome"
        [usuarioAtivoId]="usuarioId"
        [ehMestre]="ehMestre()"
        [membros]="membros()"
        (abrirFicha)="abrirEmAba($event)"
      />
      <app-biblioteca-flutuante
        [campanhaId]="campanha.id"
        [campanhaNome]="campanha.nome"
        [ehMestre]="ehMestre()"
      />
      @if (ficha(); as fichaId) {
        <app-ficha-flutuante
          [id]="fichaId"
          [campanhaId]="campanha.id"
          (fechou)="pedida.set(null)"
        />
      }
    }
  `,
})
export class JanelasMesa {
  private readonly aberta = inject(CampanhaAberta);

  protected readonly campanha = this.aberta.campanha;
  protected readonly membros = this.aberta.membros;
  protected readonly ehMestre = this.aberta.ehMestre;
  protected readonly usuarioId = inject(SessaoService).usuario()?.id ?? 0;

  private readonly caderno = viewChild(CadernoFlutuante);
  private readonly biblioteca = viewChild(BibliotecaFlutuante);
  private readonly flutuante = viewChild(FichaFlutuante);
  readonly cadernoAberto = computed(() => this.caderno()?.aberto() ?? false);
  readonly bibliotecaAberta = computed(() => this.biblioteca()?.aberto() ?? false);

  protected readonly pedida = signal<number | null>(null);
  /** A ficha na janela. Sem acesso a ela, a janela fecha sozinha. */
  readonly ficha = computed(() => (this.aberta.agentes()
    .some(({ aberto }) => aberto?.id === this.pedida()) ? this.pedida() : null));

  alternarCaderno(): void {
    this.caderno()?.alternar();
  }

  alternarBiblioteca(): void {
    this.biblioteca()?.alternar();
  }

  abrirPagina(id: number): void {
    this.caderno()?.abrirPagina(id);
  }

  abrirPaginaNova(): void {
    this.caderno()?.abrirNovaPagina();
  }

  abrirFicha(fichaId: number): void {
    this.pedida.set(fichaId);
    this.flutuante()?.mostrar();
  }

  protected abrirEmAba(fichaId: number): void {
    abrirFichaEmAba(fichaId, this.aberta.id());
  }
}
