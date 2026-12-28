import { DatePipe } from "@angular/common";
import { Component, computed, inject, output } from "@angular/core";
import { listarFaltasFicha } from "@contratados-rpg/shared/motores/v5/criacao";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Chip } from "../../../../shared/ui/chip/chip.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";

/** No topo de uma ficha trazida da 4.1.4: que ela é um teste, desde quando e o que falta nela. */
@Component({
  selector: "app-faixa-copia",
  imports: [AvisoFicha, Botao, Chip, DatePipe],
  templateUrl: "./faixa-copia.component.html",
  styleUrl: "./faixa-copia.component.scss",
})
export class FaixaCopia {
  private readonly store = inject(FichaAgenteStore);

  readonly pediuParte = output<"HABILIDADES" | "HISTORIA">();

  protected readonly data = computed(() => this.store.aberta()?.copiaDe?.data);
  protected readonly faltas = computed(() => {
    const ficha = this.store.ficha();
    if (!ficha || !this.store.podeEditar()) return null;
    const { habilidades, origem, peculiaridade, personalidade } = listarFaltasFicha(ficha);
    const nomes = [
      habilidades > 0 && `${habilidades} ${habilidades === 1 ? "habilidade" : "habilidades"}`,
      peculiaridade && "a Peculiaridade",
      personalidade && "a Personalidade",
      origem && "a Origem",
    ].filter((nome): nome is string => Boolean(nome));
    if (nomes.length === 0) return null;
    const varias = nomes.length > 1 || habilidades > 1;
    const lista = [nomes.slice(0, -1).join(", "), nomes.at(-1)].filter(Boolean).join(" e ");
    return {
      texto: `${varias ? "Faltam" : "Falta"} ${lista}.`,
      partes: [
        ...(habilidades > 0 || peculiaridade || personalidade
          ? [{ valor: "HABILIDADES", rotulo: "Habilidades" } as const] : []),
        ...(origem ? [{ valor: "HISTORIA", rotulo: "História" } as const] : []),
      ],
    };
  });
}
