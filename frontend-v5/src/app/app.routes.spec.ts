import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { routes } from './app.routes';
import { chaveNavegador } from './core/navegador/chave-navegador';

/**
 * Prova o roteamento de autenticação (m2-06): as rotas públicas `/login` e `/registro`
 * resolvem (apesar da rota `''` da home coexistir com a `''` que carrega o módulo de
 * autenticação) e as rotas privadas redirecionam ao login quando não há sessão. E as áreas que ainda
 * não chegaram à 5.0.0 (m13-01), que abrem a página de área desligada.
 */
describe('Rotas — autenticação', () => {
  const CHAVE_SESSAO = chaveNavegador('sessao');

  async function navegar(url: string): Promise<{ elemento: HTMLElement; urlFinal: string }> {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter(routes, withComponentInputBinding()),
      ],
    });
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    return {
      elemento: harness.routeNativeElement as HTMLElement,
      urlFinal: TestBed.inject(Router).url,
    };
  }

  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('resolve a tela pública de login', async () => {
    const { elemento } = await navegar('/login');
    expect(elemento.querySelector('.autenticacao')).not.toBeNull();
  });

  it('resolve a tela pública de registro', async () => {
    const { elemento } = await navegar('/registro');
    expect(elemento.querySelector('.autenticacao')).not.toBeNull();
  });

  it('leva a raiz a /fichas, que exige sessão', async () => {
    const { urlFinal } = await navegar('/');
    expect(urlFinal).toBe('/login?retorno=%2Ffichas');
  });

  it('redireciona /perfil ao login quando sem sessão', async () => {
    const { urlFinal } = await navegar('/perfil');
    expect(urlFinal).toBe('/login?retorno=%2Fperfil');
  });

  it('libera /perfil com sessão aberta (tela de perfil)', async () => {
    localStorage.setItem(
      CHAVE_SESSAO,
      JSON.stringify({ token: 't', id: 1, login: 'a', nome: 'Agente A', tipo: 'TESTER' }),
    );
    const { elemento, urlFinal } = await navegar('/perfil');
    expect(urlFinal).toBe('/perfil');
    expect(elemento.querySelector('.perfil')).not.toBeNull();
  });

  it.each(['/fichas', '/fichas/12', '/campanhas', '/campanhas/1/ficha/nova'])(
    'pede sessão em %s e, com ela, diz que a área ainda não chegou',
    async (url) => {
      expect((await navegar(url)).urlFinal).toBe(`/login?retorno=${encodeURIComponent(url)}`);

      TestBed.resetTestingModule();
      localStorage.setItem(
        CHAVE_SESSAO,
        JSON.stringify({ token: 't', id: 1, login: 'a', nome: 'Agente A', tipo: 'TESTER' }),
      );
      const { elemento, urlFinal } = await navegar(url);
      expect(urlFinal).toBe(url);
      expect(elemento.querySelector('.area-desligada')).not.toBeNull();
    },
  );

  it.each(['/', '/fichas', '/campanhas', '/perfil', '/admin/usuarios'])(
    'leva o jogador comum de %s à página de acesso negado (m13-03)',
    async (url) => {
      localStorage.setItem(
        CHAVE_SESSAO,
        JSON.stringify({ token: 't', id: 1, login: 'a', nome: 'Agente A', tipo: 'NORMAL' }),
      );
      expect((await navegar(url)).urlFinal).toBe('/acesso-negado');
    },
  );

  it.each(['/simulacao', '/simulacao/atributos', '/regras'])(
    'mostra %s como área desligada mesmo sem sessão',
    async (url) => {
      const { elemento, urlFinal } = await navegar(url);
      expect(urlFinal).toBe(url);
      expect(elemento.querySelector('.area-desligada')).not.toBeNull();
    },
  );
});
