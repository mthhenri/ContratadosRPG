import { Component, computed, inject, signal } from "@angular/core";
import { DADOS_DINHEIRO_INICIAL } from "@contratados-rpg/shared/motores/v5/carreira";
import { sortearDado } from "@contratados-rpg/shared/motores/v5/comum";
import { EQUIPAMENTO_INICIAL } from "@contratados-rpg/shared/motores/v5/equipamento";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { Stat, StatValor } from "../../../../shared/ui/stat/stat.component";
import { StepInput } from "../../../../shared/ui/stepper/step-input.component";
import { formatarDinheiro, formatarNumero } from "../../formatar-numero";
import { InventarioAgente, type EntradaItem } from "../../inventario-agente";
import { RascunhoAgenteStore } from "../../rascunho-agente.store";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { DadosRolados, type DadoNaMesa } from "../dados-rolados/dados-rolados.component";
import { Inventario } from "../inventario/inventario.component";
import { Loja } from "../loja/loja.component";
import { NumeroAvulso } from "../numero-avulso/numero-avulso.component";

const { faces, quantidade } = DADOS_DINHEIRO_INICIAL;

/** O dinheiro com que o agente começa, o equipamento inicial e as compras. */
@Component({
  selector: "app-passo-equipamento",
  imports: [
    AvisoFicha, Botao, Cartao, DadosRolados, Inventario, Loja, NumeroAvulso, Stat, StatValor,
    StepInput,
  ],
  templateUrl: "./passo-equipamento.component.html",
  styleUrls: ["../formulario-ficha.scss", "./passo-equipamento.component.scss"],
})
export class PassoEquipamento {
  protected readonly store = inject(RascunhoAgenteStore);
  private readonly inventario = inject(InventarioAgente);

  protected readonly SOMA_MINIMA = quantidade;
  protected readonly SOMA_MAXIMA = quantidade * faces;
  protected readonly LIMITE = EQUIPAMENTO_INICIAL;
  protected readonly formatarDinheiro = formatarDinheiro;
  protected readonly formatarNumero = formatarNumero;

  protected readonly soma = computed(() => this.store.criacao().dadosDinheiro);
  protected readonly dinheiro = computed(() => this.store.calculada().dinheiro);
  protected readonly resta = this.inventario.dinheiro;
  protected readonly inicial = computed(() => {
    const { custo, peso } = this.inventario.inicial();
    return {
      custo: formatarDinheiro(custo), peso: formatarNumero(peso),
      passou: custo > EQUIPAMENTO_INICIAL.custo || peso > EQUIPAMENTO_INICIAL.peso,
    };
  });
  /** Só enquanto o passo está na tela: o que vale é a soma. */
  protected readonly rolados = signal<readonly DadoNaMesa[]>([]);
  protected readonly loja = signal<EntradaItem | null>(null);

  protected rolar(): void {
    const dados = Array.from({ length: quantidade }, () => ({ faces, valor: sortearDado(faces) }));
    this.rolados.set(dados);
    this.store.mudarCriacao({
      dadosDinheiro: dados.reduce((soma, { valor }) => soma + valor, 0),
    });
  }

  /** O que saiu na mesa vale mais que o que o site rolou. */
  protected digitar(soma: number): void {
    if (soma === this.soma()) return;
    this.rolados.set([]);
    this.store.mudarCriacao({ dadosDinheiro: soma });
  }
}
