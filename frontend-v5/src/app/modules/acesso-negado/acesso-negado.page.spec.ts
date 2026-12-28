import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { TipoUsuarioEnum } from '@contratados-rpg/shared/enums';

import { SessaoService } from '../../core/services/sessao.service';
import {
  AcessoNegadoPage,
  FRAGMENTOS_MENSAGEM_EXPURGADOS,
  MENSAGENS_ACESSO_NEGADO,
  MOLDES_REGISTRO_EXPURGADO,
  expurgarTexto,
} from './acesso-negado.page';

describe('AcessoNegadoPage', () => {
  let fixture: ComponentFixture<AcessoNegadoPage>;
  let raiz: HTMLElement;

  beforeEach(async () => {
    /** Uma sessão deixada por outro arquivo mudaria a mensagem. */
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [AcessoNegadoPage],
      providers: [provideRouter([]), provideHttpClient()],
    }).compileComponents();
    fixture = TestBed.createComponent(AcessoNegadoPage);
    raiz = fixture.nativeElement;
    fixture.detectChanges();
  });

  it('usa a marca institucional, censura textual e retorno evidente', () => {
    expect(raiz.querySelector('app-marca')).not.toBeNull();
    expect(raiz.textContent).toContain('████');
    expect(raiz.textContent).toContain('DADOS EXPURGADOS');
    expect(raiz.textContent).toContain('REDACTED');
    expect(raiz.querySelector<HTMLAnchorElement>('a[href="/fichas"]')?.textContent)
      .toContain('Retornar ao painel');
  });

  it('seleciona uma das mensagens e a mantém estável durante a instância', () => {
    const textoInicial = raiz.textContent ?? '';
    const encontrada = MENSAGENS_ACESSO_NEGADO.find((mensagem) => textoInicial.includes(mensagem));

    expect(MENSAGENS_ACESSO_NEGADO).toHaveLength(32);
    expect(MENSAGENS_ACESSO_NEGADO.every((mensagem) => mensagem.length >= 100)).toBe(true);
    expect(encontrada).toBeDefined();
    expect(raiz.querySelector('.contencao__mensagem')?.textContent).toContain('█');
    expect(FRAGMENTOS_MENSAGEM_EXPURGADOS).toHaveLength(8);
    fixture.detectChanges();
    expect(raiz.textContent).toContain(encontrada!);
  });

  it('expurga todas as letras e preserva o ritmo do molde documental', () => {
    expect(expurgarTexto('Lorem ipsum, dolor sit amet.')).toBe('█████ █████, █████ ███ ████.');
    expect(expurgarTexto('ÁREA 4-B')).toBe('████ 4-█');
    expect(MOLDES_REGISTRO_EXPURGADO.length).toBeGreaterThanOrEqual(8);
  });

  it('renderiza um registro variável sem expor o Lorem Ipsum', () => {
    const registro = raiz.querySelector('.contencao__censura')?.textContent?.trim() ?? '';

    expect(registro).toMatch(/^([█\s.,;:!?—-])+$/u);
    expect(registro).toContain(' ');
    expect(registro.length).toBeGreaterThan(100);
    expect(registro.toLowerCase()).not.toContain('lorem');

    fixture.detectChanges();
    expect(raiz.querySelector('.contencao__censura')?.textContent?.trim()).toBe(registro);
  });

  it('diz o motivo a quem ainda não pode entrar e deixa trocar de conta (m13-03)', () => {
    const sessao = TestBed.inject(SessaoService);
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    sessao.substituirSessao({
      token: 't', id: 1, login: 'a', nome: 'A', tipo: TipoUsuarioEnum.NORMAL,
    } as never);
    fixture.detectChanges();

    expect(raiz.textContent).toContain('só testers e admins entram neste site');
    expect(raiz.querySelector('a[href="/fichas"]')).toBeNull();
    raiz.querySelector<HTMLButtonElement>('button.contencao__acao')!.click();
    expect(sessao.autenticado()).toBe(false);
    expect(navegar).toHaveBeenCalledWith(['/login']);
  });
});
