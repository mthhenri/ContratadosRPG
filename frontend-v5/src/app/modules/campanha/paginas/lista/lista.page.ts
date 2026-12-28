import { Component, computed, DestroyRef, inject, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { Router } from "@angular/router";
import type { CampanhaEntradaDto, CampanhaResumoDto } from "@contratados-rpg/shared/dtos/campanha";
import { TipoCampanhaMembroPapelEnum } from "@contratados-rpg/shared/enums";

import { Icone } from "../../../../shared/icone/icone.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { Esqueleto } from "../../../../shared/ui/esqueleto/esqueleto.component";
import { EstadoVazio } from "../../../../shared/ui/estado-vazio/estado-vazio.component";
import { Stat } from "../../../../shared/ui/stat/stat.component";
import { CampanhaService } from "../../campanha.service";
import { JanelaCampanha } from "../../componentes/janela-campanha/janela-campanha.component";
import { JanelaEntrar } from "../../componentes/janela-entrar/janela-entrar.component";
import { LinhaCampanha } from "../../componentes/linha-campanha/linha-campanha.component";
import { CopiadorDeCodigo } from "../../copiar-codigo";

const PASSO_DO_RELOGIO = 30_000;

/** As campanhas 5.0.0 de quem entrou: abrir, criar e entrar por código. */
@Component({
  selector: "app-lista-campanhas-page",
  imports: [
    Botao, Cartao, Esqueleto, EstadoVazio, Icone, JanelaCampanha, JanelaEntrar, LinhaCampanha, Stat,
  ],
  providers: [CopiadorDeCodigo],
  templateUrl: "./lista.page.html",
  styleUrl: "./lista.page.scss",
})
export class ListaCampanhasPage {
  private readonly servico = inject(CampanhaService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly campanhas = signal<readonly CampanhaResumoDto[]>([]);
  protected readonly situacao = signal<"CARREGANDO" | "PRONTO" | "FALHOU">("CARREGANDO");
  protected readonly janela = signal<"CRIAR" | "ENTRAR" | null>(null);
  protected readonly agora = signal(Date.now());

  protected readonly numeros = computed(() => {
    const campanhas = this.campanhas();
    return {
      mestra: campanhas.filter(({ papel }) => papel === TipoCampanhaMembroPapelEnum.MESTRE).length,
      fichas: campanhas.reduce((soma, { totalFichas }) => soma + totalFichas, 0),
      alertas: campanhas.filter(({ temFichaCritica }) => temFichaCritica).length,
    };
  });

  constructor() {
    this.carregar();
    const relogio = setInterval(() => this.agora.set(Date.now()), PASSO_DO_RELOGIO);
    this.destroyRef.onDestroy(() => clearInterval(relogio));
  }

  protected carregar(): void {
    this.situacao.set("CARREGANDO");
    this.servico.listar().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (campanhas) => {
        this.campanhas.set(campanhas);
        this.situacao.set("PRONTO");
      },
      error: () => this.situacao.set("FALHOU"),
    });
  }

  protected abrir({ id }: Pick<CampanhaEntradaDto, "id">): void {
    void this.router.navigate(["/campanhas", id]);
  }
}
