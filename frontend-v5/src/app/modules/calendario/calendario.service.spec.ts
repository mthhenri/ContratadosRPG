import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { CalendarioService } from './calendario.service';

describe('CalendarioService', () => {
  let servico: CalendarioService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    servico = TestBed.inject(CalendarioService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  const resposta = <T>(dados: T) => ({ sucesso: true, mensagem: '', dados });

  it('recupera a janela com inicio e fim como texto', () => {
    let recebido: unknown;
    servico.recuperar(9, '2026-03-01', '2026-04-04').subscribe((dados) => (recebido = dados));
    const pedido = http.expectOne((req) => req.url.endsWith('/campanha/9/calendario'));
    expect(pedido.request.method).toBe('GET');
    expect(pedido.request.params.get('inicio')).toBe('2026-03-01');
    expect(pedido.request.params.get('fim')).toBe('2026-04-04');
    pedido.flush(resposta({ campanhaId: 9 }));
    expect(recebido).toEqual({ campanhaId: 9 });
  });

  it('altera o hoje e aceita limpar', () => {
    servico.alterarHoje(9, '2026-03-08').subscribe();
    const pedido = http.expectOne((req) => req.url.endsWith('/campanha/9/calendario/hoje'));
    expect(pedido.request.method).toBe('PUT');
    expect(pedido.request.body).toEqual({ hojeData: '2026-03-08' });
    pedido.flush(resposta({ campanhaId: 9, hojeData: '2026-03-08' }));
    servico.alterarHoje(9, null).subscribe();
    http.expectOne((req) => req.url.endsWith('/hoje')).flush(resposta({ campanhaId: 9, hojeData: null }));
  });

  it('cria, altera, oculta e exclui acontecimento nas rotas certas', () => {
    const corpo = {
      titulo: 'Missão', descricao: null, inicioData: '2026-03-02', fimData: null, cor: '#aabbcc', oculto: false,
    };
    servico.criarEvento(9, corpo).subscribe();
    const criar = http.expectOne((req) => req.url.endsWith('/campanha/9/calendario/evento'));
    expect(criar.request.method).toBe('POST');
    expect(criar.request.body).toEqual(corpo);
    criar.flush(resposta({ id: 5, campanhaId: 9 }));

    servico.alterarEvento(5, { titulo: 'x', descricao: null, inicioData: '2026-03-02', fimData: null, cor: '#aabbcc' }).subscribe();
    const alterar = http.expectOne((req) => req.url.endsWith('/calendario/evento/5'));
    expect(alterar.request.method).toBe('PUT');
    alterar.flush(resposta({ id: 5, campanhaId: 9 }));

    servico.alterarOcultoEvento(5, true).subscribe();
    const ocultar = http.expectOne((req) => req.url.endsWith('/calendario/evento/5/oculto'));
    expect(ocultar.request.body).toEqual({ oculto: true });
    ocultar.flush(resposta({ id: 5, campanhaId: 9, oculto: true }));

    servico.excluirEvento(5).subscribe();
    const excluir = http.expectOne((req) => req.url.endsWith('/calendario/evento/5'));
    expect(excluir.request.method).toBe('DELETE');
    excluir.flush(resposta(null));
  });

  it('cria e exclui anexo', () => {
    const corpo = {
      tipo: 'DOCUMENTO' as never, eventoId: null, anexoData: '2026-03-02', documentoId: 7, paginaCadernoId: null,
    };
    servico.criarAnexo(9, corpo).subscribe();
    const criar = http.expectOne((req) => req.url.endsWith('/campanha/9/calendario/anexo'));
    expect(criar.request.method).toBe('POST');
    criar.flush(resposta({ id: 8, campanhaId: 9 }));
    servico.excluirAnexo(8).subscribe();
    const excluir = http.expectOne((req) => req.url.endsWith('/calendario/anexo/8'));
    expect(excluir.request.method).toBe('DELETE');
    excluir.flush(resposta(null));
  });
});
