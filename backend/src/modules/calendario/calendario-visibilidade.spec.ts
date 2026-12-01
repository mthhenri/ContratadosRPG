import type { CalendarioAnexoInternoRecuperadoDto } from '@contratados-rpg/shared/dtos/calendario';
import {
  TipoCalendarioAnexoEnum,
  TipoCampanhaMembroPapelEnum,
  TipoPaginaCadernoEnum,
} from '@contratados-rpg/shared/enums';
import { describe, expect, it } from 'vitest';
import { podeAbrirAlvo, projetarAnexo } from './calendario-visibilidade';

const MESTRE = { usuarioId: 1, papel: TipoCampanhaMembroPapelEnum.MESTRE };
const AUTOR = { usuarioId: 2, papel: TipoCampanhaMembroPapelEnum.JOGADOR };
const OUTRO = { usuarioId: 3, papel: TipoCampanhaMembroPapelEnum.JOGADOR };
const ESPECTADOR = { usuarioId: 4, papel: TipoCampanhaMembroPapelEnum.ESPECTADOR };

function anexo(
  alvo: Partial<CalendarioAnexoInternoRecuperadoDto>,
): CalendarioAnexoInternoRecuperadoDto {
  return {
    id: 1,
    campanhaId: 10,
    usuarioAutorId: 2,
    tipo: TipoCalendarioAnexoEnum.DOCUMENTO,
    eventoId: 5,
    anexoData: null,
    documentoId: null,
    paginaCadernoId: null,
    alvoTitulo: 'Segredo da base',
    documentoRevelado: null,
    paginaTipo: null,
    paginaAutorId: null,
    paginaAutorNome: null,
    ...alvo,
  };
}

describe('visibilidade dos anexos do calendário', () => {
  const documentoOculto = anexo({ documentoId: 7, documentoRevelado: false });
  const documentoRevelado = anexo({ documentoId: 7, documentoRevelado: true });
  const paginaEsquadrao = anexo({
    tipo: TipoCalendarioAnexoEnum.PAGINA_CADERNO,
    paginaCadernoId: 9,
    paginaTipo: TipoPaginaCadernoEnum.ESQUADRAO,
  });
  const paginaPrivada = anexo({
    tipo: TipoCalendarioAnexoEnum.PAGINA_CADERNO,
    paginaCadernoId: 9,
    paginaTipo: TipoPaginaCadernoEnum.PRIVADA,
    paginaAutorId: 2,
    paginaAutorNome: 'Rook',
  });

  it('documento: mestre abre tudo; os outros só o revelado', () => {
    expect(podeAbrirAlvo(MESTRE, documentoOculto)).toBe(true);
    expect(podeAbrirAlvo(AUTOR, documentoOculto)).toBe(false);
    expect(podeAbrirAlvo(ESPECTADOR, documentoOculto)).toBe(false);
    expect(podeAbrirAlvo(AUTOR, documentoRevelado)).toBe(true);
    expect(podeAbrirAlvo(ESPECTADOR, documentoRevelado)).toBe(true);
  });

  it('página do esquadrão: mestre e jogador abrem, espectador nunca', () => {
    expect(podeAbrirAlvo(MESTRE, paginaEsquadrao)).toBe(true);
    expect(podeAbrirAlvo(OUTRO, paginaEsquadrao)).toBe(true);
    expect(podeAbrirAlvo(ESPECTADOR, paginaEsquadrao)).toBe(false);
  });

  it('espectador não abre página nenhuma, nem a própria de quando era jogador', () => {
    const doEspectador = { ...paginaPrivada, paginaAutorId: ESPECTADOR.usuarioId };
    expect(podeAbrirAlvo(ESPECTADOR, doEspectador)).toBe(false);
    expect(projetarAnexo(doEspectador, ESPECTADOR).bloqueado).toBe(true);
    expect(projetarAnexo({ ...documentoRevelado, usuarioAutorId: ESPECTADOR.usuarioId }, ESPECTADOR).removivel).toBe(
      false,
    );
  });

  it('página privada: só o autor abre, nem o mestre', () => {
    expect(podeAbrirAlvo(AUTOR, paginaPrivada)).toBe(true);
    expect(podeAbrirAlvo(MESTRE, paginaPrivada)).toBe(false);
    expect(podeAbrirAlvo(OUTRO, paginaPrivada)).toBe(false);
    expect(podeAbrirAlvo(ESPECTADOR, paginaPrivada)).toBe(false);
  });

  it('anexo bloqueado não vaza título nem id do alvo', () => {
    const projetado = projetarAnexo(documentoOculto, OUTRO);
    expect(projetado.bloqueado).toBe(true);
    expect(projetado.titulo).toBeNull();
    expect(projetado.documentoId).toBeNull();
    expect(projetado.paginaCadernoId).toBeNull();
    expect(JSON.stringify(projetado)).not.toContain('Segredo da base');
  });

  it('página privada alheia sai só com o nome do autor', () => {
    const projetado = projetarAnexo(paginaPrivada, OUTRO);
    expect(projetado).toMatchObject({
      bloqueado: true,
      titulo: null,
      paginaCadernoId: null,
      autorNome: 'Rook',
    });
  });

  it('documento oculto bloqueado não revela nome de autor nenhum', () => {
    expect(projetarAnexo(documentoOculto, OUTRO).autorNome).toBeNull();
  });

  it('anexo aberto traz título e o alvo, e `removivel` só para o autor e o mestre', () => {
    const projetado = projetarAnexo(documentoRevelado, AUTOR);
    expect(projetado).toMatchObject({
      bloqueado: false,
      titulo: 'Segredo da base',
      documentoId: 7,
      removivel: true,
    });
    expect(projetarAnexo(documentoRevelado, OUTRO).removivel).toBe(false);
    expect(projetarAnexo(documentoRevelado, MESTRE).removivel).toBe(true);
    expect(projetarAnexo(documentoRevelado, ESPECTADOR).removivel).toBe(false);
  });
});
