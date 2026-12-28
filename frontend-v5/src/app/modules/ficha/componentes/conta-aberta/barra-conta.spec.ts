import { montarBarra } from "./barra-conta";

const parcelas = (...valores: number[]) => valores.map((valor) => ({ origem: "Parte", valor }));
const resumir = (...valores: number[]) => montarBarra(parcelas(...valores))
  .map(({ parcela, tamanho, tirado }) => [parcela, tamanho, tirado]);

describe("montarBarra", () => {
  it("dá a cada parte o tamanho dela e esconde as que valem zero", () => {
    expect(resumir(10, 0, 5)).toEqual([[0, 10, false], [2, 5, false]]);
  });

  it("tira do fim o que a conta perde, e a parte cheia é o total", () => {
    expect(resumir(10, 5, -7)).toEqual([[0, 8, false], [2, 7, true]]);
  });

  it("um total negativo não deixa nada cheio", () => {
    expect(resumir(2, -5)).toEqual([[1, 5, true]]);
  });
});
