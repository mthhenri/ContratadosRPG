import { TestBed } from "@angular/core/testing";
import { FormControlName } from "@angular/forms";
import { By } from "@angular/platform-browser";
import { CenaTipoEnum } from "@contratados-rpg/shared/enums";
import { NEVER, of, type Observable } from "rxjs";

import { ConfirmacaoService } from "../../../shared/ui/confirmacao/confirmacao.service";
import { montarTela } from "../../ficha/testing/ficha-de-teste";
import { CenaService } from "../cena.service";
import { JanelaCena } from "./janela-cena/janela-cena.component";
import { JanelaTipoCena } from "./janela-tipo-cena/janela-tipo-cena.component";

describe("As janelas da cena", () => {
  function preparar(aceita: boolean) {
    const criar = vi.fn<(...dados: unknown[]) => Observable<unknown>>(() => NEVER);
    const confirmar = vi.fn<(pedido: { mensagem: string }) => Promise<boolean>>(async () => aceita);
    TestBed.configureTestingModule({ providers: [
      { provide: CenaService, useValue: { criar } },
      { provide: ConfirmacaoService, useValue: { confirmar } },
    ] });
    return { confirmar, criar };
  }

  function preencher({ tela }: ReturnType<typeof montarTela>, valores: Record<string, unknown>) {
    for (const campo of tela.debugElement.queryAll(By.directive(FormControlName))) {
      const controle = campo.injector.get(FormControlName);
      if (controle.name! in valores) controle.control.setValue(valores[controle.name!]);
    }
    tela.detectChanges();
  }

  it("a cena planejada nasce sem perguntar; com outra em andamento, abrir já pergunta", async () => {
    const { confirmar, criar } = preparar(false);
    const janela = montarTela(JanelaCena, { campanhaId: 7, emAndamento: "Porão" });
    preencher(janela, { nome: "   ", tipo: CenaTipoEnum.FURTIVA });
    expect(janela.achar("Planejar")!.disabled).toBe(true);
    preencher(janela, { nome: " Doca " });
    janela.clicar("Abrir agora");
    await janela.tela.whenStable();
    expect(confirmar.mock.lastCall![0].mensagem).toContain("Porão");
    expect(criar).not.toHaveBeenCalled();
    criar.mockReturnValueOnce(of({ id: 5, nome: "Doca" }));
    const criadas: unknown[] = [];
    janela.tela.componentInstance.criou.subscribe((cena) => criadas.push(cena));
    janela.clicar("Planejar");
    await janela.tela.whenStable();
    expect(criar).toHaveBeenCalledExactlyOnceWith(7, {
      nome: "Doca", tipo: CenaTipoEnum.FURTIVA, ativarImediatamente: false,
    });
    expect(criadas).toEqual([{ id: 5, nome: "Doca" }]);
  });

  it("trocar o tipo só pergunta quando há uma ordem a perder", async () => {
    for (const { comCombatentes, aceita, trocas } of [
      { comCombatentes: false, aceita: false, trocas: 1 },
      { comCombatentes: true, aceita: false, trocas: 0 },
      { comCombatentes: true, aceita: true, trocas: 1 },
    ]) {
      const { confirmar } = preparar(aceita);
      const janela = montarTela(
        JanelaTipoCena, { nome: "Porão", atual: CenaTipoEnum.COMBATE, comCombatentes },
      );
      const escolhidos: unknown[] = [];
      janela.tela.componentInstance.escolheu.subscribe((tipo) => escolhidos.push(tipo));
      preencher(janela, { tipo: CenaTipoEnum.RESISTENCIA });
      janela.clicar("Trocar tipo");
      await janela.tela.whenStable();
      expect(confirmar).toHaveBeenCalledTimes(comCombatentes ? 1 : 0);
      expect(escolhidos).toHaveLength(trocas);
      TestBed.resetTestingModule();
    }
  });
});
