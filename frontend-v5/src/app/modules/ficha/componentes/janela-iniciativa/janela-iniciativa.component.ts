import {
  Component, computed, inject, signal, type OnDestroy, type OnInit,
} from "@angular/core";
import { escreverFormula } from "@contratados-rpg/shared/motores/v5/comum";
import {
  rerolarDadoFormula, rolarFormula, type FormulaRoladaDto,
} from "@contratados-rpg/shared/motores/v5/rolagem";

import { COMBATE_DA_FICHA } from "../../combate-da-ficha";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { JogoAgente } from "../../jogo-agente";
import { guardarFormula } from "../../resultado-guardado";
import { DadosRolados } from "../dados-rolados/dados-rolados.component";

/** A Iniciativa: os D6 da Destreza, e os que os Sentidos deixam rolar de novo. */
@Component({
  selector: "app-janela-iniciativa",
  imports: [DadosRolados],
  template: `
    @if (rolada(); as rolada) {
      <div class="formulario">
        <app-dados-rolados
          rotulo="Iniciativa"
          [dados]="rolada.dados"
          [fixo]="rolada.fixo"
          [total]="rolada.total"
          [tocaveis]="tocaveis()"
          (tocou)="rerolar($event)"
        />
        <p class="formulario__nota" role="status">{{ situacao() }}</p>
      </div>
    }
  `,
  styleUrl: "../formulario-ficha.scss",
})
export class JanelaIniciativa implements OnInit, OnDestroy {
  private readonly jogo = inject(JogoAgente);
  private readonly store = inject(FichaAgenteStore);
  private readonly agente = this.store.agente;
  private readonly combate = inject(COMBATE_DA_FICHA, { optional: true });
  /** O combate espera a Iniciativa deste agente; uma rolagem depois disso é só dele. */
  private readonly esperada = computed(() => {
    const ficha = this.store.aberta();
    return ficha !== null && Boolean(this.combate?.achar(ficha.id)?.semIniciativa);
  });

  protected readonly rolada = signal<FormulaRoladaDto | null>(null);
  private readonly formula = computed(() => ({
    dados: [{ quantidade: Math.max(0, this.agente()?.dadosIniciativa.total ?? 0), faces: 6 }],
    fixo: this.agente()?.valorIniciativa.total ?? 0,
  }));
  private readonly escrita = computed(() => escreverFormula(this.formula()));
  private readonly vezes = computed(() => this.agente()?.rerolagensIniciativa ?? 0);
  private readonly restam = computed(() => this.vezes()
    - (this.rolada()?.dados.filter(({ rerolado }) => rerolado).length ?? 0));
  /** O total já foi para a lista, e se o combate o esperava. */
  private entregue = false;
  private readonly entrou = signal(false);
  protected readonly situacao = computed(() => {
    if (this.entrou()) return "Entrou na ordem do combate.";
    if (this.agente()?.agePorUltimo && !this.esperada()) return "O agente age por último.";
    const restam = this.restam();
    return restam > 0 && this.tocaveis().size > 0
      ? `Toque num dado para rolar de novo. ${restam === 1 ? "Resta 1" : `Restam ${restam}`}, `
        + "uma vez cada dado."
      : this.esperada() ? "Ao fechar, ela entra na ordem do combate." : "Diga o total ao Mestre.";
  });
  protected readonly tocaveis = computed(() => new Set(this.restam() <= 0 ? []
    : this.rolada()?.dados.flatMap(({ rerolado }, indice) => (rerolado ? [] : [indice]))));

  /** O toque que abriu já rola. */
  ngOnInit(): void {
    if (!this.agente()) return;
    this.rolada.set(rolarFormula({ formula: this.formula() }));
    this.entregarSeAcabou();
  }

  ngOnDestroy(): void {
    this.entregar();
  }

  protected rerolar(indice: number): void {
    this.rolada.update((rolada) => rolada && rerolarDadoFormula(rolada, indice));
    this.entregarSeAcabou();
  }

  /** Sem mais o que escolher, o total vale já, mesmo com o cartão à vista. */
  private entregarSeAcabou(): void {
    if (this.tocaveis().size === 0) this.entregar();
  }

  /** Só o resultado que ficou vai para a lista de rolagens e para o combate. */
  private entregar(): void {
    const rolada = this.rolada();
    if (!rolada || this.entregue) return;
    this.entregue = true;
    if (this.esperada()) {
      this.entrou.set(true);
      this.combate!.dizerIniciativa(this.store.aberta()!.id, rolada.total);
    }
    this.jogo.registrar({
      titulo: "Iniciativa", detalhe: this.escrita(), total: String(rolada.total),
      resultado: guardarFormula(rolada),
    });
  }
}
