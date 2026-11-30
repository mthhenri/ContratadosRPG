import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import {
  QuadroAncoraTipoEnum,
  TipoCampanhaMembroPapelEnum,
  TipoDocumentoEnum,
  TipoQuadroItemEnum,
} from '@contratados-rpg/shared/enums';

import {
  fio,
  lugarDocumento,
  lugarNota,
  lugarPagina,
  quadro,
} from '../../quadro-teste.fixtures';
import type { SelecaoDoQuadro } from '../quadro-mural/quadro-mural.component';
import { type NotaEditada, QuadroInspetor } from './quadro-inspetor.component';

@Component({
  imports: [QuadroInspetor],
  template: `@if (aberto()) {
    <app-quadro-inspetor
      [quadro]="quadro()"
      [selecao]="selecao()"
      [leitor]="leitor()"
      [editavel]="editavel()"
      (alterarNota)="notas.push($event)"
      (alterarFio)="fios.push($event)"
      (marcarPonto)="marcados.push($event.id)"
      (remarcarPonto)="remarcados.push($event.id)"
      (abrirPagina)="abertas.push($event)"
      (privacidadePagina)="privacidades.push($event.privado)"
    />
  }`,
})
class Hospedeiro {
  readonly aberto = signal(true);
  readonly quadro = signal(quadro());
  readonly selecao = signal<SelecaoDoQuadro>({ tipo: 'lugar', id: 1 });
  readonly leitor = signal({ usuarioId: 2, papel: TipoCampanhaMembroPapelEnum.JOGADOR });
  readonly editavel = signal(true);
  readonly notas: NotaEditada[] = [];
  readonly fios: unknown[] = [];
  readonly abertas: number[] = [];
  readonly privacidades: boolean[] = [];
  readonly marcados: number[] = [];
  readonly remarcados: number[] = [];
}

describe('QuadroInspetor', () => {
  let fixture: ComponentFixture<Hospedeiro>;
  let hospedeiro: Hospedeiro;
  const raiz = () => fixture.nativeElement as HTMLElement;
  const titulo = () => raiz().querySelector<HTMLInputElement>('input[data-foco-inicial]')!;
  const digitar = (campo: HTMLInputElement, valor: string) => {
    campo.value = valor;
    campo.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };
  const botao = (texto: string) =>
    Array.from(raiz().querySelectorAll('button')).find((item) =>
      item.textContent?.includes(texto),
    );

  beforeEach(() => {
    vi.useFakeTimers();
    fixture = TestBed.createComponent(Hospedeiro);
    hospedeiro = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => vi.useRealTimers());

  it('digitar grava uma vez, depois da pausa', () => {
    digitar(titulo(), 'A');
    digitar(titulo(), 'Ab');
    expect(hospedeiro.notas).toEqual([]);
    vi.advanceTimersByTime(700);
    expect(hospedeiro.notas).toEqual([
      { id: 1001, titulo: 'Ab', conteudoMarkdown: 'texto', privado: false },
    ]);
  });

  it('o eco do tempo real não sobrescreve o que está sendo digitado', () => {
    digitar(titulo(), 'Meu título');
    hospedeiro.quadro.set(quadro({ lugares: [lugarNota(1, {}, { titulo: 'De outro' })] }));
    fixture.detectChanges();
    expect(titulo().value).toBe('Meu título');
  });

  it('trocar de seleção grava o rascunho anterior', () => {
    digitar(titulo(), 'Antes de sair');
    hospedeiro.selecao.set({ tipo: 'lugar', id: 2 });
    fixture.detectChanges();
    expect(hospedeiro.notas.map((item) => [item.id, item.titulo])).toEqual([
      [1001, 'Antes de sair'],
    ]);
    expect(titulo().value).toBe('Nota 1002');
  });

  it('fechar o inspetor com digitação pendente não a perde', () => {
    digitar(titulo(), 'Fechado no meio');
    hospedeiro.aberto.set(false);
    fixture.detectChanges();
    expect(hospedeiro.notas.map((item) => item.titulo)).toEqual(['Fechado no meio']);
  });

  it('saindo com o título apagado, o texto não se perde', () => {
    const area = raiz().querySelector('textarea')!;
    area.value = 'texto novo';
    area.dispatchEvent(new Event('input'));
    digitar(titulo(), '');
    vi.advanceTimersByTime(700);
    expect(hospedeiro.notas).toEqual([]);
    expect(botao('Só eu vejo')?.disabled).toBe(true);
    hospedeiro.selecao.set({ tipo: 'lugar', id: 2 });
    fixture.detectChanges();
    expect(hospedeiro.notas).toEqual([
      { id: 1001, titulo: 'Nota 1001', conteudoMarkdown: 'texto novo', privado: false },
    ]);
  });

  it('sem título não grava, e o campo avisa', () => {
    digitar(titulo(), '  ');
    vi.advanceTimersByTime(700);
    expect(hospedeiro.notas).toEqual([]);
    expect(raiz().textContent).toContain('Informe o título.');
  });

  it('"Só eu vejo" grava na hora e só aparece para a autora', () => {
    botao('Só eu vejo')!.click();
    expect(hospedeiro.notas.at(-1)?.privado).toBe(true);
    hospedeiro.leitor.set({ usuarioId: 3, papel: TipoCampanhaMembroPapelEnum.JOGADOR });
    fixture.detectChanges();
    expect(botao('Só eu vejo')).toBeUndefined();
    expect(titulo()).not.toBeNull();
  });

  it('fio: "em dúvida" grava na hora, com o rótulo digitado', () => {
    hospedeiro.quadro.set(quadro({ fios: [fio(10, 1, 2)] }));
    hospedeiro.selecao.set({ tipo: 'fio', id: 10 });
    fixture.detectChanges();
    digitar(titulo(), ' mesmo horário ');
    botao('Em dúvida')!.click();
    vi.advanceTimersByTime(700);
    expect(hospedeiro.fios).toEqual([{ id: 10, rotulo: 'mesmo horário', duvida: true }]);
  });

  it('só leitura do mestre: "Levar para o meu quadro" vira "Já está no seu quadro"', () => {
    hospedeiro.leitor.set({ usuarioId: 1, papel: TipoCampanhaMembroPapelEnum.MESTRE });
    hospedeiro.editavel.set(false);
    fixture.detectChanges();
    expect(titulo()).toBeNull();
    expect(botao('Levar para o meu quadro')?.disabled).toBe(false);
    hospedeiro.quadro.set(
      quadro({ itensNoQuadroMestre: [{ tipoItem: TipoQuadroItemEnum.NOTA, itemId: 1001 }] }),
    );
    fixture.detectChanges();
    expect(botao('Já está no seu quadro')?.disabled).toBe(true);
    expect(botao('Tirar do quadro')).toBeUndefined();
  });

  it('página do esquadrão: o jogador abre para escrever e pode pedir "Só eu vejo"', () => {
    hospedeiro.quadro.set(quadro({ lugares: [lugarPagina(1, 500)], fios: [] }));
    fixture.detectChanges();
    botao('Abrir e escrever')!.click();
    botao('Só eu vejo')!.click();
    expect(hospedeiro.abertas).toEqual([500]);
    expect(hospedeiro.privacidades).toEqual([true]);
  });

  it('página do esquadrão: o mestre só abre para ler, sem "Só eu vejo"', () => {
    hospedeiro.quadro.set(quadro({ lugares: [lugarPagina(1, 500)], fios: [] }));
    hospedeiro.leitor.set({ usuarioId: 1, papel: TipoCampanhaMembroPapelEnum.MESTRE });
    hospedeiro.editavel.set(false);
    fixture.detectChanges();
    expect(botao('Abrir página')).toBeDefined();
    expect(botao('Abrir e escrever')).toBeUndefined();
    expect(botao('Só eu vejo')).toBeUndefined();
  });

  it('o fio mostra a citação do trecho; sem o texto na página, "Trecho apagado"', () => {
    const comTrecho = (conteudoMarkdown: string, citacao: string) =>
      quadro({
        lugares: [lugarPagina(1, 500, { conteudoMarkdown }), lugarNota(2)],
        fios: [
          fio(10, 1, 2, {
            ancoraOrigem: { tipo: QuadroAncoraTipoEnum.TRECHO, citacao, indiceBloco: 0 },
          }),
        ],
      });
    const trecho = () => raiz().querySelector('.quadro-inspetor__trecho');
    hospedeiro.selecao.set({ tipo: 'fio', id: 10 });
    hospedeiro.quadro.set(comTrecho('Fechou a **sala** à meia-noite.', 'Fechou a sala à meia-noite.'));
    fixture.detectChanges();
    expect(trecho()?.textContent).toContain('Fechou a sala à meia-noite.');
    expect(raiz().textContent).not.toContain('Trecho apagado');

    hospedeiro.editavel.set(false);
    hospedeiro.quadro.set(comTrecho('Outra coisa.', 'Fechou a sala à meia-noite.'));
    fixture.detectChanges();
    expect(raiz().textContent).toContain('Trecho apagado');
    expect(trecho()?.textContent).toContain('Fechou a sala à meia-noite.');

    hospedeiro.quadro.set(comTrecho('Outra coisa.', ''));
    fixture.detectChanges();
    expect(raiz().textContent).toContain('Trecho apagado');
    expect(trecho()).toBeNull();
  });

  const ponto = { tipo: QuadroAncoraTipoEnum.PONTO as const, x: 0.2, y: 0.4, rotulo: 'porta' };
  const comPonto = () =>
    quadro({
      lugares: [lugarDocumento(1, 55, TipoDocumentoEnum.IMAGEM), lugarNota(2)],
      fios: [fio(10, 1, 2, { rotulo: 'foi aqui', ancoraOrigem: ponto })],
    });

  it('a foto oferece "Marcar ponto" só no quadro editável', () => {
    hospedeiro.quadro.set(comPonto());
    fixture.detectChanges();
    botao('Marcar ponto')!.click();
    expect(hospedeiro.marcados).toEqual([1]);
    hospedeiro.editavel.set(false);
    fixture.detectChanges();
    expect(botao('Marcar ponto')).toBeUndefined();
  });

  it('fio de ponto: o rótulo do ponto grava sem mexer no do fio, e remarcar pede a janela', () => {
    hospedeiro.quadro.set(comPonto());
    hospedeiro.selecao.set({ tipo: 'fio', id: 10 });
    fixture.detectChanges();
    expect(raiz().textContent).toContain('Ponto na foto');
    const campo = raiz().querySelector<HTMLInputElement>('.quadro-inspetor__rotulo-ponto')!;
    expect(campo.value).toBe('porta');
    expect(campo.getAttribute('maxlength')).toBe('40');
    digitar(campo, ' porta do porão ');
    botao('Em dúvida')!.click();
    expect(hospedeiro.fios).toEqual([
      {
        id: 10,
        rotulo: 'foi aqui',
        duvida: false,
        ancoraOrigem: { ...ponto, rotulo: 'porta do porão' },
      },
      { id: 10, rotulo: 'foi aqui', duvida: true },
    ]);
    botao('Remarcar ponto')!.click();
    expect(hospedeiro.remarcados).toEqual([10]);
  });

  it('fio de ponto em só leitura: mostra o rótulo, sem campo nem remarcar', () => {
    hospedeiro.quadro.set(comPonto());
    hospedeiro.selecao.set({ tipo: 'fio', id: 10 });
    hospedeiro.editavel.set(false);
    fixture.detectChanges();
    expect(raiz().textContent).toContain('Ponto na foto');
    expect(raiz().querySelector('.quadro-inspetor__ponto')?.textContent?.trim()).toBe('porta');
    expect(raiz().querySelector('input')).toBeNull();
    expect(botao('Remarcar ponto')).toBeUndefined();
  });
});
