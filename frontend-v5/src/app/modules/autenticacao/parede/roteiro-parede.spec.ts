import { describe, expect, it } from 'vitest';

import { RoteiroParede, type InstanteParede } from './roteiro-parede';

/** Anda o relógio de meio em meio segundo e devolve o último instante. */
function andar(roteiro: RoteiroParede, segundos: number): InstanteParede {
  let instante = roteiro.avancar(0);
  for (let passo = 0; passo < segundos * 2; passo++) instante = roteiro.avancar(0.5);

  return instante;
}

describe('RoteiroParede', () => {
  it('na primeira vez espera de 5 a 30 segundos, conforme o sorteio', () => {
    expect(andar(new RoteiroParede(() => 0), 4.5).evento).toBe(-1);
    expect(andar(new RoteiroParede(() => 0), 5).evento).toBe(0);

    expect(andar(new RoteiroParede(() => 1), 29.5).evento).toBe(-1);
    expect(andar(new RoteiroParede(() => 1), 30).evento).toBe(0);
  });

  it('nas voltas seguintes espera de 10 segundos a 1 minuto', () => {
    // A primeira volta dura a calma mais os 45,8 segundos do evento; o relógio anda de meio em meio.
    const curta = new RoteiroParede(() => 0);
    andar(curta, 51);
    expect(andar(curta, 9.5).evento).toBe(-1);
    expect(andar(curta, 0.5).evento).toBe(0);

    const longa = new RoteiroParede(() => 1);
    andar(longa, 76);
    expect(andar(longa, 59.5).evento).toBe(-1);
    expect(andar(longa, 0.5).evento).toBe(0);
  });

  it('na calma nada rachou nem sangrou', () => {
    const calma = andar(new RoteiroParede(() => 0), 4);

    expect(calma.aberturas.every((abertura) => abertura === 0)).toBe(true);
    expect(calma.sangueEmblema).toBe(0);
    expect(calma.sangueNome).toBe(0);
    expect(calma.escuro).toBe(0);
  });

  it('racha aos poucos, cobre o emblema e só depois termina o nome', () => {
    const roteiro = new RoteiroParede(() => 0);
    const contarAbertas = (instante: InstanteParede) =>
      instante.aberturas.filter((abertura) => abertura > 0).length;

    expect(contarAbertas(andar(roteiro, 6))).toBe(1);
    expect(contarAbertas(roteiro.mostrarEvento(10))).toBe(4);
    expect(contarAbertas(roteiro.mostrarEvento(18))).toBe(8);

    const emblemaCoberto = roteiro.mostrarEvento(27);
    expect(emblemaCoberto.sangueEmblema).toBe(1);
    expect(emblemaCoberto.sangueNome).toBeLessThan(0.2);
    expect(roteiro.mostrarEvento(34).sangueNome).toBe(1);
  });

  it('fica dez segundos coberta, apaga de uma vez e recomeça limpa', () => {
    const roteiro = new RoteiroParede(() => 0);

    expect(roteiro.mostrarEvento(43.9).escuro).toBe(0);
    expect(roteiro.mostrarEvento(44.1).escuro).toBe(1);

    const recomeco = andar(roteiro, 58);
    expect(recomeco.evento).toBe(-1);
    expect(recomeco.sangueEmblema).toBe(0);
  });

  it('nunca pisca mais de três vezes por segundo', () => {
    const roteiro = new RoteiroParede(() => 0);
    const forcas: number[] = [];
    for (let segundo = 0; segundo < 46; segundo += 0.02) {
      const { forca, escuro } = roteiro.mostrarEvento(segundo);
      forcas.push(forca * (1 - escuro));
    }

    // Uma piscada é uma queda de 10% ou mais seguida de volta.
    for (let comeco = 0; comeco + 50 < forcas.length; comeco += 5) {
      const trecho = forcas.slice(comeco, comeco + 50);
      let topo = trecho[0];
      let caiu = false;
      let piscadas = 0;
      for (const forca of trecho) {
        if (!caiu && forca < topo * 0.9) caiu = true;
        else if (caiu && forca > topo * 0.98) {
          caiu = false;
          piscadas++;
        }
        if (!caiu) topo = Math.max(topo, forca);
      }
      expect(piscadas).toBeLessThanOrEqual(3);
    }
  });
});
