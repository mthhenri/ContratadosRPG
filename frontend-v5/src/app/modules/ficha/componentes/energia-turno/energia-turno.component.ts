import { booleanAttribute, Component, computed, inject, input } from "@angular/core";

import { NumeroAgenteEnum } from "@contratados-rpg/shared/motores/v5/enums";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { JogoAgente } from "../../jogo-agente";
import { MarcasHabilidade } from "../../marcas-habilidade";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { ContasAbertasService } from "../conta-aberta/contas-abertas.service";

/** Quanto do limite do turno já foi, e o botão que gasta tudo o que está marcado. */
@Component({
  selector: "app-energia-turno",
  imports: [AvisoFicha, Botao],
  template: `
    <!-- Na criação não há turno para gastar. -->
    @if (!criando) {
      <button
        app-botao
        variante="secundario"
        estilo="texto"
        tamanho="pequeno"
        type="button"
        class="turno-energia__conta"
        aria-haspopup="dialog"
        (click)="explicar()"
      >
        <span><strong>{{ gasto() + marcas.total() }}</strong> de {{ limite() }} no turno</span>
      </button>
      @if (podeEditar() && marcas.usos().length > 0) {
        <button app-botao variante="primario" tamanho="pequeno" type="button" (click)="marcas.gastar()">
          {{ marcas.total() > 0 ? "Gastar " + marcas.total() : "Usar" }}
        </button>
      }
      @if (comNovoTurno() && podeEditar() && jogo.temNovoTurno()) {
        <button
          app-botao
          variante="secundario"
          estilo="contorno"
          tamanho="pequeno"
          type="button"
          (click)="jogo.novoTurno()"
        >
          Novo turno
        </button>
      }
      @if (marcas.avisos().length > 0) {
        <app-aviso-ficha class="turno-energia__aviso">{{ marcas.avisos().join(" ") }}</app-aviso-ficha>
      }
    }
  `,
  styleUrl: "./energia-turno.component.scss",
})
export class EnergiaTurno {
  private readonly store = inject(FichaAgenteStore);
  protected readonly jogo = inject(JogoAgente);
  /** Na barra do celular, o turno passa dali mesmo. */
  readonly comNovoTurno = input(false, { transform: booleanAttribute });
  protected readonly marcas = inject(MarcasHabilidade);
  private readonly contas = inject(ContasAbertasService);
  protected readonly podeEditar = this.store.podeEditar;
  protected readonly criando = this.store.criando;
  protected readonly gasto = computed(() => this.store.ficha()?.estado.gastoTurno ?? 0);
  protected readonly limite = computed(() => this.store.agente()?.limiteGasto.total ?? 0);

  /** De onde vem o limite, e quanto dele já foi. */
  protected explicar(): void {
    this.contas.abrir({ numero: NumeroAgenteEnum.LIMITE_GASTO });
  }
}
