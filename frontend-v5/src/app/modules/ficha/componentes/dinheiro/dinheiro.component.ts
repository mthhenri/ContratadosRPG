import { Component, computed, inject, signal } from "@angular/core";
import {
  FAIXAS_CREDITO, obterPatente,
} from "@contratados-rpg/shared/motores/v5/carreira";

import { Icone } from "../../../../shared/icone/icone.component";
import { Tooltip } from "../../../../shared/tooltip/tooltip.directive";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { formatarDinheiro } from "../../formatar-numero";
import { InventarioAgente } from "../../inventario-agente";
import { JanelaCredito } from "../janela-credito/janela-credito.component";
import { NumeroDigitado } from "../numero-digitado/numero-digitado.component";
import { Passo } from "../passo/passo.component";

/** O dinheiro, a dívida e o crédito do agente, e a janela de gastar ou receber. */
@Component({
  selector: "app-dinheiro",
  imports: [
    Botao, Cartao, Icone, JanelaCredito, Modal, NumeroDigitado, Passo, Tooltip,
  ],
  templateUrl: "./dinheiro.component.html",
  styleUrls: ["../formulario-ficha.scss", "./dinheiro.component.scss"],
})
export class Dinheiro {
  private readonly store = inject(FichaAgenteStore);
  private readonly inventario = inject(InventarioAgente);

  protected readonly podeEditar = this.store.podeEditar;
  protected readonly acao = signal<"GASTAR" | "RECEBER" | null>(null);
  protected readonly quanto = signal(0);
  protected readonly vendoCredito = signal(false);
  protected readonly estado = computed(() => this.store.ficha()?.estado ?? null);
  protected readonly credito = computed(() => {
    const estado = this.estado();
    if (!estado) return "";
    const { limiteCredito } = obterPatente(estado.patente);
    return FAIXAS_CREDITO.find(({ limite }) => limite === limiteCredito)!.nome;
  });
  protected readonly dinheiro = computed(() => this.inventario.dinheiro());
  protected readonly saldo = computed(() => formatarDinheiro(this.dinheiro()));
  protected readonly emItens = computed(() => formatarDinheiro(this.inventario.itens().reduce(
    (soma, item) => soma + this.inventario.calcularPreco(item).total * item.quantidade, 0,
  )));
  protected readonly depois = computed(
    () => formatarDinheiro(this.inventario.dinheiro() + this.diferenca()),
  );

  protected abrir(acao: "GASTAR" | "RECEBER"): void {
    this.quanto.set(0);
    this.acao.set(acao);
  }

  protected mudarDinheiro(novo: number): void {
    const diferenca = novo - this.dinheiro();
    this.store.mudar({ tipo: "SOMAR", parte: "estado.dinheiro", diferenca });
  }

  protected mudarDivida(novo: number): void {
    const diferenca = novo - (this.estado()?.divida ?? 0);
    this.store.mudar({ tipo: "SOMAR", parte: "estado.divida", diferenca });
  }

  protected aplicar(): void {
    this.store.mudar({ tipo: "SOMAR", parte: "estado.dinheiro", diferenca: this.diferenca() });
    this.acao.set(null);
  }

  private diferenca(): number {
    return this.acao() === "GASTAR" ? -this.quanto() : this.quanto();
  }
}
