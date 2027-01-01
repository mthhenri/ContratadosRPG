import { ItemEnum } from "@contratados-rpg/shared/motores/v5/enums";

import { montarPasso } from "../../testing/rascunho-de-teste";
import { PassoEquipamento } from "./passo-equipamento.component";

/** Abre a loja por um dos botões do passo, traz o item e a fecha. */
function trazer(passo: ReturnType<typeof montarPasso>, porta: string, item: string): void {
  passo.clicar(porta);
  passo.clicar(item);
  passo.raiz.querySelector<HTMLElement>('dialog[open] [aria-label="Fechar"]')!.click();
  passo.tela.detectChanges();
}

describe("PassoEquipamento", () => {
  it("rola os 4D4, ou aceita a soma da mesa no lugar", () => {
    const { clicar, digitar, raiz, store } = montarPasso(PassoEquipamento);
    clicar("Rolar 4D4");
    const soma = store.criacao().dadosDinheiro!;
    expect(soma).toBeGreaterThanOrEqual(4);
    expect(soma).toBeLessThanOrEqual(16);
    expect(store.ficha()?.estado.dinheiro).toBe(1000 + soma * 250);
    expect(raiz.querySelector("app-dados-rolados")).not.toBeNull();
    digitar('[aria-label="Soma dos 4D4"]', soma === 7 ? "8" : "7");
    expect(raiz.querySelector("app-dados-rolados")).toBeNull();
    expect(store.criacao().dadosDinheiro).toBe(soma === 7 ? 8 : 7);
  });

  it("não gasta dinheiro no equipamento inicial, e gasta no que é comprado", () => {
    const passo = montarPasso(PassoEquipamento, { dadosDinheiro: 4 });
    const { raiz, store } = passo;
    trazer(passo, "Escolher equipamento inicial", "Pôr Leve");
    expect(store.ficha()?.estado.dinheiro).toBe(2000);
    expect(raiz.textContent).toContain("D$ 500 de 2.500");
    trazer(passo, "Comprar com o dinheiro", "Comprar Leve");
    const itens = store.ficha()!.escolhas.itens;
    expect(itens.map(({ inicial, item }) => [item, inicial ?? false])).toEqual([
      [ItemEnum.ARMA_LEVE, true], [ItemEnum.ARMA_LEVE, false],
    ]);
    expect(store.ficha()?.estado.dinheiro).toBe(1500);
  });

  it("devolve o preço inteiro do que foi comprado, e o inicial só sai", () => {
    const passo = montarPasso(PassoEquipamento, { dadosDinheiro: 4 });
    const { achar, clicar, raiz, store, tela } = passo;
    /** Abre o item e toca em Excluir, no menu dele. */
    const excluirLeve = () => {
      for (const seletor of [".inventario__linha", "[aria-label='Ações de Leve']", "[role=menuitem]:last-of-type"]) {
        raiz.querySelector<HTMLElement>(seletor)!.click();
        tela.detectChanges();
      }
    };
    trazer(passo, "Comprar com o dinheiro", "Comprar Leve");
    excluirLeve();
    clicar("Devolver por D$ 500");
    expect(store.ficha()?.escolhas.itens).toEqual([]);
    expect(store.ficha()?.estado.dinheiro).toBe(2000);

    trazer(passo, "Escolher equipamento inicial", "Pôr Leve");
    excluirLeve();
    expect(achar("Devolver por D$ 500")).toBeUndefined();
    clicar("Só tirar");
    clicar("Tem certeza?");
    expect(store.ficha()?.escolhas.itens).toEqual([]);
    expect(store.ficha()?.estado.dinheiro).toBe(2000);
  });
});
