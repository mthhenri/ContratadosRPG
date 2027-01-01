import { Component, signal, viewChild } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { ATRIBUTOS } from "@contratados-rpg/shared/motores/v5/atributos";
import type { Atributos } from "@contratados-rpg/shared/motores/v5/atributos";

import { MontadorRolagem } from "./montador-rolagem.component";

const ZERADOS = Object.fromEntries(ATRIBUTOS.map((atributo) => [atributo, 0])) as Atributos;

@Component({
  imports: [MontadorRolagem],
  template: `
    <app-montador-rolagem
      [(formula)]="formula"
      [ambiente]="ambiente"
      (rolar)="rolagens = rolagens + 1"
    />
  `,
})
class Hospedeiro {
  readonly formula = signal("");
  readonly ambiente = { atributos: ZERADOS, nivel: 1 };
  readonly montador = viewChild.required(MontadorRolagem);
  rolagens = 0;
}

async function montar() {
  const fixture = TestBed.createComponent(Hospedeiro);
  await fixture.whenStable();
  fixture.componentInstance.montador().alternar();
  await fixture.whenStable();
  const raiz = fixture.nativeElement as HTMLElement;
  const tocar = async (nome: string) => {
    const botao = Array.from(raiz.querySelectorAll("button")).find((candidato) =>
      (candidato.getAttribute("aria-label") ?? candidato.textContent?.trim()) === nome);
    botao!.click();
    await fixture.whenStable();
  };
  return { fixture, raiz, tocar, hospedeiro: fixture.componentInstance };
}

describe("MontadorRolagem", () => {
  afterEach(() => localStorage.clear());

  it("monta o dano pelos botões e desfaz um passo de cada vez", async () => {
    const { tocar, hospedeiro } = await montar();

    await tocar("Dano de arma");
    expect(hospedeiro.formula()).toBe("2D6 + FOR [Físico]");

    await tocar("Adicionar d8");
    expect(hospedeiro.formula()).toBe("2D6 + FOR + 1D8 [Físico]");

    await tocar("Desfazer");
    expect(hospedeiro.formula()).toBe("2D6 + FOR [Físico]");
  });

  it("guarda a fórmula de cada modelo ao trocar e voltar", async () => {
    const { tocar, hospedeiro, raiz } = await montar();

    await tocar("Dados livres");
    await tocar("Adicionar d6");
    await tocar("Dano de arma");
    expect(raiz.textContent).toContain('A fórmula de "Dados livres" continua guardada');

    await tocar("Dados livres");
    expect(hospedeiro.formula()).toBe("1D6");
  });

  it("avisa o que não leu e não deixa rolar", async () => {
    const { fixture, raiz, hospedeiro } = await montar();

    hospedeiro.formula.set("2d6 + abc");
    await fixture.whenStable();

    expect(raiz.querySelector(".montador__invalida")?.textContent).toContain("abc");
    expect(raiz.querySelector<HTMLButtonElement>(".montador__rolar")!.disabled).toBe(true);
    expect(hospedeiro.rolagens).toBe(0);
  });
});
