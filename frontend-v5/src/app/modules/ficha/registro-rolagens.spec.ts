import { signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { Subject, throwError } from "rxjs";

import { FichaAgenteStore } from "./ficha-agente.store";
import { JogoAgente } from "./jogo-agente";
import { RegistroRolagens } from "./registro-rolagens";
import { guardarDado } from "./resultado-guardado";
import { RolagemService } from "./rolagem.service";

describe("RegistroRolagens", () => {
  it("manda para o histórico o que teve dados, com a visibilidade da hora", () => {
    const rolada$ = new Subject<object>();
    const registrar = vi.fn(() => throwError(() => new Error("sem internet")));
    TestBed.configureTestingModule({
      providers: [
        RegistroRolagens,
        { provide: JogoAgente, useValue: { rolada$ } },
        { provide: FichaAgenteStore, useValue: { aberta: signal({ id: 5 }) } },
        { provide: RolagemService, useValue: { registrar } },
      ],
    });
    TestBed.inject(RegistroRolagens);
    const resultado = guardarDado(4, 3);
    rolada$.next({ titulo: "Habilidade usada", detalhe: "", privada: false });
    expect(registrar).not.toHaveBeenCalled();
    rolada$.next({ titulo: "Dano", detalhe: "1d4 de Corte", privada: false, resultado });
    rolada$.next({ titulo: "Cicatriz", detalhe: "", privada: true, resultado });
    expect(registrar.mock.calls).toEqual([
      [5, { rotulo: "Dano", formula: "1d4 de Corte", resultado, visibilidade: "PUBLICA" }],
      [5, { rotulo: "Cicatriz", formula: null, resultado, visibilidade: "PRIVADA" }],
    ]);
  });
});
