import { booleanAttribute, Component, computed, input, output } from "@angular/core";
import type { NumeroAlvoDto } from "@contratados-rpg/shared/motores/v5/comum";

import { HoldRepeat } from "../../../../shared/hold-repeat/hold-repeat.directive";
import { Icone, type IconeNome } from "../../../../shared/icone/icone.component";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";
import { NumeroDigitado } from "../numero-digitado/numero-digitado.component";
import { NumeroFicha } from "../numero-ficha/numero-ficha.component";

/**
 * Um recurso da ficha: quanto há agora, o máximo com a conta dele, a barra e os passos. A mudança
 * sai sempre como diferença, para duas pessoas poderem mexer ao mesmo tempo (m13-08).
 */
@Component({
  selector: "app-linha-vital",
  imports: [BotaoIcone, HoldRepeat, Icone, NumeroDigitado, NumeroFicha],
  templateUrl: "./linha-vital.component.html",
  styleUrl: "./linha-vital.component.scss",
  host: {
    "[class]": "'linha-vital--' + cor()",
    "[class.linha-vital--empilhada]": "empilhada()",
  },
})
export class LinhaVital {
  readonly rotulo = input.required<string>();
  readonly icone = input.required<IconeNome>();
  readonly cor = input.required<"vida" | "energia" | "turno">();
  readonly atual = input.required<number>();
  /** O número que serve de máximo. */
  readonly alvo = input.required<NumeroAlvoDto>();
  readonly maximo = input.required<number>();
  readonly minimo = input(0);
  /** Se o atual para no máximo. O gasto do turno passa dele, com aviso. */
  readonly parar = input(true);
  readonly podeEditar = input.required<boolean>();
  /** O número debaixo do nome, com os botões de quem usa ao lado dele. */
  readonly empilhada = input(false, { transform: booleanAttribute });
  readonly rotuloMenos = input.required<string>();
  readonly rotuloMais = input.required<string>();
  readonly somou = output<number>();

  protected readonly teto = computed(() => (this.parar() ? this.maximo() : 9999));
  protected readonly parte = computed(() => {
    const maximo = this.maximo();
    return maximo > 0 ? Math.min(100, Math.max(0, (this.atual() / maximo) * 100)) : 0;
  });

  protected somar(diferenca: number): void {
    const depois = this.atual() + diferenca;
    if (depois >= this.minimo() && depois <= this.teto()) this.somou.emit(diferenca);
  }
}
