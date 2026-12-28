import { TestBed } from "@angular/core/testing";

import { Escolha } from "./escolha.component";

describe("Escolha", () => {
  it("avisa a escolha e só a mostra se o valor recebido mudar", () => {
    const tela = TestBed.createComponent(Escolha);
    const escolheu = vi.fn();
    tela.componentInstance.escolheu.subscribe(escolheu);
    tela.componentRef.setInput("rotulo", "Grau");
    tela.componentRef.setInput("opcoes", [{ valor: "B", rotulo: "Dois" }]);
    tela.componentRef.setInput("valor", "");
    tela.detectChanges();
    const controle = tela.componentInstance["controle"];
    controle.setValue("B");
    expect(escolheu).toHaveBeenCalledExactlyOnceWith("B");
    expect(controle.value).toBe("");
    tela.componentRef.setInput("valor", "B");
    tela.detectChanges();
    expect(controle.value).toBe("B");
    expect(escolheu).toHaveBeenCalledOnce();
  });
});
