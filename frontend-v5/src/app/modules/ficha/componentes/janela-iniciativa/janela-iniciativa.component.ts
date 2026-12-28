import {
  Component, computed, inject, signal, type OnDestroy,
} from "@angular/core";
import { escreverFormula } from "@contratados-rpg/shared/motores/v5/comum";
import {
  rerolarDadoFormula, rolarFormula, type FormulaRoladaDto,
} from "@contratados-rpg/shared/motores/v5/rolagem";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { COMBATE_DA_FICHA } from "../../combate-da-ficha";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { JogoAgente } from "../../jogo-agente";
import { guardarFormula } from "../../resultado-guardado";
import { DadosRolados } from "../dados-rolados/dados-rolados.component";

/** A Iniciativa: os D6 da Destreza, e os que os Sentidos deixam rolar de novo. */
@Component({
  selector: "app-janela-iniciativa",
  imports: [Botao, DadosRolados],
  template: `
    <div class="formulario">
      @if (rolada(); as rolada) {
        <app-dados-rolados
          rotulo="Iniciativa"
          [dados]="rolada.dados"
          [fixo]="rolada.fixo"
          [total]="rolada.total"
          [tocaveis]="tocaveis()"
          (tocou)="rerolar($event)"
        />
        <p class="formulario__nota" role="status">{{ situacao() }}</p>
        <button
          app-botao
          variante="primario"
          tamanho="medio"
          type="button"
          class="formulario__salvar"
          (click)="jogo.fechar()"
        >
          Pronto
        </button>
      } @else {
        <p class="formulario__nota">{{ regra() }}</p>
        <button
          app-botao
          variante="primario"
          tamanho="medio"
          type="button"
          class="formulario__salvar"
          (click)="rolar()"
        >
          Rolar {{ escrita() }}
        </button>
      }
    </div>
  `,
  styleUrl: "../formulario-ficha.scss",
})
export class JanelaIniciativa implements OnDestroy {
  protected readonly jogo = inject(JogoAgente);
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
  protected readonly escrita = computed(() => escreverFormula(this.formula()));
  private readonly vezes = computed(() => this.agente()?.rerolagensIniciativa ?? 0);
  private readonly restam = computed(() => this.vezes()
    - (this.rolada()?.dados.filter(({ rerolado }) => rerolado).length ?? 0));
  protected readonly regra = computed(() => [
    this.agente()?.agePorUltimo && "Sem Destreza, o agente age por último.",
    this.vezes() > 0 ? `Depois de rolar, toque em até ${this.vezes()} `
      + `${this.vezes() === 1 ? "dado" : "dados"} para rolar de novo. Vale o resultado novo.`
      : "Os Sentidos do agente não dão rerolagem.",
  ].filter(Boolean).join(" "));
  protected readonly situacao = computed(() => {
    if (this.agente()?.agePorUltimo && !this.esperada()) return "O agente age por último.";
    const restam = this.restam();
    return restam > 0 && this.tocaveis().size > 0
      ? `Toque num dado para rolar de novo. ${restam === 1 ? "Resta 1" : `Restam ${restam}`}, `
        + "uma vez cada dado."
      : this.esperada() ? "Ao fechar, ela entra na ordem do combate." : "Diga o total ao Mestre.";
  });
  protected readonly tocaveis = computed(() => new Set(this.restam() <= 0 ? []
    : this.rolada()?.dados.flatMap(({ rerolado }, indice) => (rerolado ? [] : [indice]))));

  /** Só o resultado que ficou vai para a lista de rolagens e para o combate. */
  ngOnDestroy(): void {
    const rolada = this.rolada();
    if (!rolada) return;
    if (this.esperada()) this.combate!.dizerIniciativa(this.store.aberta()!.id, rolada.total);
    this.jogo.registrar({
      titulo: "Iniciativa", detalhe: this.escrita(), total: String(rolada.total),
      resultado: guardarFormula(rolada),
    });
  }

  protected rolar(): void {
    this.rolada.set(rolarFormula({ formula: this.formula() }));
  }

  protected rerolar(indice: number): void {
    this.rolada.update((rolada) => rolada && rerolarDadoFormula(rolada, indice));
  }
}
