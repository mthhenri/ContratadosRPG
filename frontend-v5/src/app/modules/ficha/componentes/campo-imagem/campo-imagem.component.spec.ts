import { TestBed } from "@angular/core/testing";

import { FichaAgenteStore } from "../../ficha-agente.store";
import { montarTela } from "../../testing/ficha-de-teste";
import { CampoImagem } from "./campo-imagem.component";

describe("CampoImagem", () => {
  const trocarImagem = vi.fn(() => Promise.resolve());

  async function escolher(arquivo: File) {
    TestBed.configureTestingModule({
      providers: [
        { provide: FichaAgenteStore, useValue: { imagemUrl: () => null, trocarImagem } },
      ],
    });
    const partes = montarTela(CampoImagem, { dica: "Até 2 MB." });
    const campo = partes.raiz.querySelector<HTMLInputElement>("input")!;
    Object.defineProperty(campo, "files", { value: [arquivo] });
    campo.dispatchEvent(new Event("change"));
    await partes.tela.whenStable();
    partes.tela.detectChanges();
    return partes.ler(".campo-imagem__dica");
  }

  beforeEach(() => vi.clearAllMocks());

  it("troca a imagem e continua com a dica", async () => {
    const imagem = new File(["x"], "a.png", { type: "image/png" });
    expect(await escolher(imagem)).toBe("Até 2 MB.");
    expect(trocarImagem).toHaveBeenCalledWith(imagem);
  });

  it.each([
    ["o que não é imagem", new File(["x"], "a.pdf", { type: "application/pdf" }), "Use uma imagem"],
    ["uma grande demais", new File([new Uint8Array(2 ** 21 + 1)], "a.png", { type: "image/png" }),
      "passa de 2 MB"],
  ])("recusa %s", async (_, arquivo, motivo) => {
    expect(await escolher(arquivo)).toContain(motivo);
    expect(trocarImagem).not.toHaveBeenCalled();
  });
});
