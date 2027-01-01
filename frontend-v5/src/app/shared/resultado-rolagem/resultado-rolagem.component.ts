import { Component, computed, input } from "@angular/core";
import type { RolagemResumoDto } from "@contratados-rpg/shared/dtos/rolagem";

import { corDoDano, DanosRolados } from "../danos-rolados/danos-rolados.component";
import { Icone, type IconeNome } from "../icone/icone.component";

type Resultado = RolagemResumoDto["resultado"];
type Dados = Resultado["dados"][number];

const ICONE_POR_FACES: Readonly<Record<number, IconeNome>> = {
  2: "d2", 3: "d3", 4: "d4", 6: "d6", 8: "d8", 10: "d10", 12: "d12", 20: "d20", 100: "d100",
};

/** O total de uma rolagem, com cada dado que saiu. */
@Component({
  selector: "app-resultado-rolagem",
  imports: [DanosRolados, Icone],
  templateUrl: "./resultado-rolagem.component.html",
  styleUrl: "./resultado-rolagem.component.scss",
})
export class ResultadoRolagem {
  readonly resultado = input.required<Resultado>();
  /** A cor da ficha pinta o total. Sem ela, vale a cor do tema. */
  readonly corFicha = input<string | null | undefined>(null);

  protected readonly grupos = computed(() => this.resultado().dados.map((dado) => ({
    icone: ICONE_POR_FACES[dado.faces] ?? null, dados: marcarQueValem(dado),
    cor: corDoDano(dado.codigoDano),
  })));
  protected readonly fixo = computed(() => {
    const { constante } = this.resultado();
    return constante === 0 ? "" : `${constante < 0 ? "−" : "+"} ${Math.abs(constante)}`;
  });
}

/** Quais dados entraram na conta. Num teste, só um vale. */
function marcarQueValem({ valores, mantidos }: Dados): readonly {
  readonly valor: number; readonly vale: boolean;
}[] {
  if (!mantidos) return valores.map((valor) => ({ valor, vale: true }));
  const restam = [...mantidos];
  return valores.map((valor) => {
    const posicao = restam.indexOf(valor);
    if (posicao >= 0) restam.splice(posicao, 1);
    return { valor, vale: posicao >= 0 };
  });
}
