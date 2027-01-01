import {
  ArquetipoEnum, ClasseEnum, PatenteEnum,
} from "@contratados-rpg/shared/motores/v5/enums";

import { montarParte } from "../../testing/ficha-de-teste";
import { Identidade } from "./identidade.component";

describe("Identidade", () => {
  it("manda só o que mudou", () => {
    const { clicar, digitar, mudar, salvar } = montarParte(Identidade);
    clicar("Editar");
    digitar("input[type=text]", " Outro nome ");
    salvar();
    expect(mudar).toHaveBeenCalledExactlyOnceWith(
      { tipo: "DEFINIR", parte: "nome", valor: "Outro nome" },
    );
  });

  it("troca a classe com um arquétipo dela, e o Experimento é uma subclasse", () => {
    const { clicar, escolher, ficha, ler, salvar } = montarParte(Identidade);
    clicar("Editar");
    escolher("Classe", ClasseEnum.ESPECIALISTA);
    escolher("Arquétipo ou subclasse", ArquetipoEnum.ANALISTA);
    salvar();
    expect(ficha().escolhas.formacao)
      .toEqual({ classe: ClasseEnum.ESPECIALISTA, arquetipo: ArquetipoEnum.ANALISTA });
    clicar("Editar");
    escolher("Classe", ClasseEnum.COMBATENTE);
    escolher("Arquétipo ou subclasse", ClasseEnum.EXPERIMENTO_BESTIAL);
    salvar();
    expect(ficha().escolhas.formacao)
      .toEqual({ classe: ClasseEnum.EXPERIMENTO_BESTIAL, arquetipo: null });
    expect(ler(".registro__contrato"))
      .toBe("Sob contrato como Combatente, após reconstrução em Experimento Bestial.");
  });

  it("escreve o nome, o Nível e o Prestígio no próprio lugar", () => {
    const { ficha, raiz, tela } = montarParte(Identidade);
    const escrever = (botao: string, campo: string, valor: string) => {
      raiz.querySelector<HTMLButtonElement>(botao)!.click();
      tela.detectChanges();
      const entrada = raiz.querySelector<HTMLInputElement>(campo)!;
      entrada.value = valor;
      entrada.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
      tela.detectChanges();
    };
    escrever(".registro__nome button", ".registro__entrada", " Outro nome ");
    escrever(".registro__nivel button", ".registro__nivel input", "3");
    escrever(".registro__prestigio button", ".registro__prestigio input", "7");
    expect(ficha().nome).toBe("Outro nome");
    expect(ficha().escolhas.nivel).toBe(3);
    expect(ficha().estado.prestigio).toBe(7);
  });

  it("não salva sem nome", () => {
    const { clicar, digitar, mudar, salvar } = montarParte(Identidade);
    clicar("Editar");
    digitar("input[type=text]", "  ");
    salvar();
    expect(mudar).not.toHaveBeenCalled();
  });

  it("recusa a imagem grande demais antes de enviar", async () => {
    const { clicar, ler, raiz, store, tela } = montarParte(Identidade);
    clicar("Editar");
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

  it("mostra o que a Patente libera e abre a tabela delas", () => {
    const { clicar, ler, raiz } = montarParte(Identidade, { estado: { patente: PatenteEnum.VETERANO } });
    expect(ler(".registro__salario")).toBe("D$ 2.800");
    expect(ler(".registro__modificacoes")).toMatch(/^2, com \d+ vagas$/);
    clicar("Veterano");
    expect(raiz.querySelector(".patentes__linha--atual")!.textContent).toContain("Veterano");
  });

  it("corrige Nível e Prestígio pela janela", () => {
    const { clicar, ficha, raiz, salvar, tela } = montarParte(Identidade);
    clicar("Editar");
    for (const [indice, valor] of [[0, "3"], [1, "7"]] as const) {
      const campo = raiz.querySelectorAll<HTMLInputElement>("app-passo input")[indice];
      campo.value = valor;
      campo.dispatchEvent(new Event("input"));
      campo.dispatchEvent(new Event("change"));
      tela.detectChanges();
    }
    salvar();
    expect(ficha().escolhas.nivel).toBe(3);
    expect(ficha().estado.prestigio).toBe(7);
  });

  it("sobe de Nível mostrando o que muda", () => {
    const { clicar, ficha, raiz } = montarParte(Identidade);
    clicar("Subir de nível");
    expect(raiz.querySelector(".subir")!.textContent).toContain("Vida");
    clicar("Subir para o Nível 1");
    expect(ficha().escolhas.nivel).toBe(1);
    expect(raiz.querySelector(".subir")!.textContent).toContain("Escolher habilidade");
  });

  it("quem só vê não edita nem sobe", () => {
    const { raiz } = montarParte(Identidade, { podeEditar: false });
    expect(raiz.querySelector(".registro__acoes")).toBeNull();
    expect(raiz.querySelector(".registro__nome button, .registro__nivel button")).toBeNull();
  });
});
