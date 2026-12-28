import { Component, computed, inject } from "@angular/core";
import { NIVEL_MAXIMO } from "@contratados-rpg/shared/motores/v5/atributos";
import {
  obterOrdemPatente,
  obterPatente,
  obterPatentePorPrestigio,
  PATENTES,
} from "@contratados-rpg/shared/motores/v5/carreira";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Stat, StatValor } from "../../../../shared/ui/stat/stat.component";
import { StepInput } from "../../../../shared/ui/stepper/step-input.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { Escolha } from "../escolha/escolha.component";
import { NumeroDigitado } from "../numero-digitado/numero-digitado.component";

/** Nível, Prestígio, Patente e dinheiro. */
@Component({
  selector: "app-carreira",
  imports: [AvisoFicha, Botao, Escolha, NumeroDigitado, Stat, StatValor, StepInput],
  templateUrl: "./carreira.component.html",
  styleUrl: "./carreira.component.scss",
})
export class Carreira {
  private readonly store = inject(FichaAgenteStore);

  protected readonly podeEditar = this.store.podeEditar;
  protected readonly nivel = computed(() => this.store.ficha()?.escolhas.nivel ?? 0);
  protected readonly estado = computed(() => this.store.ficha()?.estado ?? null);
  protected readonly NIVEL_MAXIMO = NIVEL_MAXIMO;
  protected readonly patentes = PATENTES.map(({ patente, nome }) => ({
    valor: patente, rotulo: nome,
  }));

  protected readonly nomePatente = computed(() => {
    const estado = this.estado();
    return estado ? obterPatente(estado.patente).nome : "";
  });

  /** A Patente que o Prestígio dá, quando não é a que o agente tem. */
  protected readonly diferenca = computed(() => {
    const estado = this.estado();
    if (!estado) return null;
    const { patente, nome } = obterPatentePorPrestigio(estado.prestigio);
    if (patente === estado.patente) return null;
    return {
      nome,
      patente,
      caiu: obterOrdemPatente(patente) < obterOrdemPatente(estado.patente),
    };
  });

  protected definirNivel(valor: number): void {
    if (valor !== this.nivel()) {
      this.store.mudar({ tipo: "DEFINIR", parte: "escolhas.nivel", valor });
    }
  }

  protected somar(campo: "prestigio" | "dinheiro" | "divida", novo: number): void {
    const estado = this.estado();
    if (!estado) return;
    const diferenca = novo - estado[campo];
    this.store.mudar({ tipo: "SOMAR", parte: `estado.${campo}`, diferenca });
  }

  protected definirPatente(valor: string): void {
    this.store.mudar(
      { tipo: "DEFINIR", parte: "estado.patente", valor },
      { tipo: "DEFINIR", parte: "estado.segundaChanceUsada", valor: false },
    );
  }
}
