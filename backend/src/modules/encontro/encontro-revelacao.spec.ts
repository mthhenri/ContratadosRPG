import { describe, expect, it } from 'vitest';

import type {
  EncontroCombatenteResumoDto,
  EncontroRecuperadoDto,
} from '@contratados-rpg/shared/dtos/encontro';
import {
  ArquetipoEnum,
  CadenciaEnum,
  ClasseEnum,
  CombatenteOrigemEnum,
  EncontroEventoTipoEnum,
  EncontroStatusEnum,
  NivelAmeacaEnum,
  TipoFichaEnum,
} from '@contratados-rpg/shared/enums';

import { ocultarNaoRevelados } from './encontro-revelacao';

/**
 * Prova o recorte de revelação (m7-06): entrar num encontro **não** revela ficha nenhuma. O que
 * sobra do combatente oculto é só a identidade da ordem de turno; o que some são os números — e o
 * log que os repetiria por escrito.
 */
describe('ocultarNaoRevelados', () => {
  const combatente = (
    id: number,
    extras: Partial<EncontroCombatenteResumoDto> = {},
  ): EncontroCombatenteResumoDto => ({
    id,
    encontroId: 1,
    origem: CombatenteOrigemEnum.FICHA,
    fichaId: id * 10,
    tipoFicha: TipoFichaEnum.JOGADOR,
    nome: `Combatente ${id}`,
    iniciativa: 20 - id,
    cadencia: CadenciaEnum.SINGULAR,
    ordem: id,
    vidaAtual: 31,
    vidaMaxima: 40,
    energiaAtual: 6,
    energiaMaxima: 16,
    defesa: 14,
    esquiva: 15,
    bloqueio: 6,
    contraAtaque: 9,
    condicoes: [{ nome: 'Atordoado', rodadasRestantes: 2, perdeTurno: true }],
    morrendo: false,
    machucado: true,
    inconsciente: false,
    destreza: 4,
    iniciativaBonus: 3,
    dadoExtraIniciativa: 0,
    iniciativaFormulaCustom: null,
    corFicha: '#4a9d6b',
    imagemUrl: null,
    imagemFoco: null,
    donoNome: 'Bia',
    classe: null,
    arquetipo: null,
    resistencias: null,
    revelado: true,
    ...extras,
  });

  const estado = (
    combatentes: readonly EncontroCombatenteResumoDto[],
  ): EncontroRecuperadoDto => ({
    id: 1,
    campanhaId: 9,
    cenaId: 900,
    nome: 'Contenção no Setor 12',
    status: EncontroStatusEnum.ATIVO,
    rodadaAtual: 2,
    turnoIndice: 0,
    combatentes,
    ordemRodada: combatentes.map((item) => ({ combatenteId: item.id, ocorrencia: 1 })),
    eventos: [
      {
        id: 1,
        tipo: EncontroEventoTipoEnum.RODADA_INICIADA,
        rodada: 2,
        turno: 0,
        texto: 'Rodada 2 começou',
        combatenteId: null,
        createdDate: '2026-08-18T00:00:00.000Z',
      },
      {
        id: 2,
        tipo: EncontroEventoTipoEnum.DANO,
        rodada: 2,
        turno: 1,
        texto: 'SCP-1471-A sofreu 12 de dano',
        combatenteId: 2,
        createdDate: '2026-08-18T00:00:01.000Z',
      },
    ],
  });

  it('mantém intacto o combatente cuja ficha o usuário pode abrir', () => {
    const recortado = ocultarNaoRevelados(estado([combatente(1)]), new Set([10]), new Set([10]));
    expect(recortado.combatentes[0]).toEqual(combatente(1));
  });

  it('apaga os números e a identidade visual do combatente não revelado, preservando a ordem', () => {
    const criatura = combatente(2, {
      tipoFicha: TipoFichaEnum.CRIATURA,
      nome: 'SCP-1471-A',
      imagemUrl: '/uploads/criaturas/1471.webp',
      imagemFoco: { x: 40, y: 60, escala: 1.5 },
      donoNome: null,
      iniciativaFormulaCustom: '3D6+2',
    });
    const [oculto] = ocultarNaoRevelados(
      estado([criatura]),
      new Set<number>(),
      new Set<number>(),
    ).combatentes;

    // A identidade sem a qual não existe ordem de turno sobrevive…
    expect(oculto.nome).toBe('SCP-1471-A');
    expect(oculto.iniciativa).toBe(18);
    expect(oculto.cadencia).toBe(CadenciaEnum.SINGULAR);
    // …e todo o resto vai embora — criatura não tem "carteirinha" (m7-16 só vale pra agente).
    expect(oculto.revelado).toBe(false);
    expect(oculto.vidaAtual).toBe(0);
    expect(oculto.vidaMaxima).toBe(0);
    expect(oculto.defesa).toBeNull();
    expect(oculto.energiaAtual).toBeNull();
    expect(oculto.condicoes).toEqual([]);
    expect(oculto.machucado).toBeNull();
    expect(oculto.destreza).toBe(0);
    expect(oculto.iniciativaBonus).toBe(0);
    expect(oculto.dadoExtraIniciativa).toBe(0);
    expect(oculto.iniciativaFormulaCustom).toBeNull();
    expect(oculto.imagemUrl).toBeNull();
    expect(oculto.imagemFoco).toBeNull();
    expect(oculto.donoNome).toBeNull();
  });

  it('trata o avulso como não revelado — ele não tem ficha para revelar', () => {
    const avulso = combatente(3, {
      origem: CombatenteOrigemEnum.AVULSO,
      fichaId: null,
      tipoFicha: null,
      nome: 'Sujeito Contido',
    });
    const [oculto] = ocultarNaoRevelados(
      estado([avulso]),
      new Set([10, 20, 30]),
      new Set([10, 20, 30]),
    ).combatentes;

    expect(oculto.revelado).toBe(false);
    expect(oculto.vidaMaxima).toBe(0);
    expect(oculto.nome).toBe('Sujeito Contido');
  });

  it('descarta o evento de log preso a um combatente oculto, e só ele', () => {
    const recortado = ocultarNaoRevelados(
      estado([combatente(1), combatente(2)]),
      new Set([10]),
      new Set([10]),
    );
    // O dano da criatura sai (o texto entregaria o número que o resumo escondeu); a virada de
    // rodada fica — é a cronologia da cena, que o jogador viveu.
    expect(recortado.eventos.map((evento) => evento.id)).toEqual([1]);
  });

  it('m7-16: mantém a "carteirinha" do agente de ficha não oculta mesmo sem acesso aos números', () => {
    const agente = combatente(2, {
      nome: 'Max Star',
      donoNome: 'Sirius',
      classe: ClasseEnum.COMBATENTE,
      arquetipo: ArquetipoEnum.LUTADOR,
      imagemUrl: '/uploads/agentes/max-star.webp',
      imagemFoco: { x: 40, y: 60, escala: 1.5 },
    });
    // Fora de `fichaIdsVisiveis` (sem `usuario_ficha_acesso`), mas dentro de
    // `fichaIdsIdentidadeVisivel` (ficha não oculta) — o número some, a carteirinha fica.
    const [oculto] = ocultarNaoRevelados(
      estado([agente]),
      new Set<number>(),
      new Set([20]),
    ).combatentes;

    expect(oculto.revelado).toBe(false);
    expect(oculto.vidaAtual).toBe(0);
    expect(oculto.defesa).toBeNull();
    expect(oculto.condicoes).toEqual([]);
    expect(oculto.imagemUrl).toBe('/uploads/agentes/max-star.webp');
    expect(oculto.imagemFoco).toEqual({ x: 40, y: 60, escala: 1.5 });
    expect(oculto.donoNome).toBe('Sirius');
    expect(oculto.classe).toBe(ClasseEnum.COMBATENTE);
    expect(oculto.arquetipo).toBe(ArquetipoEnum.LUTADOR);
  });

  describe('fix-ficha-oculta-identidade-encontro: agente oculto de terceiro', () => {
    const agenteOculto = combatente(2, {
      nome: 'Agente Oculto Auditoria',
      donoNome: 'Ana',
      classe: ClasseEnum.COMBATENTE,
      arquetipo: ArquetipoEnum.LUTADOR,
      imagemUrl: '/uploads/agentes/oculto.webp',
    });
    const criaturaNaoRevelada = combatente(3, {
      tipoFicha: TipoFichaEnum.CRIATURA,
      nome: 'SCP-1471-A',
    });
    const criaturaRevelada = combatente(4, { tipoFicha: TipoFichaEnum.CRIATURA, nome: 'SCP-049' });
    const eventoDoOculto = {
      id: 3,
      tipo: EncontroEventoTipoEnum.DANO,
      rodada: 2,
      turno: 2,
      texto: 'Agente Oculto Auditoria sofreu 4 de dano',
      combatenteId: 2,
      createdDate: '2026-08-18T00:00:02.000Z',
    };
    const comOrdem = (
      combatentes: readonly EncontroCombatenteResumoDto[],
      ordem: readonly number[],
      turnoIndice: number,
    ): EncontroRecuperadoDto => {
      const ocorrencias = new Map<number, number>();
      return {
        ...estado(combatentes),
        turnoIndice,
        ordemRodada: ordem.map((combatenteId) => {
          const ocorrencia = (ocorrencias.get(combatenteId) ?? 0) + 1;
          ocorrencias.set(combatenteId, ocorrencia);
          return { combatenteId, ocorrencia };
        }),
      };
    };
    // Observador B: abre a própria ficha (10) e a criatura revelada (40); vê a carteirinha dos
    // agentes não ocultos. A ficha 20 está oculta e não é dele.
    const recortarComoTerceiro = (base: EncontroRecuperadoDto) =>
      ocultarNaoRevelados(base, new Set([10, 40]), new Set([10, 30, 40]));

    it('remove o combatente, os slots e os eventos dele sem deixar nome nem id', () => {
      const base = {
        ...comOrdem([combatente(1), agenteOculto, criaturaNaoRevelada], [1, 2, 3], 0),
        eventos: [...estado([]).eventos, eventoDoOculto],
      };
      const recortado = recortarComoTerceiro(base);

      expect(recortado.combatentes.map((item) => item.id)).toEqual([1, 3]);
      expect(recortado.ordemRodada.map((slot) => slot.combatenteId)).toEqual([1, 3]);
      expect(recortado.eventos.map((evento) => evento.id)).toEqual([1]);
      const serializado = JSON.stringify(recortado);
      expect(serializado).not.toContain('Agente Oculto Auditoria');
      expect(serializado).not.toContain('oculto.webp');
      expect(serializado).not.toContain('"fichaId":20');
      expect(serializado).not.toContain('"combatenteId":2');
    });

    it('preserva criatura não revelada e revelada ao redor do agente removido', () => {
      const recortado = recortarComoTerceiro(
        comOrdem([criaturaRevelada, agenteOculto, criaturaNaoRevelada], [4, 2, 3], 0),
      );
      const [revelada, naoRevelada] = recortado.combatentes;

      expect(revelada).toEqual(criaturaRevelada);
      expect(naoRevelada.nome).toBe('SCP-1471-A');
      expect(naoRevelada.revelado).toBe(false);
      expect(naoRevelada.vidaMaxima).toBe(0);
    });

    it('mantém o agente oculto para quem pode abrir a ficha (dono, mestre, alvo da prévia)', () => {
      const base = comOrdem([combatente(1), agenteOculto], [1, 2], 1);
      const recortado = ocultarNaoRevelados(base, new Set([20]), new Set([10]));

      expect(recortado.combatentes[1]).toEqual(agenteOculto);
      expect(recortado.ordemRodada).toEqual(base.ordemRodada);
      expect(recortado.turnoIndice).toBe(1);
    });

    it('espectador (nenhuma ficha aberta) também não recebe o agente oculto', () => {
      const recortado = ocultarNaoRevelados(
        comOrdem([combatente(1), agenteOculto], [1, 2], 0),
        new Set<number>(),
        new Set([10]),
      );

      expect(recortado.combatentes.map((item) => item.id)).toEqual([1]);
      expect(recortado.ordemRodada.map((slot) => slot.combatenteId)).toEqual([1]);
    });

    it('turno do agente oculto aparece no próximo slot visível, sem alterar a ordem visível', () => {
      const recortado = recortarComoTerceiro(
        comOrdem([combatente(1), agenteOculto, criaturaNaoRevelada], [1, 2, 3], 1),
      );

      expect(recortado.turnoIndice).toBe(1);
      expect(recortado.ordemRodada[recortado.turnoIndice].combatenteId).toBe(3);
    });

    it('turno do agente oculto que fecha a rodada aparece no último slot visível', () => {
      const recortado = recortarComoTerceiro(
        comOrdem([combatente(1), criaturaNaoRevelada, agenteOculto], [1, 3, 2], 2),
      );

      expect(recortado.turnoIndice).toBe(1);
      expect(recortado.ordemRodada[recortado.turnoIndice].combatenteId).toBe(3);
    });

    it('reposiciona o turno de um visível quando slots do oculto ficam antes dele', () => {
      // Cadência: o oculto tem dois slots intercalados antes da vez da criatura.
      const recortado = recortarComoTerceiro(
        comOrdem([combatente(1), agenteOculto, criaturaNaoRevelada], [2, 1, 2, 3], 3),
      );

      expect(recortado.ordemRodada).toEqual([
        { combatenteId: 1, ocorrencia: 1 },
        { combatenteId: 3, ocorrencia: 1 },
      ]);
      expect(recortado.turnoIndice).toBe(1);
      expect(recortado.ordemRodada[recortado.turnoIndice].combatenteId).toBe(3);
    });

    it('não mexe no turno quando os slots do oculto vêm depois dele', () => {
      const recortado = recortarComoTerceiro(
        comOrdem([combatente(1), criaturaNaoRevelada, agenteOculto], [1, 3, 2], 1),
      );

      expect(recortado.turnoIndice).toBe(1);
    });

    it('com só o agente oculto na ordem, o turno fica em 0 com a ordem vazia', () => {
      const recortado = recortarComoTerceiro(comOrdem([agenteOculto], [2], 0));

      expect(recortado.combatentes).toEqual([]);
      expect(recortado.ordemRodada).toEqual([]);
      expect(recortado.turnoIndice).toBe(0);
    });

    it('em montagem (sem ordem calculada) o agente oculto também sai da lista', () => {
      const recortado = recortarComoTerceiro({
        ...comOrdem([combatente(1), agenteOculto], [], 0),
        status: EncontroStatusEnum.MONTAGEM,
      });

      expect(recortado.combatentes.map((item) => item.id)).toEqual([1]);
      expect(recortado.ordemRodada).toEqual([]);
    });
  });

  it('do inimigo avulso da 5.0.0, a mesa vê a foto e o Nível de Ameaça, e nenhum número (m15-05)', () => {
    const avulso = combatente(5, {
      origem: CombatenteOrigemEnum.AVULSO,
      fichaId: null,
      tipoFicha: null,
      imagemUrl: '/imagens/inimigo.webp',
      nivelAmeaca: NivelAmeacaEnum.ALTA,
      dadosAvulso: { destreza: 4, sentidos: 2, nivelAmeaca: NivelAmeacaEnum.ALTA },
    });
    const [recortado] = ocultarNaoRevelados(estado([avulso]), new Set(), new Set()).combatentes;

    expect(recortado).toMatchObject({
      nome: 'Combatente 5', imagemUrl: '/imagens/inimigo.webp', nivelAmeaca: NivelAmeacaEnum.ALTA,
      vidaAtual: 0, vidaMaxima: 0, destreza: 0, condicoes: [], revelado: false,
    });
    expect(recortado).not.toHaveProperty('dadosAvulso');
  });
});
