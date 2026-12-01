import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { TipoCalendarioAnexoEnum, TipoDocumentoEnum, TipoPaginaCadernoEnum } from '@contratados-rpg/shared/enums';

import { DocumentoService } from '../../../documento/documento.service';
import { PaginaCadernoService } from '../../../pagina-caderno/pagina-caderno.service';
import { CalendarioService } from '../../calendario.service';
import { CalendarioAtrelarDialog } from './calendario-atrelar-dialog.component';

const documento = (id: number, titulo: string, revelado = true) => ({
  id,
  campanhaId: 2,
  titulo,
  tipo: TipoDocumentoEnum.TEXTO,
  imagemUrl: null,
  revelado,
  ordem: id,
  updatedDate: '2026-12-01T00:00:00Z',
});
const pagina = (id: number, titulo: string, tipo: TipoPaginaCadernoEnum) => ({
  id,
  campanhaId: 2,
  usuarioAutorId: 1,
  autorNome: 'Rook',
  tipo,
  titulo,
  updatedDate: '2026-12-01T00:00:00Z',
});

describe('CalendarioAtrelarDialog', () => {
  function montar(alvo: CalendarioAtrelarDialog['alvo'] extends () => infer A ? A : never, ja: number[] = []) {
    const criarAnexo = vi.fn(() => of({ id: 1, campanhaId: 2 }));
    TestBed.configureTestingModule({
      providers: [
        { provide: CalendarioService, useValue: { criarAnexo } },
        {
          provide: DocumentoService,
          useValue: {
            listar: () => of([documento(1, 'Mapa da base'), documento(2, 'Segredo', false)]),
            recuperarOrganizacao: () => of({ organizacao: 'MESTRE', editavel: true, pastas: [], vinculos: [] }),
          },
        },
        {
          provide: PaginaCadernoService,
          useValue: {
            listarPaginasEsquadrao: () => of([pagina(10, 'Plano de resgate', TipoPaginaCadernoEnum.ESQUADRAO)]),
            listarPaginas: () => of([pagina(11, 'Diário', TipoPaginaCadernoEnum.PRIVADA)]),
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(CalendarioAtrelarDialog);
    fixture.componentRef.setInput('campanhaId', 2);
    fixture.componentRef.setInput('alvo', alvo);
    fixture.componentRef.setInput('ehMestre', true);
    fixture.componentRef.setInput('documentosAtrelados', ja);
    fixture.detectChanges();
    return { fixture, criarAnexo, raiz: fixture.nativeElement as HTMLElement };
  }

  it('atrela os documentos e páginas escolhidos ao acontecimento, um anexo por item', () => {
    const { fixture, criarAnexo } = montar({ tipo: 'EVENTO', eventoId: 7, rotulo: 'Resgate' });
    const dialogo = fixture.componentInstance as unknown as {
      alternarDocumento(id: number): void;
      alternarPagina(id: number): void;
      confirmar(): void;
    };
    dialogo.alternarDocumento(1);
    dialogo.alternarPagina(10);
    dialogo.confirmar();
    expect(criarAnexo).toHaveBeenCalledTimes(2);
    expect(criarAnexo).toHaveBeenCalledWith(2, {
      tipo: TipoCalendarioAnexoEnum.DOCUMENTO,
      eventoId: 7,
      anexoData: null,
      documentoId: 1,
      paginaCadernoId: null,
    });
    expect(criarAnexo).toHaveBeenCalledWith(2, {
      tipo: TipoCalendarioAnexoEnum.PAGINA_CADERNO,
      eventoId: 7,
      anexoData: null,
      documentoId: null,
      paginaCadernoId: 10,
    });
  });

  it('ao dia, prende pela data e não pelo acontecimento', () => {
    const { fixture, criarAnexo } = montar({ tipo: 'DIA', data: '2026-03-12', rotulo: '12 de março' });
    const dialogo = fixture.componentInstance as unknown as {
      alternarDocumento(id: number): void;
      confirmar(): void;
    };
    dialogo.alternarDocumento(1);
    dialogo.confirmar();
    expect(criarAnexo).toHaveBeenCalledWith(
      2,
      expect.objectContaining({ eventoId: null, anexoData: '2026-03-12', documentoId: 1 }),
    );
  });

  it('o que já está atrelado fica desabilitado e o mestre vê o selo Oculto/Revelado', () => {
    const { raiz } = montar({ tipo: 'DIA', data: '2026-03-12', rotulo: 'dia' }, [1]);
    const cartoes = Array.from(raiz.querySelectorAll<HTMLButtonElement>('button.documento-cartao'));
    expect(cartoes).toHaveLength(2);
    expect(cartoes[0].disabled).toBe(true);
    expect(cartoes[0].textContent).toContain('Já atrelado');
    expect(cartoes[1].disabled).toBe(false);
    expect(cartoes[1].textContent).toContain('Oculto');
  });

  it('sem seleção não atrela nada', () => {
    const { fixture, criarAnexo } = montar({ tipo: 'DIA', data: '2026-03-12', rotulo: 'dia' });
    (fixture.componentInstance as unknown as { confirmar(): void }).confirmar();
    expect(criarAnexo).not.toHaveBeenCalled();
  });
});
