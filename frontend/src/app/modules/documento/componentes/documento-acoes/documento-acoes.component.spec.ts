import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import type { DocumentoRecuperadoDto } from '@contratados-rpg/shared/dtos/documento';
import { TipoDocumentoEnum } from '@contratados-rpg/shared/enums';

import { DocumentoAcoes } from './documento-acoes.component';

const documento: DocumentoRecuperadoDto = {
  id: 55,
  campanhaId: 7,
  titulo: 'Manifesto',
  tipo: TipoDocumentoEnum.TEXTO,
  conteudoMarkdown: '',
  imagemUrl: null,
  revelado: true,
  ordem: 1,
  createdDate: '2026-11-29T10:00:00Z',
  updatedDate: '2026-11-29T10:00:00Z',
};

/** "Prender no quadro" a partir da Biblioteca (`quadro-02`). */
describe('DocumentoAcoes — prender no quadro', () => {
  let fixture: ComponentFixture<DocumentoAcoes>;

  type Interno = {
    itensMenu(): readonly { id: string }[];
    aoEscolher(id: string): void;
  };
  const interno = () => fixture.componentInstance as unknown as Interno;

  function montar(gerir: boolean): void {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    fixture = TestBed.createComponent(DocumentoAcoes);
    fixture.componentRef.setInput('documento', documento);
    fixture.componentRef.setInput('documentos', []);
    fixture.componentRef.setInput('gerir', gerir);
    fixture.detectChanges();
  }

  it('o mestre tem a ação, antes de remover', () => {
    montar(true);
    const ids = interno().itensMenu().map((item) => item.id);
    expect(ids[0]).toBe('prender');
    expect(ids.at(-1)).toBe('remover');
  });

  it('quem não gere nem organiza (espectador) não tem a ação', () => {
    montar(false);
    expect(interno().itensMenu()).toEqual([]);
  });

  it('leva ao quadro com o documento pedido', () => {
    montar(true);
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    interno().aoEscolher('prender');
    expect(navegar).toHaveBeenCalledWith(['/campanhas', 7, 'quadro'], {
      queryParams: { prender: 55 },
    });
  });
});
