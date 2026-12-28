import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { of, throwError } from "rxjs";

import { ConfirmacaoService } from "../../../../shared/ui/confirmacao/confirmacao.service";
import { FichaAgenteService } from "../../ficha-agente.service";
import { montarParte } from "../../testing/ficha-de-teste";
import { HistoricoFicha } from "./historico-ficha.component";

@Component({
  imports: [HistoricoFicha],
  template: `<app-historico-ficha [aberto]="true" (fechou)="fechou = true" />`,
})
class Pagina {
  fechou = false;
}

const revisao = (numero: number, campos = {}) => ({
  revisao: numero, autorNome: "Dona", data: "2026-12-28T12:00:00.000Z",
  mudancas: [{ tipo: "DEFINIR", parte: "escolhas.nivel", valor: 1 }], ...campos,
});

describe("HistoricoFicha", () => {
  const listarHistorico = vi.fn();
  const confirmar = vi.fn(async ({ aoConfirmar }: { aoConfirmar: () => Promise<void> }) => {
    await aoConfirmar();
    return true;
  });
  const montar = async () => {
    TestBed.configureTestingModule({
      providers: [
        { provide: FichaAgenteService, useValue: { listarHistorico } },
        { provide: ConfirmacaoService, useValue: { confirmar } },
      ],
    });
    const parte = montarParte(Pagina);
    await parte.tela.whenStable();
    parte.tela.detectChanges();
    return parte;
  };

  beforeEach(() => vi.clearAllMocks());

  it("diz quem mudou o quê e busca as mais antigas a partir da última", async () => {
    listarHistorico
      .mockReturnValueOnce(of([revisao(4, { revisaoRestaurada: 2 }), revisao(3)]))
      .mockReturnValueOnce(of([revisao(1)]));
    const { achar, clicar, raiz, tela } = await montar();
    expect([...raiz.querySelectorAll(".historico__oque")].map(({ textContent }) => textContent))
      .toEqual(["Voltou a ficha ao ponto 2", "Mudou Nível"]);
    expect(achar("Voltar ao ponto 4")).toBeUndefined();
    clicar("Ver mais antigas");
    await tela.whenStable();
    tela.detectChanges();
    expect(listarHistorico).toHaveBeenLastCalledWith({ id: 7, antesDe: 3 });
    expect(raiz.querySelectorAll(".historico__item")).toHaveLength(3);
    expect(achar("Ver mais antigas")).toBeUndefined();
  });

  it("volta a um ponto depois de confirmar, e fecha", async () => {
    listarHistorico.mockReturnValue(of([revisao(2), revisao(1)]));
    const { clicar, store, tela } = await montar();
    clicar("Voltar ao ponto 1");
    await new Promise((resolver) => setTimeout(resolver));
    expect(confirmar).toHaveBeenCalledOnce();
    expect(store.restaurar).toHaveBeenCalledExactlyOnceWith(1);
    expect(tela.componentInstance.fechou).toBe(true);
  });

  it("oferece tentar de novo quando não abre", async () => {
    listarHistorico.mockReturnValueOnce(throwError(() => new Error("sem conexão")))
      .mockReturnValueOnce(of([]));
    const { clicar, ler, tela } = await montar();
    expect(ler("app-estado-vazio")).toContain("O histórico não abriu.");
    clicar("Tentar de novo");
    await tela.whenStable();
    tela.detectChanges();
    expect(ler("app-estado-vazio")).toContain("Nada mudou ainda.");
  });
});
