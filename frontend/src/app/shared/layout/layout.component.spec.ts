import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { VERSAO_SISTEMA } from '@contratados-rpg/shared';
import { TipoUsuarioEnum } from '@contratados-rpg/shared/enums';

import { PassagemSiteService } from '../../core/services/passagem-site.service';
import { TopbarContextoService } from '../../core/services/topbar-contexto.service';
import { VersaoService } from '../../core/services/versao.service';
import { RegrasConsultaService } from '../../modules/regras/regras-consulta.service';
import { Layout } from './layout.component';

@Component({ selector: 'app-rota-layout-teste-a', template: '<p>Conteudo A</p>' })
class RotaLayoutTesteA {}

@Component({ selector: 'app-rota-layout-teste-b', template: '<p>Conteudo B</p>' })
class RotaLayoutTesteB {}

describe('Layout — leitor global de documentos', () => {
  const CHAVE_SESSAO = 'contratados-rpg.sessao';

  async function montar(autenticado: boolean, tipo = TipoUsuarioEnum.NORMAL) {
    localStorage.clear();
    if (autenticado) {
      localStorage.setItem(
        CHAVE_SESSAO,
        JSON.stringify({ token: 'token', id: 1, login: 'agente', nome: 'Agente Teste', tipo }),
      );
    }

    TestBed.configureTestingModule({
      imports: [Layout],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'conteudo-a', component: RotaLayoutTesteA },
          { path: 'conteudo-b', component: RotaLayoutTesteB },
          { path: 'acesso-negado', component: RotaLayoutTesteB },
        ]),
      ],
    });
    await TestBed.compileComponents();

    const fixture = TestBed.createComponent(Layout);
    fixture.detectChanges();
    await fixture.whenStable();

    return {
      fixture,
      raiz: fixture.nativeElement as HTMLElement,
    };
  }

  afterEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('style');
  });

  it('mostra Admin com destino direto somente para administrador', async () => {
    const { raiz } = await montar(true, TipoUsuarioEnum.ADMIN);
    const link = raiz.querySelector<HTMLAnchorElement>('.topbar__item--admin');
    expect(link?.textContent).toContain('Admin');
    expect(link?.getAttribute('href')).toBe('/admin/usuarios');
  });

  it('oferece o Contratados 5 no menu do perfil só a tester e admin, e pede a passagem', async () => {
    for (const [tipo, esperado] of [
      [TipoUsuarioEnum.NORMAL, false],
      [TipoUsuarioEnum.TESTER, true],
      [TipoUsuarioEnum.ADMIN, true],
    ] as const) {
      TestBed.resetTestingModule();
      const { fixture, raiz } = await montar(true, tipo);
      const abrir = vi.spyOn(TestBed.inject(PassagemSiteService), 'abrir').mockReturnValue();
      raiz.querySelector<HTMLButtonElement>('.topbar__perfil-gatilho')!.click();
      fixture.detectChanges();
      const item = Array.from(raiz.querySelectorAll<HTMLButtonElement>('.topbar__perfil-item'))
        .find((botao) => botao.textContent?.includes('Contratados 5'));
      expect(item !== undefined).toBe(esperado);

      item?.click();
      fixture.detectChanges();
      expect(abrir).toHaveBeenCalledTimes(esperado ? 1 : 0);
      expect(raiz.querySelector('.topbar__perfil-menu') === null).toBe(esperado);
    }
  });

  it('não renderiza a topbar na rota isolada de acesso negado', async () => {
    const { fixture, raiz } = await montar(true, TipoUsuarioEnum.ADMIN);
    await TestBed.inject(Router).navigateByUrl('/acesso-negado');
    fixture.detectChanges();

    expect(raiz.querySelector('.topbar')).toBeNull();
    expect(raiz.querySelector('.conteudo--isolado')).not.toBeNull();
  });

  it.each([TipoUsuarioEnum.NORMAL, TipoUsuarioEnum.TESTER])('oculta Admin para %s', async (tipo) => {
    const { raiz } = await montar(true, tipo);
    expect(raiz.querySelector('.topbar__item--admin')).toBeNull();
  });

  it('mostra Campanhas e Fichas com ícones distintos, sem duplicata no perfil', async () => {
    const { fixture, raiz } = await montar(true);
    const campanhas = raiz.querySelector<HTMLAnchorElement>('nav a[href="/campanhas"]');
    const fichas = raiz.querySelector<HTMLAnchorElement>('nav a[href="/fichas"]');

    expect(campanhas?.textContent).toContain('Campanhas');
    expect(campanhas?.querySelector('app-icone')?.getAttribute('nome')).toBe('campanhas');
    expect(fichas?.querySelector('app-icone')?.getAttribute('nome')).toBe('ficha');

    raiz.querySelector<HTMLButtonElement>('.topbar__perfil-gatilho')!.click();
    fixture.detectChanges();
    expect(raiz.querySelector('.topbar__perfil-menu a[href="/campanhas"]')).toBeNull();
  });

  it('mostra selo no gatilho para administrador e tester, mas não para normal', async () => {
    const admin = await montar(true, TipoUsuarioEnum.ADMIN);
    expect(admin.raiz.querySelector('.topbar__tipo--admin')).not.toBeNull();

    TestBed.resetTestingModule();
    const tester = await montar(true, TipoUsuarioEnum.TESTER);
    expect(tester.raiz.querySelector('.topbar__tipo--tester')).not.toBeNull();

    TestBed.resetTestingModule();
    const normal = await montar(true, TipoUsuarioEnum.NORMAL);
    expect(normal.raiz.querySelector('.topbar__tipo--normal')).not.toBeNull();
    expect(normal.raiz.querySelector('.topbar__avatar')).toBeNull();
  });

  it.each([['anônimo', false], ['autenticado', true]])(
    'abre o painel público de Regras sem trocar rota para usuário %s', async (_cenario, autenticado) => {
      const { raiz } = await montar(autenticado as boolean);
      const link = raiz.querySelector<HTMLButtonElement>('nav button[aria-label="Abrir Regras"]');
      expect(link).not.toBeNull();
      expect(link!.textContent).toContain('Regras');
      expect(link!.getAttribute('aria-label')).toBe('Abrir Regras');
      expect(link!.querySelector('app-icone')?.getAttribute('nome')).toBe('documentos');
      expect(raiz.querySelector('iframe[src$=".pdf"]')).toBeNull();
      expect(raiz.querySelectorAll('app-regras-flutuante')).toHaveLength(0);
      const abrir = vi.spyOn(TestBed.inject(RegrasConsultaService), 'abrir')
        .mockImplementation(() => undefined);
      const url = TestBed.inject(Router).url;
      link!.click();
      expect(abrir).toHaveBeenCalledOnce();
      expect(TestBed.inject(Router).url).toBe(url);
    },
  );
});

/**
 * Prova o chrome da topbar (ui-21): slot de contexto vazio/preenchido, selo de tempo real montado
 * uma única vez na barra (a lógica de silêncio/aviso é do `IndicadorTempoReal`, provada à parte),
 * e `Escape` fechando o dropdown de perfil com o foco devolvido ao gatilho.
 */
describe('Layout — chrome da topbar (ui-21)', () => {
  const CHAVE_SESSAO = 'contratados-rpg.sessao';

  async function montar(autenticado: boolean) {
    localStorage.clear();
    if (autenticado) {
      localStorage.setItem(
        CHAVE_SESSAO,
        JSON.stringify({
          token: 'token',
          id: 1,
          login: 'agente',
          nome: 'Agente Teste',
          tipo: TipoUsuarioEnum.NORMAL,
        }),
      );
    }

    TestBed.configureTestingModule({
      imports: [Layout],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    });
    await TestBed.compileComponents();

    const fixture = TestBed.createComponent(Layout);
    fixture.detectChanges();
    await fixture.whenStable();

    return {
      fixture,
      raiz: fixture.nativeElement as HTMLElement,
      topbarContexto: TestBed.inject(TopbarContextoService),
    };
  }

  afterEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('style');
  });

  it('slot de contexto vazio: sem separador nem buraco (nada renderizado)', async () => {
    const { raiz } = await montar(true);
    expect(raiz.querySelector('.topbar__contexto')).toBeNull();
  });

  it('slot de contexto preenchido: mostra o separador "//" e o rótulo', async () => {
    const { fixture, raiz, topbarContexto } = await montar(true);
    topbarContexto.definir('Campanha Alfa');
    fixture.detectChanges();

    const contexto = raiz.querySelector('.topbar__contexto');
    expect(contexto?.querySelector('.topbar__contexto-separador')?.textContent).toBe('//');
    expect(contexto?.querySelector('.topbar__contexto-rotulo')?.textContent).toBe('Campanha Alfa');
  });

  it('some de volta quando a página limpa o contexto ao sair', async () => {
    const { fixture, raiz, topbarContexto } = await montar(true);
    topbarContexto.definir('Campanha Alfa');
    fixture.detectChanges();
    expect(raiz.querySelector('.topbar__contexto')).not.toBeNull();

    topbarContexto.limpar();
    fixture.detectChanges();
    expect(raiz.querySelector('.topbar__contexto')).toBeNull();
  });

  it('monta o selo de tempo real uma única vez na topbar, autenticado ou não', async () => {
    const autenticado = await montar(true);
    expect(autenticado.raiz.querySelectorAll('app-indicador-tempo-real')).toHaveLength(1);

    TestBed.resetTestingModule();
    const anonimo = await montar(false);
    expect(anonimo.raiz.querySelectorAll('app-indicador-tempo-real')).toHaveLength(1);
  });

  it('Escape fecha o dropdown de perfil e devolve o foco ao gatilho', async () => {
    const { fixture, raiz } = await montar(true);
    const gatilho = raiz.querySelector<HTMLButtonElement>('.topbar__perfil-gatilho')!;
    gatilho.click();
    fixture.detectChanges();
    expect(raiz.querySelector('.topbar__perfil-menu')).not.toBeNull();

    raiz
      .querySelector('.topbar__perfil')!
      .dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();

    expect(raiz.querySelector('.topbar__perfil-menu')).toBeNull();
    expect(document.activeElement).toBe(gatilho);
  });

  it('Escape não faz nada quando o dropdown já está fechado', async () => {
    const { fixture, raiz } = await montar(true);

    expect(() =>
      raiz
        .querySelector('.topbar__perfil')!
        .dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })),
    ).not.toThrow();
    fixture.detectChanges();
    expect(raiz.querySelector('.topbar__perfil-menu')).toBeNull();
  });
});

/**
 * Versão do sistema na topbar (pn-01): chip ao lado da marca (com ponto quando há versão nova) e o
 * item "Novidades" dentro do menu do perfil (que só aparece no mobile, por CSS). Ambos levam a
 * `/patchnotes` e valem também deslogado — a página é pública.
 */
describe('Layout — versão do sistema (pn-01)', () => {
  async function montar(autenticado: boolean) {
    localStorage.clear();
    if (autenticado) {
      localStorage.setItem(
        'contratados-rpg.sessao',
        JSON.stringify({
          token: 'token',
          id: 1,
          login: 'agente',
          nome: 'Agente Teste',
          tipo: TipoUsuarioEnum.NORMAL,
        }),
      );
    }
    TestBed.configureTestingModule({
      imports: [Layout],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([{ path: 'patchnotes', children: [] }])],
    });
    await TestBed.compileComponents();
    const fixture = TestBed.createComponent(Layout);
    fixture.detectChanges();
    await fixture.whenStable();
    return { fixture, raiz: fixture.nativeElement as HTMLElement };
  }

  afterEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('style');
  });

  it('mostra o chip com a versão e o link para os patchnotes, mesmo deslogado', async () => {
    const { raiz } = await montar(false);
    const chip = raiz.querySelector<HTMLAnchorElement>('.topbar__versao')!;

    expect(chip.textContent?.trim()).toBe(`v${VERSAO_SISTEMA}`);
    expect(chip.getAttribute('href')).toBe('/patchnotes');
    expect(chip.getAttribute('aria-label')).toContain(VERSAO_SISTEMA);
  });

  it('acende o ponto enquanto a versão atual não foi vista e apaga ao marcá-la', async () => {
    const { fixture, raiz } = await montar(false);
    expect(raiz.querySelector('.topbar__versao .topbar__versao-ponto')).not.toBeNull();

    TestBed.inject(VersaoService).marcarVista();
    fixture.detectChanges();

    expect(raiz.querySelector('.topbar__versao .topbar__versao-ponto')).toBeNull();
  });

  it('põe "Novidades" com a versão no menu do perfil', async () => {
    const { fixture, raiz } = await montar(true);
    raiz.querySelector<HTMLButtonElement>('.topbar__perfil-gatilho')!.click();
    fixture.detectChanges();

    const item = raiz.querySelector<HTMLAnchorElement>('.topbar__perfil-menu .topbar__perfil-versao')!;
    expect(item.getAttribute('href')).toBe('/patchnotes');
    expect(item.textContent).toContain('Novidades');
    expect(item.textContent).toContain(`v${VERSAO_SISTEMA}`);
  });

  it('fecha o menu do perfil ao seguir para as novidades', async () => {
    const { fixture, raiz } = await montar(true);
    raiz.querySelector<HTMLButtonElement>('.topbar__perfil-gatilho')!.click();
    fixture.detectChanges();
    raiz.querySelector<HTMLAnchorElement>('.topbar__perfil-versao')!.click();
    fixture.detectChanges();

    expect(raiz.querySelector('.topbar__perfil-menu')).toBeNull();
  });
});
