import { TestBed } from "@angular/core/testing";
import { AtributoEnum, MaestriaEnum } from "@contratados-rpg/shared/motores/v5/enums";
import { criarFichaVazia } from "@contratados-rpg/shared/motores/v5/gravacao";

import { RodaMaestria } from "./roda-maestria.component";

const { atributos } = criarFichaVazia("Agente").escolhas;

function montar(escolhida: MaestriaEnum | null = null) {
  const tela = TestBed.createComponent(RodaMaestria);
  tela.componentRef.setInput("atributos", { ...atributos, [AtributoEnum.MEDICINA]: 6 });
  tela.componentRef.setInput("escolhida", escolhida);
  const escolheu = vi.fn();
  const tirou = vi.fn();
  tela.componentInstance.escolheu.subscribe(escolheu);
  tela.componentInstance.tirou.subscribe(tirou);
  tela.detectChanges();
  const raiz: HTMLElement = tela.nativeElement;
  const clicar = (seletor: string) => {
    raiz.querySelector<HTMLButtonElement>(seletor)!.click();
    tela.detectChanges();
  };
  const cartas = () => [...raiz.querySelectorAll(".item__nome")].map((nome) => nome.textContent);
  return { tela, raiz, clicar, cartas, escolheu, tirou };
}

describe("RodaMaestria", () => {
  it("abre as três Maestrias do atributo e o emblema volta", () => {
    const { raiz, clicar, cartas } = montar();
    expect(raiz.querySelectorAll(".roda__pino")).toHaveLength(10);
    expect(cartas()).toEqual([]);
    clicar("[aria-label='Medicina 6']");
    expect(cartas()).toEqual(["Mãos Firmes", "Curativo Reforçado", "Nada se Perde"]);
    expect(raiz.querySelector(".roda__nota")!.textContent).toBe("tem 6: pode escolher");
    clicar(".roda__emblema");
    expect(cartas()).toEqual([]);
  });

  it("Esc volta à roda sem fechar a janela, e só com um atributo aberto", () => {
    const { tela, raiz, clicar, cartas } = montar();
    const esc = () => {
      const evento = new KeyboardEvent("keydown", { key: "Escape", cancelable: true, bubbles: true });
      raiz.querySelector(".roda__pino")!.dispatchEvent(evento);
      tela.detectChanges();
      return evento.defaultPrevented;
    };
    expect(esc()).toBe(false);
    clicar("[aria-label='Medicina 6']");
    expect(esc()).toBe(true);
    expect(cartas()).toEqual([]);
  });

  it("diz quanto falta no atributo, sem proibir", () => {
    const { raiz, clicar, escolheu } = montar();
    clicar("[aria-label^='Social']");
    expect(raiz.querySelector(".roda__nota")!.textContent).toBe("tem 1 de 6");
    clicar("[aria-label^='Escolher ']");
    expect(escolheu).toHaveBeenCalledOnce();
  });

  it("marca a da ficha e só a tira no segundo clique", () => {
    const { raiz, clicar, tirou } = montar(MaestriaEnum.MAOS_FIRMES);
    clicar("[aria-label='Medicina 6']");
    expect(raiz.querySelector("[aria-label='Trocar por Nada se Perde']")).not.toBeNull();
    clicar(".roda__carta--na-ficha .roda__fim button");
    expect(tirou).not.toHaveBeenCalled();
    clicar(".roda__carta--na-ficha .roda__fim button");
    expect(tirou).toHaveBeenCalledOnce();
  });
});
