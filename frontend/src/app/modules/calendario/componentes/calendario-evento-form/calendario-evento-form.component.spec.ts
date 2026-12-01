import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import type { CalendarioEventoDto } from '@contratados-rpg/shared/dtos/calendario';

import { CalendarioService } from '../../calendario.service';
import { CalendarioEventoForm } from './calendario-evento-form.component';

@Component({
  imports: [CalendarioEventoForm],
  template: `
    <app-calendario-evento-form
      [campanhaId]="9"
      [evento]="evento()"
      [dataInicial]="'2026-03-10'"
      [ehMestre]="ehMestre()"
      (salvou)="salvou = salvou + 1"
      (fechou)="fechou = fechou + 1"
    />
  `,
})
class Hospedeiro {
  readonly evento = signal<CalendarioEventoDto | null>(null);
  readonly ehMestre = signal(false);
  salvou = 0;
  fechou = 0;
}

const EXISTENTE: CalendarioEventoDto = {
  id: 5, campanhaId: 9, usuarioAutorId: 2, titulo: 'Missão', descricao: 'Detalhe',
  inicioData: '2026-03-02', fimData: '2026-03-05', cor: '#336699', oculto: true, editavel: true, anexos: [],
};

describe('CalendarioEventoForm', () => {
  let criarEvento: ReturnType<typeof vi.fn>;
  let alterarEvento: ReturnType<typeof vi.fn>;

  function montar(preparar: (host: Hospedeiro) => void = () => undefined) {
    criarEvento = vi.fn(() => of({ id: 1, campanhaId: 9 }));
    alterarEvento = vi.fn(() => of({ id: 5, campanhaId: 9 }));
    TestBed.configureTestingModule({
      imports: [Hospedeiro],
      providers: [{ provide: CalendarioService, useValue: { criarEvento, alterarEvento } }],
    });
    const fixture = TestBed.createComponent(Hospedeiro);
    preparar(fixture.componentInstance);
    fixture.detectChanges();
    const raiz = document.body;
    const campo = <T extends HTMLElement>(seletor: string) => raiz.querySelector(seletor) as T;
    const digitar = (seletor: string, valor: string) => {
      const entrada = campo<HTMLInputElement | HTMLTextAreaElement>(seletor);
      entrada.value = valor;
      entrada.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    };
    const enviar = () => {
      campo<HTMLFormElement>('form.evento-form').dispatchEvent(new Event('submit'));
      fixture.detectChanges();
    };
    return { fixture, host: fixture.componentInstance, campo, digitar, enviar };
  }

  afterEach(() => document.querySelectorAll('dialog').forEach((dialogo) => dialogo.remove()));

  it('novo acontecimento abre no dia indicado e com a duração/ajuda do fim opcional', () => {
    const { campo } = montar();
    expect(campo('.modal__titulo, app-modal h2')?.textContent ?? document.body.textContent).toContain('Novo acontecimento');
    expect(campo<HTMLInputElement>('app-campo-data[formcontrolname="inicioData"] input').value).toBe('10/03/2026');
    expect(document.body.textContent).toContain('Sem fim, vale só o dia de início.');
  });

  it('cria com título aparado, cor minúscula e fim nulo quando vazio', () => {
    const { host, digitar, enviar } = montar();
    digitar('input[formcontrolname="titulo"]', '  Reunião  ');
    enviar();
    expect(criarEvento).toHaveBeenCalledWith(9, {
      titulo: 'Reunião', descricao: null, inicioData: '2026-03-10', fimData: null, cor: '#d53030', oculto: false,
    });
    expect(host.salvou).toBe(1);
  });

  it('não envia sem título nem com fim antes do início, e mostra os erros', () => {
    const { digitar, enviar, fixture } = montar();
    enviar();
    expect(criarEvento).not.toHaveBeenCalled();
    expect(document.body.textContent).toContain('Informe o título.');
    digitar('input[formcontrolname="titulo"]', 'Ok');
    digitar('app-campo-data[formcontrolname="fimData"] input', '01032026');
    enviar();
    fixture.detectChanges();
    expect(criarEvento).not.toHaveBeenCalled();
    expect(document.body.textContent).toContain('O fim não pode ser antes do início.');
  });

  it('só o mestre vê e envia "Oculto dos jogadores"', () => {
    const jogador = montar();
    expect(jogador.campo('input[formcontrolname="oculto"]')).toBeNull();
    TestBed.resetTestingModule();
    document.querySelectorAll('dialog').forEach((dialogo) => dialogo.remove());
    const mestre = montar((host) => host.ehMestre.set(true));
    const caixa = mestre.campo<HTMLInputElement>('input[formcontrolname="oculto"]');
    caixa.click();
    mestre.digitar('input[formcontrolname="titulo"]', 'Segredo');
    mestre.enviar();
    expect(criarEvento).toHaveBeenCalledWith(9, expect.objectContaining({ oculto: true }));
  });

  it('editar carrega o acontecimento e altera pelo id, sem mandar "oculto"', () => {
    const { host, campo, digitar, enviar } = montar((h) => h.evento.set(EXISTENTE));
    expect(campo<HTMLInputElement>('input[formcontrolname="titulo"]').value).toBe('Missão');
    expect(campo<HTMLInputElement>('app-campo-data[formcontrolname="fimData"] input').value).toBe('05/03/2026');
    digitar('input[formcontrolname="titulo"]', 'Missão 2');
    enviar();
    expect(alterarEvento).toHaveBeenCalledWith(5, {
      titulo: 'Missão 2', descricao: 'Detalhe', inicioData: '2026-03-02', fimData: '2026-03-05', cor: '#336699',
    });
    expect(criarEvento).not.toHaveBeenCalled();
    expect(host.salvou).toBe(1);
  });

  it('mostra a recusa do servidor no próprio modal e não fecha', () => {
    const { host, digitar, enviar, fixture } = montar();
    criarEvento.mockReturnValueOnce(
      throwError(() => Object.assign(new (class extends Error {})('x'), { error: { mensagem: 'Cor inválida' } })),
    );
    digitar('input[formcontrolname="titulo"]', 'X');
    enviar();
    fixture.detectChanges();
    expect(host.salvou).toBe(0);
    expect(document.body.textContent).toContain('Não foi possível salvar o acontecimento.');
  });
});
