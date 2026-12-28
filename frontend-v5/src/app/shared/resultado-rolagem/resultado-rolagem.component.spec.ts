import { TestBed } from "@angular/core/testing";
import type { RolagemResumoDto } from "@contratados-rpg/shared/dtos/rolagem";

import { ResultadoRolagem } from "./resultado-rolagem.component";

type Resultado = RolagemResumoDto["resultado"];

describe("ResultadoRolagem", () => {
  function montar(resultado: Partial<Resultado>): HTMLElement {
    const tela = TestBed.createComponent(ResultadoRolagem);
    tela.componentRef.setInput(
      "resultado", { dados: [], atributos: [], constante: 0, total: 0, ...resultado },
    );
    tela.detectChanges();
    return tela.nativeElement as HTMLElement;
  }

  it("num teste, risca os dados que não valeram e mostra o valor fixo", () => {
    const raiz = montar({
      dados: [{ sinal: 1, faces: 20, valores: [7, 12, 12], mantidos: [12], subtotal: 12 }],
      constante: 3, total: 15,
    });
    const dados = [...raiz.querySelectorAll(".resultado-rolagem__dado")];
    expect(dados.map((dado) => dado.getAttribute("aria-label")))
      .toEqual(["7 (não valeu)", null, "12 (não valeu)"]);
    expect(raiz.querySelector(".resultado-rolagem__total")!.textContent!.trim()).toBe("15");
    expect(raiz.querySelector(".resultado-rolagem__fixo")!.textContent).toBe("+ 3");
    expect(raiz.querySelector(".resultado-rolagem__critico")).toBeNull();
  });

  it("no dano crítico, todos os dados valem e o crítico aparece sem multiplicar", () => {
    const raiz = montar({
      dados: [{ sinal: 1, faces: 8, valores: [8, 8], subtotal: 16 }], constante: -2, total: 14,
      critico: true,
    });
    expect(raiz.querySelectorAll(".resultado-rolagem__dado--descartado")).toHaveLength(0);
    expect(raiz.querySelector(".resultado-rolagem__critico")!.textContent).toBe("crítico");
    expect(raiz.querySelector(".resultado-rolagem__fixo")!.textContent).toBe("− 2");
  });
});
