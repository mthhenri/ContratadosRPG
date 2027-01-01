import { PatenteEnum } from "@contratados-rpg/shared/motores/v5/enums";

import { montarParte } from "../../testing/ficha-de-teste";
import { Dinheiro } from "./dinheiro.component";

describe("Dinheiro", () => {
  it("gasta e recebe pela janela", () => {
    const { clicar, ficha, ler, raiz, tela } = montarParte(Dinheiro);
    const inicio = ficha().estado.dinheiro;
    const digitar = (valor: number) => {
      const campo = raiz.querySelector<HTMLInputElement>("app-passo input")!;
      campo.value = String(valor);
      campo.dispatchEvent(new Event("input"));
      campo.dispatchEvent(new Event("change"));
      tela.detectChanges();
    };
    clicar("Gastar");
    digitar(100);
    raiz.querySelector<HTMLButtonElement>(".formulario__acoes button:last-child")!.click();
    tela.detectChanges();
    expect(ficha().estado.dinheiro).toBe(inicio - 100);
    clicar("Receber");
    digitar(250);
    raiz.querySelector<HTMLButtonElement>(".formulario__acoes button:last-child")!.click();
    tela.detectChanges();
    expect(ficha().estado.dinheiro).toBe(inicio + 150);
    expect(ler(".dinheiro__itens")).toContain("em itens");
  });

  it("muda o dinheiro no próprio lugar", () => {
    const { ficha, raiz, tela } = montarParte(Dinheiro);
    raiz.querySelector<HTMLButtonElement>(".dinheiro__saldo button")!.click();
    tela.detectChanges();
    const campo = raiz.querySelector<HTMLInputElement>(".dinheiro__saldo input")!;
    campo.value = "750";
    campo.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
    tela.detectChanges();
    expect(ficha().estado.dinheiro).toBe(750);
  });

  it("muda a dívida no próprio lugar", () => {
    const { ficha, raiz, tela } = montarParte(Dinheiro, { estado: { divida: 40 } });
    raiz.querySelector<HTMLButtonElement>(".dinheiro__divida button")!.click();
    tela.detectChanges();
    const campo = raiz.querySelector<HTMLInputElement>(".dinheiro__divida input")!;
    campo.value = "90";
    campo.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
    tela.detectChanges();
    expect(ficha().estado.divida).toBe(90);
  });

  it("diz o Limite de Crédito da patente e abre o que ele cobre", () => {
    const { clicar, ler, raiz } = montarParte(Dinheiro, { estado: { patente: PatenteEnum.VETERANO } });
    expect(ler(".dinheiro__credito")).toBe("Alto");
    clicar("Ver o Limite de Crédito");
    expect(raiz.querySelector(".credito__sua")!.textContent).toContain("Voo internacional");
  });

  it("quem só vê não gasta, mas lê o crédito", () => {
    const { raiz } = montarParte(Dinheiro, { podeEditar: false });
    expect(raiz.querySelector(".dinheiro__acoes")).toBeNull();
    expect(raiz.querySelector(".dinheiro__divida button")).toBeNull();
    expect(raiz.querySelector('[aria-label="Ver o Limite de Crédito"]')).not.toBeNull();
  });
});
