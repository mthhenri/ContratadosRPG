import { Component, computed, inject } from "@angular/core";

import { DescansoEnum } from "@contratados-rpg/shared/motores/v5/enums";
import { calcularGanhoDescanso } from "@contratados-rpg/shared/motores/v5/gravacao";

import { Icone } from "../../../../shared/icone/icone.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { formatarNumero } from "../../formatar-numero";
import { InventarioAgente } from "../../inventario-agente";
import { JogoAgente } from "../../jogo-agente";
import { TIPOS_DESCANSO } from "./tipos-descanso";

/** O descanso, onde Vida, Energia e a maioria das condições voltam. */
@Component({
  selector: "app-descanso",
  imports: [Botao, Cartao, Icone],
  templateUrl: "./descanso.component.html",
  styleUrl: "./descanso.component.scss",
})
export class Descanso {
  private readonly store = inject(FichaAgenteStore);
  private readonly inventario = inject(InventarioAgente);
  private readonly jogo = inject(JogoAgente);

  protected readonly podeEditar = this.store.podeEditar;

  /** O que cada tipo devolve em campo, sem refeição; o resto se diz na janela. */
  protected readonly tipos = computed(() => {
    const ficha = this.store.ficha();
    if (!ficha) return [];
    const equipamentoDescanso = this.inventario.temEquipamentoDescanso();
    return TIPOS_DESCANSO.map((opcao) => {
      const { energia, vida } = calcularGanhoDescanso({
        ficha,
        descanso: { tipo: opcao.tipo, equipamentoDescanso },
      });
      return { ...opcao, energia: formatarNumero(energia), vida: formatarNumero(vida) };
    });
  });

  protected descansar(tipo: DescansoEnum): void {
    this.jogo.abrir({ janela: "DESCANSO", tipo });
  }
}
