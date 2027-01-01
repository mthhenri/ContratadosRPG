import { By } from "@angular/platform-browser";

import { EditorMarkdown } from "../../../../shared/ui/editor-markdown/editor-markdown.component";
import { montarParte } from "../../testing/ficha-de-teste";
import { Anotacoes } from "./anotacoes.component";

function montar() {
  const parte = montarParte(Anotacoes);
  const editor = parte.tela.debugElement.query(By.directive(EditorMarkdown));
  const digitar = (valor: string) => editor.triggerEventHandler("valorChange", valor);
  return { ...parte, editor, digitar };
}

describe("Anotacoes", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("grava uma vez só, depois que a pessoa para de digitar", () => {
    const { digitar, ficha, mudar } = montar();
    digitar("Sala");
    vi.advanceTimersByTime(400);
    digitar("Sala 12");
    vi.advanceTimersByTime(400);
    expect(mudar).not.toHaveBeenCalled();
    vi.advanceTimersByTime(100);
    expect(mudar).toHaveBeenCalledOnce();
    expect(ficha().textos.anotacoes).toBe("Sala 12");
  });

  it("grava na hora ao sair do campo e ao sair da aba", () => {
    const { digitar, editor, ficha, mudar, tela } = montar();
    digitar("Senha");
    editor.triggerEventHandler("focadoChange", false);
    expect(ficha().textos.anotacoes).toBe("Senha");
    digitar("Senha nova");
    tela.destroy();
    expect(ficha().textos.anotacoes).toBe("Senha nova");
    vi.advanceTimersByTime(500);
    expect(mudar).toHaveBeenCalledTimes(2);
  });

  it("não grava o que não mudou", () => {
    const { digitar, mudar } = montar();
    digitar("");
    vi.advanceTimersByTime(500);
    expect(mudar).not.toHaveBeenCalled();
  });
});
