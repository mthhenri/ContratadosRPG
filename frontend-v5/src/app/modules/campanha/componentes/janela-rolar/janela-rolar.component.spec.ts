import { TestBed } from "@angular/core/testing";
import { of, throwError, type Observable } from "rxjs";

import { RolagemService } from "../../../ficha/rolagem.service";
import { inimigoEmCombate } from "../../testing/combate-de-teste";
import { JanelaRolar } from "./janela-rolar.component";

describe("JanelaRolar", () => {
  function montar(registrar = vi.fn<(...dados: unknown[]) => Observable<object>>(() => of({}))) {
    TestBed.configureTestingModule({
      providers: [{ provide: RolagemService, useValue: {
        registrarAvulsaDaCampanha: registrar, registrarAvulso: registrar,
      } }],
    });
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const tela = TestBed.createComponent(JanelaRolar);
    tela.componentRef.setInput("campanhaId", 7);
    tela.detectChanges();
    const raiz = tela.nativeElement as HTMLElement;
    const tocar = (rotulo: string) => {
      [...raiz.querySelectorAll("button")]
        .find(({ textContent }) => textContent!.trim() === rotulo)!.click();
      tela.detectChanges();
    };
    return { raiz, registrar, tela, tocar };
  }

  afterEach(() => vi.restoreAllMocks());

  it("rola um teste com nome e o manda para o histórico da mesa", () => {
    const { raiz, registrar, tela, tocar } = montar();
    tela.componentInstance["nome"].setValue(" Ataque ");
    tela.componentInstance["quantidade"].set(3);
    tocar("Rolar");
    expect(raiz.querySelector("app-dados-rolados")).not.toBeNull();
    expect(registrar).toHaveBeenCalledExactlyOnceWith(7, expect.objectContaining({
      rotulo: "Ataque", visibilidade: "PUBLICA",
      resultado: expect.objectContaining({
        dados: [expect.objectContaining({ faces: 20, mantidos: [expect.any(Number)] })],
      }),
    }));
  });

  it("soma os dados escolhidos, só para o Mestre", () => {
    const { registrar, tela, tocar } = montar();
    const janela = tela.componentInstance;
    janela["quantidade"].set(-2);
    janela["escolher"]("6");
    expect(janela["quantidade"]()).toBe(1);
    janela["quantidade"].set(2);
    janela["fixo"].set(3);
    tocar("Só para mim");
    tocar("Rolar");
    const [, { rotulo, visibilidade, resultado }] =
      registrar.mock.calls[0] as unknown as [number, {
        rotulo: string; visibilidade: string;
        resultado: { total: number; dados: { faces: number; valores: number[] }[] };
      }];
    expect([rotulo, visibilidade]).toEqual(["Rolagem", "PRIVADA"]);
    expect(resultado.dados[0].faces).toBe(6);
    expect(resultado.total)
      .toBe(3 + resultado.dados[0].valores.reduce((soma, valor) => soma + valor, 0));
  });

  it("por um inimigo, a rolagem sai com o nome dele", () => {
    const { raiz, registrar, tela, tocar } = montar();
    tela.componentRef.setInput("combatente", inimigoEmCombate(2, "Guarda", 9));
    tela.detectChanges();
    expect(raiz.textContent).toContain("Rolar por Guarda");
    tocar("Rolar");
    expect(registrar).toHaveBeenCalledExactlyOnceWith(5, 2, expect.anything());
  });

  it("sem conexão, mostra o resultado e avisa que ele não entrou no histórico", () => {
    const { raiz, tocar } = montar(vi.fn(() => throwError(() => new Error("sem rede"))));
    tocar("Rolar");
    expect(raiz.querySelector("app-dados-rolados")).not.toBeNull();
    expect(raiz.textContent).toContain("não entrou no histórico");
  });
});
