import { describe, expect, it } from 'vitest';
import { citacaoPresenteNoMarkdown, normalizarTrecho, resolverTrecho } from './quadro.trecho';

const FRASE = 'Disse que fechou a sala à meia-noite.';
const ancora = { citacao: FRASE, indiceBloco: 2 };
const pagina = ['Depoimento do guarda', 'Chegou às 22h.', FRASE, 'Não viu ninguém.'];

describe('resolverTrecho', () => {
  it('segue o trecho quando parágrafos entram e saem acima dele', () => {
    expect(resolverTrecho(ancora, ['a', 'b', 'c', 'd', 'e', 'f', ...pagina])).toBe(8);
    expect(resolverTrecho(ancora, [FRASE, 'Não viu ninguém.'])).toBe(0);
  });

  it('escolhe a repetição mais próxima de onde estava', () => {
    expect(resolverTrecho(ancora, [FRASE, 'x', 'y', FRASE])).toBe(3);
  });

  it('acompanha uma correção pequena no mesmo lugar', () => {
    const corrigida = [...pagina];
    corrigida[2] = 'Disse que fechou a sala à meia noite!';
    expect(resolverTrecho(ancora, corrigida)).toBe(2);
  });

  it('prefere o texto idêntico a um parecido mais próximo', () => {
    const blocos = ['x', 'y', 'Disse que fechou a sala à meia noite.', 'z', FRASE];
    expect(resolverTrecho(ancora, blocos)).toBe(4);
  });

  it('dá por apagado o que foi reescrito, removido ou só parece com algo distante', () => {
    expect(resolverTrecho(ancora, ['Depoimento do guarda', 'Saiu cedo.'])).toBeNull();
    expect(resolverTrecho(ancora, [])).toBeNull();
    const longe = ['a', 'b', 'c', 'd', 'e', 'f', 'Disse que fechou a sala à meia noite!'];
    expect(resolverTrecho(ancora, longe)).toBeNull();
  });

  it('não acha nada com a citação apagada ao compartilhar', () => {
    expect(resolverTrecho({ citacao: '', indiceBloco: 0 }, pagina)).toBeNull();
  });

  it('compara na forma guardada: espaços colapsados e cortada no limite', () => {
    expect(normalizarTrecho('  duas \n linhas  ')).toBe('duas linhas');
    expect(normalizarTrecho('a'.repeat(499) + '😀')).toBe('a'.repeat(499));
    const longo = 'palavra '.repeat(100);
    expect(resolverTrecho({ citacao: normalizarTrecho(longo), indiceBloco: 0 }, [longo])).toBe(0);
  });
});

describe('citacaoPresenteNoMarkdown', () => {
  it('enxerga o texto por trás da formatação', () => {
    const markdown =
      '- Disse que **fechou** a [sala](/doc/1) à meia-noite.\n\n| quem | quando |\n| - | - |\n| guarda | 23h |';
    expect(citacaoPresenteNoMarkdown(FRASE, markdown)).toBe(true);
    expect(citacaoPresenteNoMarkdown('guarda 23h', markdown)).toBe(true);
  });

  it('não acha o que saiu da página', () => {
    expect(citacaoPresenteNoMarkdown(FRASE, 'Disse que saiu cedo.')).toBe(false);
    expect(citacaoPresenteNoMarkdown('', 'qualquer coisa')).toBe(false);
  });
});
