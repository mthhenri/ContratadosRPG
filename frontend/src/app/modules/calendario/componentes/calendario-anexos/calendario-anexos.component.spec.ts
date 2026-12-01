import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';

import type { CalendarioAnexoDto } from '@contratados-rpg/shared/dtos/calendario';
import { TipoCalendarioAnexoEnum, TipoPaginaCadernoEnum } from '@contratados-rpg/shared/enums';

import { CalendarioAnexos, rotuloAnexo } from './calendario-anexos.component';

function anexo(parcial: Partial<CalendarioAnexoDto>): CalendarioAnexoDto {
  return {
    id: 1,
    tipo: TipoCalendarioAnexoEnum.DOCUMENTO,
    eventoId: 1,
    anexoData: null,
    usuarioAutorId: 1,
    bloqueado: false,
    titulo: 'Mapa da base',
    documentoId: 5,
    paginaCadernoId: null,
    paginaTipo: null,
    autorNome: null,
    removivel: true,
    ...parcial,
  };
}

describe('CalendarioAnexos', () => {
  function montar(anexos: CalendarioAnexoDto[]) {
    const fixture = TestBed.createComponent(CalendarioAnexos);
    fixture.componentRef.setInput('anexos', anexos);
    fixture.detectChanges();
    return fixture;
  }

  it('o rótulo do bloqueado nunca traz o título', () => {
    expect(rotuloAnexo(anexo({ bloqueado: true, titulo: null, documentoId: null }))).toBe(
      'Documento não revelado',
    );
    expect(
      rotuloAnexo(
        anexo({
          bloqueado: true,
          titulo: null,
          tipo: TipoCalendarioAnexoEnum.PAGINA_CADERNO,
          paginaTipo: TipoPaginaCadernoEnum.ESQUADRAO,
        }),
      ),
    ).toBe('Página só dos membros');
    expect(
      rotuloAnexo(
        anexo({
          bloqueado: true,
          titulo: null,
          tipo: TipoCalendarioAnexoEnum.PAGINA_CADERNO,
          paginaTipo: TipoPaginaCadernoEnum.PRIVADA,
          autorNome: 'Rook',
        }),
      ),
    ).toBe('Página pessoal de Rook');
  });

  it('clicar num anexo aberto emite; o bloqueado não vira botão', () => {
    const fixture = montar([anexo({}), anexo({ id: 2, bloqueado: true, titulo: null, documentoId: null })]);
    const abriu = vi.fn();
    fixture.componentInstance.abriu.subscribe(abriu);
    const botoes = (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('.anexos__alvo--botao');
    expect(botoes).toHaveLength(1);
    expect(botoes[0].textContent).toContain('Mapa da base');
    botoes[0].click();
    expect(abriu).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }));
    const bloqueado = (fixture.nativeElement as HTMLElement).querySelector('.anexos__item--bloqueado');
    expect(bloqueado?.textContent).toContain('Documento não revelado');
  });

  it('só oferece remover quando o anexo é removível', () => {
    const fixture = montar([anexo({}), anexo({ id: 2, removivel: false })]);
    const remover = (fixture.nativeElement as HTMLElement).querySelectorAll('button[aria-label="Remover anexo"]');
    expect(remover).toHaveLength(1);
  });
});
