import { TestBed } from "@angular/core/testing";

import { NumeroDigitado } from "./numero-digitado.component";

describe("NumeroDigitado", () => {
  function montar(entradas: Record<string, unknown> = {}) {
    const tela = TestBed.createComponent(NumeroDigitado);
    const mudou = vi.fn();
    tela.componentInstance.mudou.subscribe(mudou);
    for (const [nome, valor] of Object.entries(
      { valor: 10, rotulo: "Prestígio", podeEditar: true, ...entradas },
    )) tela.componentRef.setInput(nome, valor);
    tela.detectChanges();
    const raiz = tela.nativeElement as HTMLElement;
    const campo = () => raiz.querySelector("input")!;
    return {
      mudou, raiz, campo,
      abrir: () => {
        raiz.querySelector("button")!.click();
        tela.detectChanges();
        campo().dispatchEvent(new Event("focus"));
      },
      teclar: (valor: string, key: string) => {
        campo().value = valor;
        campo().dispatchEvent(new KeyboardEvent("keydown", { key }));
        tela.detectChanges();
      },
    };
  }

  it("para nos limites e ignora o que não é número", () => {
    const { abrir, mudou, teclar } = montar({ min: -5, max: 50 });
    for (const valor of ["99", "-99", "", "10"]) {
      abrir();
      teclar(valor, "Enter");
    }
    expect(mudou.mock.calls).toEqual([[50], [-5]]);
  });

  it("depois do Esc, abre de novo com o valor da ficha", () => {
    const { abrir, campo, mudou, teclar } = montar();
    abrir();
    teclar("77", "Escape");
    expect(mudou).not.toHaveBeenCalled();
    abrir();
    expect(campo().value).toBe("10");
  });

  it("é só texto para quem não edita", () => {
    const { raiz } = montar({ podeEditar: false });
    expect(raiz.querySelector("button")).toBeNull();
    expect(raiz.textContent!.trim()).toBe("10");
  });
});
