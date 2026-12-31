import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { VERSAO_SISTEMA } from '@contratados-rpg/shared';
import { TipoUsuarioEnum } from '@contratados-rpg/shared/enums';

import { chaveNavegador } from '../../core/navegador/chave-navegador';
import { TopbarContextoService } from '../../core/services/topbar-contexto.service';
import { VersaoService } from '../../core/services/versao.service';
import { CHAVE_BARRA } from './barra-lateral/barra-lateral.component';
import { Layout } from './layout.component';

@Component({ selector: 'app-rota-layout-teste', template: '<p>Conteudo</p>' })
class RotaLayoutTeste {}

interface Cenario {
  readonly tipo?: TipoUsuarioEnum | null;
  readonly celular?: boolean;
  readonly recolhida?: boolean;
}

async function montar({ tipo = TipoUsuarioEnum.NORMAL, celular, recolhida }: Cenario = {}) {
  localStorage.clear();
  if (tipo) {
    localStorage.setItem(
      chaveNavegador('sessao'),
      JSON.stringify({ token: 'token', id: 1, login: 'agente', nome: 'Agente Teste', tipo }),
    );
  }
  if (recolhida) localStorage.setItem(CHAVE_BARRA, 'recolhida');
  if (celular) {
    vi.stubGlobal('matchMedia', (consulta: string) => ({
      matches: consulta === '(max-width: 819px)',
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }));
  }

  TestBed.configureTestingModule({
    imports: [Layout],
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      provideRouter(
        ['acesso-negado', 'login', 'registro', 'patchnotes'].map((path) => ({
          path,
          component: RotaLayoutTeste,
        })),
      ),
    ],
  });
  const fixture = TestBed.createComponent(Layout);
  await atualizar(fixture);
  const raiz = fixture.nativeElement as HTMLElement;

  const gaveta = (id: string) => raiz.querySelector<HTMLElement>(`[data-gaveta="${id}"]`);
  const abrir = async (id: string) => {
    gaveta(id)!.querySelector<HTMLButtonElement>('.barra-lateral__puxar')!.click();
    await atualizar(fixture);
    return gaveta(id)!;
  };
  return { fixture, raiz, gaveta, abrir };
}

async function atualizar(fixture: ComponentFixture<Layout>): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

const links = (dentro: Element) =>
  [...dentro.querySelectorAll('a.item-gaveta')].map((link) => link.getAttribute('href'));

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
  document.documentElement.removeAttribute('style');
});

describe('Layout — navegação e identidade', () => {
  it('mostra só o que já existe na 5.0.0, sem duplicata na gaveta da pessoa (m13-01)', async () => {
    const { gaveta, abrir } = await montar();

    expect(links(gaveta('contratados')!)).toEqual(['/campanhas', '/fichas']);
    expect(links(await abrir('pessoa'))).toEqual(['/perfil', '/patchnotes']);
  });

  it('mostra Admin com destino direto somente para administrador', async () => {
    const { gaveta } = await montar({ tipo: TipoUsuarioEnum.ADMIN });

    expect(links(gaveta('contratados')!)).toContain('/admin/usuarios');
  });

  it.each([TipoUsuarioEnum.NORMAL, TipoUsuarioEnum.TESTER])('oculta Admin para %s', async (tipo) => {
    const { gaveta } = await montar({ tipo });

    expect(links(gaveta('contratados')!)).not.toContain('/admin/usuarios');
  });

  it.each(Object.values(TipoUsuarioEnum))('marca o tipo da conta %s na gaveta', async (tipo) => {
    const { gaveta } = await montar({ tipo });

    expect(gaveta('pessoa')!.querySelector(`[data-conta="${tipo}"]`)).not.toBeNull();
  });

  it('não tem barra na rota isolada de acesso negado', async () => {
    const { fixture, raiz } = await montar({ tipo: TipoUsuarioEnum.ADMIN });
    await TestBed.inject(Router).navigateByUrl('/acesso-negado');
    await atualizar(fixture);

    expect(raiz.querySelector('app-barra-lateral')).toBeNull();
    expect(raiz.querySelector('.conteudo--isolado')).not.toBeNull();
    expect(raiz.classList).toContain('sem-barra');
  });

  it.each(['/login?retorno=%2Fperfil', '/registro'])(
    'tira a barra em %s, mas mantém os avisos e as confirmações',
    async (url) => {
      const { fixture, raiz } = await montar({ tipo: null });
      await TestBed.inject(Router).navigateByUrl(url);
      await atualizar(fixture);

      expect(raiz.querySelector('app-barra-lateral')).toBeNull();
      expect(raiz.querySelector('app-notificacoes')).not.toBeNull();
      expect(raiz.querySelector('app-confirmacao')).not.toBeNull();
    },
  );

  it.each([null, TipoUsuarioEnum.NORMAL])(
    'diz com que regras a pessoa está, com a conta %s (m13-01)',
    async (tipo) => {
      const { raiz } = await montar({ tipo });

      expect(raiz.querySelector('.barra-lateral__regras')?.textContent?.trim()).toBe('Regras 5.0.0');
    },
  );

  it('sem sessão, oferece Entrar, Novidades e Tema', async () => {
    const { raiz, gaveta } = await montar({ tipo: null });

    expect(gaveta('contratados')).toBeNull();
    expect(links(raiz)).toEqual(['/login', '/patchnotes']);
    expect(raiz.querySelector('app-configuracoes-tema')).not.toBeNull();
  });

  it('a gaveta da campanha aparece com o contexto e some quando a página limpa', async () => {
    const { fixture, gaveta } = await montar();
    const contexto = TestBed.inject(TopbarContextoService);
    expect(gaveta('campanha')).toBeNull();

    contexto.definirCampanha({ id: 5, nome: 'Campanha Alfa', papel: 'JOGADOR' });
    await atualizar(fixture);
    expect(gaveta('campanha')!.textContent).toContain('Campanha Alfa');
    expect(links(gaveta('campanha')!)).toContain('/campanhas/5/quadro');

    contexto.limpar();
    await atualizar(fixture);
    expect(gaveta('campanha')).toBeNull();
  });

  it.each([null, TipoUsuarioEnum.NORMAL])(
    'monta o aviso de tempo real uma única vez, com a conta %s',
    async (tipo) => {
      const { raiz } = await montar({ tipo });

      expect(raiz.querySelectorAll('app-indicador-tempo-real')).toHaveLength(1);
    },
  );

  it('encerra a sessão pela gaveta da pessoa', async () => {
    const { fixture, gaveta, abrir } = await montar();
    const pessoa = await abrir('pessoa');

    pessoa.querySelector<HTMLButtonElement>('.item-gaveta--sair')!.click();
    await atualizar(fixture);

    expect(gaveta('contratados')).toBeNull();
    expect(localStorage.getItem(chaveNavegador('sessao'))).toBeNull();
  });

  it('o Escape não faz nada com as gavetas fechadas', async () => {
    const { fixture, raiz } = await montar({ recolhida: true });

    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await atualizar(fixture);

    expect(raiz.querySelector('.barra-lateral__ao-lado')).toBeNull();
  });

  it('no celular monta só a barra do celular, e o Mais fecha ao seguir um item', async () => {
    const { fixture, raiz } = await montar({ celular: true });
    expect(raiz.querySelector('app-barra-lateral')).toBeNull();
    expect(raiz.querySelectorAll('app-indicador-tempo-real')).toHaveLength(1);

    raiz.querySelector<HTMLButtonElement>('.barra-celular__mais-gatilho')!.click();
    await atualizar(fixture);
    raiz
      .querySelector<HTMLAnchorElement>('.barra-celular__mais a[href="/patchnotes"]')!
      .click();
    await atualizar(fixture);

    expect(raiz.querySelector('.barra-celular__mais')).toBeNull();
  });
});

describe('Layout — versão do sistema (pn-01)', () => {
  it('leva às novidades com a versão, mesmo sem sessão', async () => {
    const { raiz } = await montar({ tipo: null });
    const item = raiz.querySelector<HTMLAnchorElement>('a.item-gaveta[href="/patchnotes"]')!;

    expect(item.textContent).toContain('Novidades');
    expect(item.textContent).toContain(`v${VERSAO_SISTEMA}`);
  });

  it('acende o ponto da gaveta enquanto a versão não foi vista', async () => {
    const { fixture, gaveta } = await montar();
    expect(gaveta('pessoa')!.querySelector('.barra-lateral__ponto')).not.toBeNull();

    TestBed.inject(VersaoService).marcarVista();
    await atualizar(fixture);

    expect(gaveta('pessoa')!.querySelector('.barra-lateral__ponto')).toBeNull();
  });
});
