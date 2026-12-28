import { Component, computed, inject, input } from "@angular/core";
import { somarFormulas } from "@contratados-rpg/shared/motores/v5/comum";
import { ARMAS, ITENS, NOME_PORTE } from "@contratados-rpg/shared/motores/v5/equipamento";
import {
  agruparBonus, calcularNumerosItem, NOME_ALCANCE, nomearTipoDano, type NumerosItemDto,
} from "@contratados-rpg/shared/motores/v5/ficha";
import type { AgenteItemDto } from "@contratados-rpg/shared/motores/v5/gravacao";

import { FichaAgenteStore } from "../../ficha-agente.store";
import { ehItemDoLivro, InventarioAgente, nomearItem } from "../../inventario-agente";
import { NumeroAvulso } from "../numero-avulso/numero-avulso.component";

/** O peso e o que um item faz nas mãos deste agente: dano, cura, bônus, alcance e porte. */
@Component({
  selector: "app-dados-item",
  imports: [NumeroAvulso],
  template: `
    @for (numero of dados().numeros; track numero.rotulo) {
      <span>
        {{ numero.rotulo }}&ngsp;<app-numero-avulso
          [conta]="numero.valor"
          [comSinal]="numero.soma"
          [titulo]="nome() + ': ' + numero.rotulo"
        />&ngsp;{{ numero.tipos }}
      </span>
    }
    <span>Peso&ngsp;<app-numero-avulso [conta]="peso()" [titulo]="nome() + ': Peso'" /></span>
    @for (nota of dados().notas; track nota) {
      <span>{{ nota }}</span>
    }
  `,
  styleUrl: "./dados-item.component.scss",
})
export class DadosItem {
  private readonly store = inject(FichaAgenteStore);
  private readonly inventario = inject(InventarioAgente);

  /** Da ficha ou da loja: o da loja entra na conta como se já fosse do agente. */
  readonly item = input.required<AgenteItemDto>();

  protected readonly nome = computed(() => nomearItem(this.item()));
  protected readonly peso = computed(() => this.inventario.pesar(this.item()));
  protected readonly dados = computed(() => {
    const { numeros, alcance, raio } = this.calcular(this.item());
    const { item } = this.item();
    const municao = item && ARMAS[item]?.municao;
    return {
      numeros: numeros.map((numero) => ({
        ...numero, tipos: numero.tipos.map(nomearTipoDano).join(" e "),
      })),
      notas: [
        alcance && `Alcance ${NOME_ALCANCE[alcance]}`,
        raio !== null && `Raio de ${raio} m`,
        item && ITENS[item].porte && NOME_PORTE[ITENS[item].porte!],
        municao && `Usa ${ITENS[municao].nome}`,
      ].filter((nota): nota is string => Boolean(nota)),
    };
  });

  private calcular(item: AgenteItemDto): NumerosItemDto {
    if (ehItemDoLivro(item)) {
      const agente = this.store.entrada();
      const calculado = this.store.agente();
      if (!agente || !calculado) return { numeros: [], alcance: null, raio: null };
      return calcularNumerosItem({ agente, calculado, item });
    }
    const { nome, bonus, ataque } = item.personalizado!;
    const somados = agruparBonus(bonus.map((linha) => ({ ...linha, origem: nome })));
    if (!ataque) return { numeros: somados, alcance: null, raio: null };
    return {
      alcance: ataque.alcance,
      raio: null,
      numeros: [{
        rotulo: "Dano",
        valor: somarFormulas([{ origem: nome, ...ataque.dano }]),
        tipos: ataque.tipo ? [ataque.tipo] : [],
        soma: false,
      }, ...somados],
    };
  }
}
