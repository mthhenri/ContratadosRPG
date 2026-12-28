import {
  ArquetipoEnum, ClasseEnum, PatenteEnum,
} from "@contratados-rpg/shared/motores/v5/enums";

import { montarParte } from "../../testing/ficha-de-teste";
import { Identidade } from "./identidade.component";

describe("Identidade", () => {
  it("manda só o que mudou", () => {
    const { clicar, digitar, mudar, salvar } = montarParte(Identidade);
    clicar("Editar identidade");
    digitar("input[type=text]", " Outro nome ");
    salvar();
    expect(mudar).toHaveBeenCalledExactlyOnceWith(
      { tipo: "DEFINIR", parte: "nome", valor: "Outro nome" },
    );
  });

  it("troca a classe com um arquétipo dela, e o Experimento fica sem", () => {
    const { clicar, escolher, ficha, ler, salvar } = montarParte(Identidade);
    clicar("Editar identidade");
    escolher("Classe", ClasseEnum.ESPECIALISTA);
    escolher("Arquétipo", ArquetipoEnum.ANALISTA);
    salvar();
    expect(ficha().escolhas.formacao)
      .toEqual({ classe: ClasseEnum.ESPECIALISTA, arquetipo: ArquetipoEnum.ANALISTA });
    clicar("Editar identidade");
    escolher("Classe", ClasseEnum.EXPERIMENTO_BESTIAL);
    salvar();
    expect(ficha().escolhas.formacao)
      .toEqual({ classe: ClasseEnum.EXPERIMENTO_BESTIAL, arquetipo: null });
    expect(ler("app-chip")).toBe("Experimento Bestial");
  });

  it("não salva sem nome", () => {
    const { clicar, digitar, mudar, salvar } = montarParte(Identidade);
    clicar("Editar identidade");
    digitar("input[type=text]", "  ");
    salvar();
    expect(mudar).not.toHaveBeenCalled();
  });

  it("recusa a imagem grande demais antes de enviar", async () => {
    const { clicar, ler, raiz, store, tela } = montarParte(Identidade);
    clicar("Editar identidade");
    const campo = raiz.querySelector<HTMLInputElement>("input[type=file]")!;
    const enviar = async (...arquivos: File[]) => {
      Object.defineProperty(campo, "files", { value: arquivos, configurable: true });
      campo.dispatchEvent(new Event("change"));
      await tela.whenStable();
      tela.detectChanges();
    };
    await enviar(new File([new Uint8Array(2 * 1024 * 1024 + 1)], "a.png", { type: "image/png" }));
    expect(ler(".campo-imagem__dica")).toBe("A imagem passa de 2 MB.");
    expect(store.trocarImagem).not.toHaveBeenCalled();
    const boa = new File(["x"], "b.webp", { type: "image/webp" });
    await enviar(boa);
    expect(store.trocarImagem).toHaveBeenCalledExactlyOnceWith(boa);
  });

  it("avisa a Patente que não é a do Prestígio e deixa passar para ela", () => {
    const { clicar, ficha, ler } = montarParte(Identidade, { estado: { prestigio: 12 } });
    expect(ler("app-aviso-ficha")).toContain("O Prestígio é de Veterano.");
    clicar("Passar a Veterano");
    expect(ficha().estado.patente).toBe(PatenteEnum.VETERANO);
    expect(ler("app-aviso-ficha")).toBe("");
  });
});
