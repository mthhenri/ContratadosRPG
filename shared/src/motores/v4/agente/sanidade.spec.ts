import { describe, expect, it } from 'vitest';
import { ClasseEnum, FragmentoModuloEnum } from '../../../enums';
import { calcularSanidade } from './sanidade';

/**
 * Sanidade conferida contra docs/core/sistema-v4.1.3.md — "Sanidade": um agente
 * suporta Vontade + 1 traumas não tratados ("Traumas") e remove Vontade sequelas
 * ao encerrar uma missão ("Sequelas"). O site antigo exibia o limite de traumas
 * como N/A para civis, então `limiteTraumas` vem `null` para a classe Civil.
 */
describe('calcularSanidade', () => {
  it('agente: limite de traumas = Vontade + 1; sequelas removidas por missão = Vontade', () => {
    expect(calcularSanidade({ classe: ClasseEnum.COMBATENTE, vontade: 3 })).toEqual({
      limiteTraumas: 4,
      sequelasRemovidasPorMissao: 3,
      precoSanidadeFragmento: null,
    });
    expect(calcularSanidade({ classe: ClasseEnum.SUPORTE, vontade: 0 })).toEqual({
      limiteTraumas: 1,
      sequelasRemovidasPorMissao: 0,
      precoSanidadeFragmento: null,
    });
  });

  it('civil: sem limite de traumas (null); ainda remove Vontade sequelas por missão', () => {
    expect(calcularSanidade({ classe: ClasseEnum.CIVIL, vontade: 2 })).toEqual({
      limiteTraumas: null,
      sequelasRemovidasPorMissao: 2,
      precoSanidadeFragmento: null,
    });
  });

  it('sem moduloFragmentoConsumido: precoSanidadeFragmento é null (m3-42)', () => {
    expect(calcularSanidade({ classe: ClasseEnum.COMBATENTE, vontade: 3 }).precoSanidadeFragmento).toBeNull();
  });

  it('com moduloFragmentoConsumido: preenche o Preço de Sanidade do módulo (m3-42, doc: módulo III 3× mais forte)', () => {
    const resultado = calcularSanidade({
      classe: ClasseEnum.COMBATENTE,
      vontade: 3,
      moduloFragmentoConsumido: FragmentoModuloEnum.III,
    });
    expect(resultado.precoSanidadeFragmento).toEqual({
      multiplicadorSequela: 3,
      dtEvitarVontade: 22,
      energiaMaximaExtra: 36,
    });
  });
});
