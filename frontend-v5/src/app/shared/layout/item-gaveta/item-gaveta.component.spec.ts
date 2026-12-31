import { provideHttpClient } from "@angular/common/http";
import { provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";

import type { ItemNavegacao } from "../navegacao/gavetas";
import { ItemGaveta } from "./item-gaveta.component";

describe("ItemGaveta", () => {
  function montar(item: ItemNavegacao) {
    TestBed.configureTestingModule({
      imports: [ItemGaveta],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    const fixture = TestBed.createComponent(ItemGaveta);
    fixture.componentRef.setInput("item", item);
    const escolhido = vi.fn();
    const sair = vi.fn();
    fixture.componentInstance.escolhido.subscribe(escolhido);
    fixture.componentInstance.sair.subscribe(sair);
    fixture.detectChanges();
    return { raiz: fixture.nativeElement as HTMLElement, escolhido, sair };
  }

  it("com rota é um link, com a nota ao lado", () => {
    const { raiz } = montar({
      rotulo: "Novidades",
      icone: "anotacoes",
      rota: ["/patchnotes"],
      nota: "v1.0.0",
    });

    expect(raiz.querySelector("a")?.getAttribute("href")).toBe("/patchnotes");
    expect(raiz.textContent).toContain("v1.0.0");
  });

  it("indisponível não leva a lugar nenhum", () => {
    const { raiz } = montar({
      rotulo: "Quadro",
      icone: "quadro",
      rota: ["/campanhas", 1, "quadro"],
      indisponivel: true,
    });

    expect(raiz.querySelector("a")).toBeNull();
    expect(raiz.querySelector("button")?.disabled).toBe(true);
  });

  it("o Tema é o gatilho do painel de tema", () => {
    const { raiz } = montar({ rotulo: "Tema", icone: "tema", acao: "tema" });

    expect(raiz.querySelector("app-configuracoes-tema")).not.toBeNull();
  });

  it("Encerrar sessão avisa quem abriu", () => {
    const { raiz, sair, escolhido } = montar({
      rotulo: "Encerrar sessão",
      icone: "sair",
      acao: "sair",
    });

    raiz.querySelector("button")!.click();

    expect(sair).toHaveBeenCalledOnce();
    expect(escolhido).toHaveBeenCalledOnce();
  });
});
