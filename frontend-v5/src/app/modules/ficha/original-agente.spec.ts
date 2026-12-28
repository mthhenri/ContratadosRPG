import { HttpErrorResponse } from "@angular/common/http";
import { signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { FichaLeituraParteEnum } from "@contratados-rpg/shared/enums";
import { of, Subject, throwError } from "rxjs";

import { CopiaFichaService } from "./copia-ficha.service";
import { FichaAgenteStore } from "./ficha-agente.store";
import { OriginalAgente } from "./original-agente";

describe("OriginalAgente", () => {
  const lerOriginal = vi.fn();
  const aberta = signal<{ id: number } | null>(null);
  const montar = () => {
    TestBed.configureTestingModule({
      providers: [
        OriginalAgente,
        { provide: CopiaFichaService, useValue: { lerOriginal } },
        { provide: FichaAgenteStore, useValue: { aberta } },
      ],
    });
    return TestBed.inject(OriginalAgente);
  };
  const leitura = { id: 3, nome: "Agente", partes: [] };

  beforeEach(() => {
    vi.resetAllMocks();
    aberta.set({ id: 7 });
  });

  it("busca uma vez por ficha, e outra ficha começa do zero", async () => {
    lerOriginal.mockReturnValue(of(leitura));
    const original = montar();
    await original.carregar();
    await original.carregar();
    expect(lerOriginal).toHaveBeenCalledExactlyOnceWith(7);
    expect(original.situacao()).toBe("PRONTA");
    original.rolagens.set(FichaLeituraParteEnum.AGENTE, 90);
    aberta.set({ id: 8 });
    await original.carregar();
    expect(lerOriginal).toHaveBeenLastCalledWith(8);
    expect(original.rolagens.size).toBe(0);
  });

  it("separa a original apagada da falha, e busca de novo depois dela", async () => {
    lerOriginal.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 0 })))
      .mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 404 })))
      .mockReturnValueOnce(of(leitura));
    const original = montar();
    await original.carregar();
    expect(original.situacao()).toBe("FALHOU");
    await original.carregar();
    expect(original.situacao()).toBe("APAGADA");
    await original.carregar();
    expect(original.leitura()).toEqual(leitura);
  });

  it("ignora a resposta da ficha que já não está aberta", async () => {
    const demorada = new Subject<typeof leitura>();
    lerOriginal.mockReturnValueOnce(demorada).mockReturnValueOnce(of({ ...leitura, id: 4 }));
    const original = montar();
    const primeira = original.carregar();
    aberta.set({ id: 8 });
    await original.carregar();
    demorada.next(leitura);
    demorada.complete();
    await primeira;
    expect(original.leitura()?.id).toBe(4);
  });
});
