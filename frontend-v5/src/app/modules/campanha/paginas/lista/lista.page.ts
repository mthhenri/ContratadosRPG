import { Component, computed, DestroyRef, inject, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { Router } from "@angular/router";
import type { CampanhaEntradaDto, CampanhaResumoDto } from "@contratados-rpg/shared/dtos/campanha";
import { TipoCampanhaMembroPapelEnum } from "@contratados-rpg/shared/enums";

import { Icone } from "../../../../shared/icone/icone.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Esqueleto } from "../../../../shared/ui/esqueleto/esqueleto.component";
import { EstadoVazio } from "../../../../shared/ui/estado-vazio/estado-vazio.component";
import { AcervoService, type AgenteListado } from "../../../ficha/acervo.service";
import { CampanhaService } from "../../campanha.service";
import { CartaoCampanha } from "../../componentes/cartao-campanha/cartao-campanha.component";
import { EntrarPorCodigo } from "../../componentes/entrar-por-codigo/entrar-por-codigo.component";
import { JanelaCampanha } from "../../componentes/janela-campanha/janela-campanha.component";
import { CopiadorDeCodigo } from "../../copiar-codigo";

const PASSO_DO_RELOGIO = 30_000;

/** "Você mestra uma e joga em outra." */
function escreverResumo(campanhas: readonly CampanhaResumoDto[]): string {
  const contar = (procurado: TipoCampanhaMembroPapelEnum) =>
    campanhas.filter(({ papel }) => papel === procurado).length;
  const mestra = contar(TipoCampanhaMembroPapelEnum.MESTRE);
  const joga = contar(TipoCampanhaMembroPapelEnum.JOGADOR);
  const assiste = contar(TipoCampanhaMembroPapelEnum.ESPECTADOR);
  const partes = [
    mestra > 0 ? `mestra ${mestra === 1 ? "uma" : mestra}` : "",
    joga > 0 ? `joga em ${joga === 1 ? (mestra > 0 ? "outra" : "uma") : joga}` : "",
    assiste > 0 ? `assiste a ${assiste === 1 ? "uma" : assiste}` : "",
  ].filter(Boolean);
  if (partes.length === 0) return "";
  const ultima = partes.pop()!;
  return `Você ${partes.length > 0 ? `${partes.join(", ")} e ` : ""}${ultima}.`;
}

/** As campanhas 5.0.0 de quem entrou: abrir, criar e entrar por código. */
@Component({
  selector: "app-lista-campanhas-page",
  imports: [
    Botao, CartaoCampanha, EntrarPorCodigo, Esqueleto, EstadoVazio, Icone, JanelaCampanha,
  ],
  providers: [CopiadorDeCodigo],
  templateUrl: "./lista.page.html",
  styleUrl: "./lista.page.scss",
})
export class ListaCampanhasPage {
  private readonly servico = inject(CampanhaService);
  private readonly acervo = inject(AcervoService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly campanhas = signal<readonly CampanhaResumoDto[]>([]);
  protected readonly situacao = signal<"CARREGANDO" | "PRONTO" | "FALHOU">("CARREGANDO");
  protected readonly criando = signal(false);
  /** As fichas de cada cartão, por campanha. Chegam depois da lista, e sem elas o cartão vive. */
  protected readonly agentes = signal<ReadonlyMap<number, readonly AgenteListado[]>>(new Map());
  protected readonly agora = signal(Date.now());

  protected readonly resumo = computed(() => escreverResumo(this.campanhas()));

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
        this.carregarAgentes(campanhas);
      },
      error: () => this.situacao.set("FALHOU"),
    });
  }

  /**
   * A lista não traz as fichas. O Mestre lê o esquadrão de cada campanha dele, pelo mesmo pedido da
   * página dela; quem joga lê as próprias fichas uma vez só.
   */
  private carregarAgentes(campanhas: readonly CampanhaResumoDto[]): void {
    const guardar = (id: number, agentes: readonly AgenteListado[]) =>
      this.agentes.update((antes) => new Map(antes).set(id, agentes));
    for (const { id, papel, totalFichas } of campanhas) {
      if (papel !== TipoCampanhaMembroPapelEnum.MESTRE || totalFichas === 0) continue;
      this.servico.listarAgentes(id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: (agentes) => guardar(id, agentes),
        error: () => undefined,
      });
    }
    const jogadas = campanhas.filter(({ papel, minhaFichaResumo }) =>
      papel === TipoCampanhaMembroPapelEnum.JOGADOR && minhaFichaResumo !== null);
    if (jogadas.length === 0) return;
    this.acervo.listar().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (minhas) => {
        for (const { id } of jogadas) {
          guardar(id, minhas.filter(({ campanhaId }) => campanhaId === id));
        }
      },
      error: () => undefined,
    });
  }

  protected abrir({ id }: Pick<CampanhaEntradaDto, "id">): void {
    void this.router.navigate(["/campanhas", id]);
  }
}
