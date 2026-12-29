import { describe, expect, it } from "vitest";
import { separarPalavrasBusca } from "./termo-busca.util";

describe("separarPalavrasBusca", () => {
    const formasDe = (termo: string) => separarPalavrasBusca(termo)[0]?.formas.split(" | ");

    it.each([
        ["missão", "missoes"], ["missões", "missao"], ["capitães", "capitao"], ["mão", "maos"],
        ["animal", "animais"], ["animais", "animal"], ["papel", "papeis"], ["papéis", "papel"],
        ["fuzil", "fuzis"], ["fuzis", "fuzil"], ["projétil", "projeteis"], ["projéteis", "projetil"],
        ["anzóis", "anzol"], ["homem", "homens"], ["homens", "homem"], ["arma", "armas"], ["armas", "arma"],
        ["Missão", "missoes"], ["municao", "municoes"],
    ])("procura %s também como %s", (escrita, outra) => {
        expect(formasDe(escrita)).toContain(outra);
    });

    it.each([["identidad", "identidade"], ["mecânic", "mecanica"], ["aplicad", "aplicado"], ["kit", "kits"]])(
        "completa %s, cortada no fim, como %s",
        (escrita, inteira) => expect(formasDe(escrita)).toContain(inteira),
    );

    it("dá o começo da palavra, sem acento, a partir de três letras", () => {
        expect(separarPalavrasBusca("Contençã de um").map(({ comeco }) => comeco))
            .toEqual(["contenca", null, null]);
    });

    it("tira a pontuação em volta e mantém inteira a palavra com sinal no meio", () => {
        expect(separarPalavrasBusca("(carta), SCP-610 !!")).toEqual([
            { texto: "carta", formas: "carta | cartas", comeco: "carta" },
            { texto: "SCP-610", formas: "", comeco: null },
        ]);
    });

    it.each(['"base antiga"', "carta -base", "carta or base", "carta OR base"])(
        "deixa %s só com a busca exata",
        (termo) => expect(separarPalavrasBusca(termo)).toEqual([]),
    );
});
