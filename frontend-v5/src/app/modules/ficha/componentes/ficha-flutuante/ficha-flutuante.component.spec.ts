import { TestBed } from "@angular/core/testing";

import { montarTela } from "../../testing/ficha-de-teste";
import { usarFichaFalsa } from "../../testing/ficha-na-mesa-falsa";
import { FichaFlutuante } from "./ficha-flutuante.component";

describe("FichaFlutuante", () => {
  function montar(largura = 1920) {
    vi.stubGlobal("innerWidth", largura);
    vi.stubGlobal("innerHeight", 900);
    vi.stubGlobal("matchMedia", (corte: string) => ({
      matches: largura <= Number(/\d+/.exec(corte)![0]),
      addEventListener: () => undefined, removeEventListener: () => undefined,
    }));
    usarFichaFalsa(FichaFlutuante);
    const montada = montarTela(FichaFlutuante, { id: 10, campanhaId: 7 });
    const mover = (tipo: string, x: number, y: number) => {
      (tipo === "pointerdown"
        ? montada.raiz.querySelector(".ficha-flutuante__redimensionar")! : window)
        .dispatchEvent(new MouseEvent(tipo, { clientX: x, clientY: y, button: 0 }));
      montada.tela.detectChanges();
    };
    return { ...montada, ficha: () => montada.ler("app-ficha-na-mesa"), mover };
  }

  afterEach(() => vi.unstubAllGlobals());

  it("mostra a ficha em duas colunas e, encolhida, em uma", () => {
    const { ficha, mover } = montar();
    expect(ficha()).toBe("ficha 10");
    mover("pointerdown", 1300, 700);
    mover("pointermove", 900, 700);
    expect(ficha()).toBe("ficha 10 estreita");
    mover("pointerup", 900, 700);
    mover("pointermove", 1500, 700);
    expect(ficha()).toBe("ficha 10 estreita");
  });

  it("outra ficha na mesma janela começa do zero", () => {
    const { ficha, raiz, tela } = montar();
    const antes = raiz.querySelector("app-ficha-na-mesa");
    tela.componentRef.setInput("id", 30);
    tela.detectChanges();
    expect(ficha()).toBe("ficha 30");
    expect(raiz.querySelector("app-ficha-na-mesa")).not.toBe(antes);
  });

  it("maximiza e volta, e no celular é uma folha sem o tamanho para mexer", () => {
    const { achar, clicar, raiz } = montar();
    clicar("Maximizar a ficha");
    expect(raiz.querySelector(".ficha-flutuante__redimensionar")).toBeNull();
    clicar("Restaurar o tamanho da ficha");
    expect(achar("Maximizar a ficha")).toBeDefined();
    TestBed.resetTestingModule();
    const celular = montar(360);
    expect(celular.ficha()).toBe("ficha 10 estreita");
    expect(celular.achar("Maximizar a ficha")).toBeUndefined();
  });

  it("fecha pelo botão", () => {
    const { clicar, tela } = montar();
    const fechou = vi.fn();
    tela.componentInstance.fechou.subscribe(fechou);
    clicar("Fechar Agente");
    expect(fechou).toHaveBeenCalledOnce();
  });
});
