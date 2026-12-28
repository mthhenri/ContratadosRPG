import { TestBed } from "@angular/core/testing";
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from "@angular/router";
import { provideHttpClient } from "@angular/common/http";
import { provideRouter } from "@angular/router";
import { TipoUsuarioEnum } from "@contratados-rpg/shared/enums";

import { chaveNavegador } from "../navegador/chave-navegador";
import { acessoAntecipadoGuard } from "./acesso-antecipado.guard";

describe("acessoAntecipadoGuard", () => {
  function executar(tipo: TipoUsuarioEnum): unknown {
    const sessao = { token: "jwt", id: 1, login: "agente", nome: "Agente", tipo };
    localStorage.setItem(chaveNavegador("sessao"), JSON.stringify(sessao));
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient()] });
    return TestBed.runInInjectionContext(() =>
      acessoAntecipadoGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );
  }

  afterEach(() => localStorage.clear());

  it.each([TipoUsuarioEnum.TESTER, TipoUsuarioEnum.ADMIN])("abre o site para %s", (tipo) => {
    expect(executar(tipo)).toBe(true);
  });

  it("leva o jogador comum à página que explica o motivo", () => {
    const destino = executar(TipoUsuarioEnum.NORMAL) as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(destino)).toBe("/acesso-negado");
  });
});
