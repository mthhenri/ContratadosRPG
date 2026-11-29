import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import {
  TipoQuadroCategoriaCorEnum,
  TipoQuadroItemEnum,
  TipoQuadroZonaEnum,
} from '@contratados-rpg/shared/enums';

import { QuadroService } from './quadro.service';

/** Transporte: verbo, rota da `quadro-01` e `dados` do envelope. */
describe('QuadroService', () => {
  let servico: QuadroService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    servico = TestBed.inject(QuadroService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('usa o verbo e a rota de cada operação', () => {
    const posicao = { posicaoX: 1, posicaoY: 2 };
    const pedidos: [() => unknown, string, string][] = [
      [() => servico.recuperarQuadro(7), 'GET', '/campanha/7/quadro'],
      [() => servico.recuperarQuadroJogadores(7), 'GET', '/campanha/7/quadro-jogadores'],
      [
        () =>
          servico.criarNota({
            campanhaId: 7,
            titulo: 't',
            conteudoMarkdown: '',
            privado: false,
            ...posicao,
          }),
        'POST',
        '/campanha/7/quadro-nota',
      ],
      [
        () => servico.alterarNota({ id: 3, titulo: 't', conteudoMarkdown: '', privado: true }),
        'PUT',
        '/quadro-nota/3',
      ],
      [
        () =>
          servico.criarLugar({
            campanhaId: 7,
            tipoItem: TipoQuadroItemEnum.DOCUMENTO,
            itemId: 5,
            ...posicao,
          }),
        'POST',
        '/campanha/7/quadro-lugar',
      ],
      [() => servico.criarLugarMestre({ id: 4, ...posicao }), 'POST', '/quadro-lugar/4/mestre'],
      [
        () => servico.alterarPosicaoLugar({ id: 4, ...posicao }),
        'PUT',
        '/quadro-lugar/4/posicao',
      ],
      [
        () => servico.alterarCategoriaLugar({ id: 4, categoriaId: null }),
        'PUT',
        '/quadro-lugar/4/categoria',
      ],
      [() => servico.removerLugar(4), 'DELETE', '/quadro-lugar/4'],
      [
        () => servico.criarFio({ campanhaId: 7, lugarOrigemId: 1, lugarDestinoId: 2 }),
        'POST',
        '/campanha/7/quadro-fio',
      ],
      [() => servico.alterarFio({ id: 9, rotulo: null, duvida: true }), 'PUT', '/quadro-fio/9'],
      [() => servico.excluirFio(9), 'DELETE', '/quadro-fio/9'],
      [
        () =>
          servico.criarZona({
            campanhaId: 7,
            tipo: TipoQuadroZonaEnum.REGIAO,
            nome: 'z',
            ...posicao,
          }),
        'POST',
        '/campanha/7/quadro-zona',
      ],
      [() => servico.alterarZona({ id: 8, nome: 'z', ...posicao }), 'PUT', '/quadro-zona/8'],
      [() => servico.excluirZona(8), 'DELETE', '/quadro-zona/8'],
      [
        () =>
          servico.criarCategoria({
            campanhaId: 7,
            nome: 'c',
            cor: TipoQuadroCategoriaCorEnum.AZUL,
          }),
        'POST',
        '/campanha/7/quadro-categoria',
      ],
      [
        () =>
          servico.alterarCategoria({ id: 6, nome: 'c', cor: TipoQuadroCategoriaCorEnum.AZUL }),
        'PUT',
        '/quadro-categoria/6',
      ],
      [() => servico.excluirCategoria(6), 'DELETE', '/quadro-categoria/6'],
    ];

    for (const [pedir, metodo, url] of pedidos) {
      (pedir() as { subscribe(): void }).subscribe();
      const pedido = http.expectOne(url);
      expect(pedido.request.method).toBe(metodo);
      pedido.flush({ dados: null });
    }
  });

  it('devolve o `dados` do envelope', () => {
    let recebido: unknown;
    servico.recuperarQuadro(7).subscribe((valor) => (recebido = valor));
    http.expectOne('/campanha/7/quadro').flush({ dados: { campanhaId: 7 } });
    expect(recebido).toEqual({ campanhaId: 7 });
  });
});
