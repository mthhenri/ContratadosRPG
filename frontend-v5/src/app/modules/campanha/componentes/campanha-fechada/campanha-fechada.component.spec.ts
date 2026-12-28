import { provideRouter } from "@angular/router";
import { TestBed } from "@angular/core/testing";
import { describe, expect, it } from "vitest";

import type { FalhaDaCampanha } from "../../falha-da-campanha";
import { CampanhaFechada } from "./campanha-fechada.component";

describe("CampanhaFechada (m15-02)", () => {
  function montar(falha: FalhaDaCampanha, enderecoSiteV4 = "https://site.exemplo") {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(CampanhaFechada);
    fixture.componentRef.setInput("falha", falha);
    fixture.componentRef.setInput("campanhaId", 10);
    fixture.componentRef.setInput("enderecoSiteV4", enderecoSiteV4);
    fixture.detectChanges();
    const raiz = fixture.nativeElement as HTMLElement;
    return { fixture, raiz, links: () => [...raiz.querySelectorAll("a")].map((a) => a.getAttribute("href")) };
  }

  it("leva a campanha da 4.1.4 para o site dela, na mesma campanha", () => {
    const { raiz, links } = montar("OUTRA_VERSAO");
    expect(raiz.textContent).toContain("Esta campanha é das regras 4.1.4.");
    expect(links()).toEqual(["https://site.exemplo/campanhas/10", "/campanhas"]);
  });

  it("sem o endereço do outro site, avisa e oferece só a volta", () => {
    const { raiz, links } = montar("OUTRA_VERSAO", "");
    expect(raiz.textContent).toContain("Esta campanha é das regras 4.1.4.");
    expect(links()).toEqual(["/campanhas"]);
  });

  it("sem acesso, não fala de versão nenhuma", () => {
    const { raiz, links } = montar("SEM_ACESSO");
    expect(raiz.textContent).not.toContain("4.1.4");
    expect(links()).toEqual(["/campanhas"]);
  });

  it("sem conexão, tenta de novo", () => {
    const { fixture, raiz } = montar("SEM_CONEXAO");
    let vezes = 0;
    fixture.componentInstance.tentouDeNovo.subscribe(() => { vezes += 1; });
    raiz.querySelector("button")!.click();
    expect(vezes).toBe(1);
  });
});
