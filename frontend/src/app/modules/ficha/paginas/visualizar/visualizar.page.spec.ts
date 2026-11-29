import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, provideRouter } from '@angular/router';
import { NEVER, Subject, of, throwError } from 'rxjs';
import {
  ArquetipoEnum,
  ClasseEnum,
  FormacaoBonusEnum,
  HabilidadeCategoriaEnum,
  RolagemVisibilidadeEnum,
  SeveridadeLesaoEnum,
  TipoCampanhaMembroPapelEnum,
} from '@contratados-rpg/shared/enums';
import {
  calcularAreaPercepcao,
  calcularDanoCorpo,
  calcularDefesa,
  calcularDerivados,
  calcularDeslocamento,
  calcularEnergia,
  calcularInventario,
  calcularVida,
} from '@contratados-rpg/shared/regras/agente';
import type { CampanhaMembroResumoDto } from '@contratados-rpg/shared/dtos/campanha';
import type {
  FichaAcessoResumoDto,
  FichaAcessoRevogadoDto,
  FichaAlterarDto,
  FichaAlteradaDto,
  FichaJogadorDadosDto,
  FichaOrigemDto,
  FichaRecuperadaDto,
} from '@contratados-rpg/shared/dtos/ficha';
import type { RolagemResumoDto } from '@contratados-rpg/shared/dtos/rolagem';

import { FichaVisualizar } from './visualizar.page';
import { BandejaDadosService } from '../../../../shared/bandeja-dados/bandeja-dados.service';
import { ConfirmacaoService } from '../../../../shared/ui/confirmacao/confirmacao.service';
import { NotificacaoService } from '../../../../shared/ui/notificacao/notificacao.service';
import type { AjusteAtributos } from '../../componentes/ficha-visualizacao/ficha-visualizacao.component';
import { FichaService } from '../../ficha.service';
import { CampanhaService } from '../../../campanha/campanha.service';
import { SessaoService } from '../../../../core/services/sessao.service';
import { TempoRealService } from '../../../../core/services/tempo-real.service';
import { CampanhaCenaAtivaService } from '../../../campanha/componentes/campanha-ir-para/campanha-cena-ativa.service';

/**
 * Prova a ficha numa tela só (m3-07): leitura por padrão e **edição no próprio lugar** para
 * dono/mestre (o botão "Editar" troca a leitura pelo formulário na mesma tela; salvar chama
 * `alterarFicha`). Reflete a permissão que o backend arbitra (§14) — um membro comum só vê a
 * ficha, sem editar nem gerir acesso. As ações de acesso disparam os métodos do `FichaService`.
 */
describe('FichaVisualizar', () => {
  const dados: FichaJogadorDadosDto = {
    classe: ClasseEnum.COMBATENTE,
    arquetipo: null,
    nivel: 2,
    prestigio: 0,
    atributos: {
      destreza: 1,
      forca: 1,
      luta: 1,
      pontaria: 1,
      vigor: 1,
      intelecto: 1,
      medicina: 1,
      sentidos: 1,
      social: 1,
      vontade: 1,
    },
    maestria: null,
    estado: { vidaAtual: 5, energiaAtual: 5, sequelas: [], traumas: [], lesoes: [] },
    habilidades: [],
    inventario: { itens: [], amplificadores: [] },
    anotacoes: '',
  };

  /** A ficha 42 como o REST a devolve no boot de `montar` (sem `dadosExtra`). */
  function recuperadaBase(): FichaRecuperadaDto {
    return {
      id: 42,
      campanhaId: 9,
      usuarioId: 7,
      nome: 'Kane',
      cor: null,
      imagemUrl: null,
      imagemFoco: null,
      oculta: false,
      dados,
    };
  }

  const membros: CampanhaMembroResumoDto[] = [
    { usuarioId: 7, nome: 'Dono', papel: TipoCampanhaMembroPapelEnum.JOGADOR, fichas: [] },
    { usuarioId: 11, nome: 'Vera', papel: TipoCampanhaMembroPapelEnum.JOGADOR, fichas: [] },
    { usuarioId: 99, nome: 'Mestre', papel: TipoCampanhaMembroPapelEnum.MESTRE, fichas: [] },
  ];

  function montar(opcoes: {
    usuarioLogadoId: number;
    acessos?: FichaAcessoResumoDto[];
    abaUrl?: string;
    /** m3-28: sem `:campanhaId` na URL, simulando a rota `/fichas/:id` (acervo). */
    semCampanhaNaRota?: boolean;
    /** m3-28: `campanhaId` da ficha carregada — só relevante junto de `semCampanhaNaRota`. */
    fichaCampanhaId?: number | null;
    /** Sobrescreve trechos de `dados` (ex.: `estado.vidaMaxima` para testar o Machucado, I-032). */
    dadosExtra?: Partial<FichaJogadorDadosDto>;
  }) {
    const recuperada: FichaRecuperadaDto = {
      id: 42,
      campanhaId: opcoes.semCampanhaNaRota ? (opcoes.fichaCampanhaId ?? null) : 9,
      usuarioId: 7,
      nome: 'Kane',
      cor: null,
      imagemUrl: null,
      imagemFoco: null,
      oculta: false,
      dados: { ...dados, ...opcoes.dadosExtra },
    };
    const fichaService = {
      recuperarFicha: vi.fn(() => of(recuperada)),
      listarAcessos: vi.fn(() => of(opcoes.acessos ?? [])),
      concederAcesso: vi.fn(() => of({ id: 1, fichaId: 42, usuarioId: 11 })),
      revogarAcesso: vi.fn(() => of({ fichaId: 42, usuarioId: 11 })),
      alterarFicha: vi.fn(
        () => of({ id: 42, campanhaId: 9, usuarioId: 7, nome: 'Novo', dados } as FichaAlteradaDto),
      ),
      atribuirCampanha: vi.fn(() => of({ id: 42, campanhaId: null })),
      excluirFicha: vi.fn(() => of(undefined)),
    };
    const campanhaService = {
      listarMembros: vi.fn(() => of(membros)),
      recuperarCampanha: vi.fn(() => of({ nome: 'Operação de teste' })),
    };
    const sessaoService = {
      usuario: () => ({ id: opcoes.usuarioLogadoId, login: 'u', nome: 'U', token: 't' }),
    };

    // Stub do tempo real: `Subject`s controláveis para `ficha:alterada`/`ficha:acesso-revogado` e um
    // Signal de reconexão.
    const fichaAlterada$ = new Subject<FichaAlteradaDto>();
    const acessoRevogado$ = new Subject<FichaAcessoRevogadoDto>();
    const rolagemRegistrada$ = new Subject<RolagemResumoDto>();
    const reconexao = signal(0);
    const reconexao$ = new Subject<void>();
    const tempoRealService = {
      conectar: vi.fn(),
      entrarSalaFicha: vi.fn(),
      sairSalaFicha: vi.fn(),
      entrarSalaCampanha: vi.fn(),
      sairSalaCampanha: vi.fn(),
      fichaAlterada$: fichaAlterada$.asObservable(),
      acessoRevogado$: acessoRevogado$.asObservable(),
      rolagemRegistrada$: rolagemRegistrada$.asObservable(),
      rolagemExcluida$: new Subject().asObservable(),
      reconexao,
      reconexao$: reconexao$.asObservable(),
      conectado: signal(true),
    };
    const notificacaoService = { notificar: vi.fn() };

    TestBed.configureTestingModule({
      imports: [FichaVisualizar],
      providers: [ { provide: CampanhaCenaAtivaService, useValue: { observar: () => of(null) } },
        provideRouter([]),
        { provide: FichaService, useValue: fichaService },
        { provide: CampanhaService, useValue: campanhaService },
        { provide: SessaoService, useValue: sessaoService },
        { provide: TempoRealService, useValue: tempoRealService },
        { provide: NotificacaoService, useValue: notificacaoService },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              // `ParamMap.get` real devolve `null` (não `undefined`) para uma chave ausente — o
              // `Map` do teste precisa da entrada explícita pra `lerParamRota` (`valor !== null`)
              // simular a ausência de `:campanhaId` sob `/fichas/:id` corretamente.
              paramMap: new Map<string, string | null>(
                opcoes.semCampanhaNaRota
                  ? [['campanhaId', null], ['id', '42']]
                  : [['campanhaId', '9'], ['id', '42']],
              ),
              queryParamMap: new Map<string, string>(
                opcoes.abaUrl ? [['aba', opcoes.abaUrl]] : [],
              ),
            },
            parent: null,
          },
        },
      ],
    });

    const fixture = TestBed.createComponent(FichaVisualizar);
    const router = TestBed.inject(Router);
    const navegarEspiao = vi.spyOn(router, 'navigate');
    fixture.detectChanges();
    /**
     * `ficha:alterada` como o servidor faz: o documento passa a ser o do REST (dono/mestre buscam
     * o completo ao receber o eco — P-080) e o evento chega pela sala.
     */
    const emitirAlteracao = (remota: FichaAlteradaDto) => {
      fichaService.recuperarFicha.mockReturnValue(of(remota as FichaRecuperadaDto));
      fichaAlterada$.next(remota);
    };
    return {
      fixture,
      raiz: fixture.nativeElement as HTMLElement,
      fichaService,
      campanhaService,
      tempoRealService,
      fichaAlterada$,
      emitirAlteracao,
      acessoRevogado$,
      rolagemRegistrada$,
      reconexao,
      reconexao$,
      notificacaoService,
      navegarEspiao,
    };
  }

  it('reconexão 403 limpa documento e sai pelo fluxo canônico (P-130)', () => {
    const { fixture, fichaService, reconexao$, navegarEspiao } = montar({ usuarioLogadoId: 11 });
    fichaService.recuperarFicha.mockReturnValue(throwError(() => ({ status: 403 })));
    reconexao$.next();
    expect(fixture.componentInstance['ficha']()).toBeNull();
    expect(navegarEspiao).toHaveBeenCalled();
  });

  it('resposta anterior de reconexão não restaura ficha após revogação online', () => {
    const { fixture, fichaService, reconexao$, acessoRevogado$ } = montar({ usuarioLogadoId: 11 });
    const antiga = fixture.componentInstance['ficha']()!;
    const resposta$ = new Subject<FichaRecuperadaDto>();
    fichaService.recuperarFicha.mockReturnValue(resposta$);
    reconexao$.next();
    acessoRevogado$.next({ fichaId: 42, usuarioId: 11 });
    resposta$.next(antiga);
    expect(fixture.componentInstance['ficha']()).toBeNull();
  });

  it('falha transitória na reconexão não revoga o documento e permite retentar', () => {
    const { fixture, fichaService, reconexao$, navegarEspiao } = montar({ usuarioLogadoId: 11 });
    const antiga = fixture.componentInstance['ficha']()!;
    fichaService.recuperarFicha.mockReturnValueOnce(throwError(() => ({ status: 500 })));
    reconexao$.next();
    expect(fixture.componentInstance['ficha']()).toEqual(antiga);
    expect(navegarEspiao).not.toHaveBeenCalled();
    fichaService.recuperarFicha.mockReturnValue(of({ ...antiga, nome: 'Restabelecida' }));
    reconexao$.next();
    expect(fixture.componentInstance['ficha']()?.nome).toBe('Restabelecida');
  });

  it('exibe a ficha para um membro comum sem edição inline nem painel de acesso', () => {
    // Usuário 11 não é dono (dono é 7) nem mestre (mestre é 99): só vê (ajustavel = false).
    const { raiz, fixture, fichaService } = montar({ usuarioLogadoId: 11 });
    expect(raiz.querySelector('app-ficha-visualizacao')).not.toBeNull();
    expect(fixture.componentInstance['podeGerenciar']()).toBe(false);
    expect(raiz.querySelector('.acesso')).toBeNull();
    // Não deve buscar acessos de quem não pode geri-los.
    expect(fichaService.listarAcessos).not.toHaveBeenCalled();
  });

  it('enquanto carrega, mostra a silhueta da ficha e um título provisório no cabeçalho', () => {
    const { raiz, fixture } = montar({ usuarioLogadoId: 7 });
    fixture.componentInstance['carregando'].set(true);
    fixture.detectChanges();

    const silhueta = raiz.querySelector('app-ficha-esqueleto');
    expect(silhueta?.getAttribute('role')).toBe('status');
    expect(silhueta?.getAttribute('aria-label')).toBe('Carregando ficha');
    expect(raiz.querySelector('app-ficha-visualizacao')).toBeNull();
  });

  it('concentra as ferramentas da ficha na coluna de ações', () => {
    const { raiz } = montar({ usuarioLogadoId: 7 });

    const rotulos = Array.from(raiz.querySelectorAll('.coluna-acoes__item')).map((item) =>
      item.textContent?.trim(),
    );

    expect(rotulos).toEqual(expect.arrayContaining(['Histórico', 'Anotações', 'Calculadora', 'Caderno']));
    // O gatilho flutuante próprio de cada painel some (mostrarGatilho=false) — a coluna de ações é
    // o único lugar deles no desktop/tablet.
    expect(raiz.querySelector('.historico-rolagens__gatilho')).toBeNull();
    expect(raiz.querySelector('.calc-flutuante__gatilho')).toBeNull();
  });

  // O menu "⋯" do cabeçalho existe no DOM em qualquer largura (CSS o esconde fora do mobile) —
  // duplica as mesmas ferramentas da coluna de ações para quando ela vira barra fixa no rodapé do
  // mobile e colide com a `.ficha-nav` da própria ficha (m3-60).
  it('duplica as mesmas ferramentas no menu "⋯" do cabeçalho, para o mobile', () => {
    const { raiz, fixture } = montar({ usuarioLogadoId: 7 });
    const botaoMenu = raiz.querySelector<HTMLButtonElement>('.ficha-pagina__menu-botao');
    expect(botaoMenu).not.toBeNull();
    botaoMenu?.click();
    fixture.detectChanges();

    const rotulosMenu = Array.from(raiz.querySelectorAll('.ficha-pagina__menu-item')).map((item) =>
      item.textContent?.trim(),
    );
    expect(rotulosMenu).toEqual(
      expect.arrayContaining(['Histórico', 'Anotações', 'Calculadora', 'Caderno']),
    );
  });

  it('abre Histórico, Anotações e Calculadora pelos itens da coluna de ações', () => {
    const { raiz, fixture } = montar({ usuarioLogadoId: 7 });
    const acionar = (rotulo: string) => {
      Array.from(raiz.querySelectorAll<HTMLButtonElement>('.coluna-acoes__item'))
        .find((item) => item.textContent?.includes(rotulo))
        ?.click();
      fixture.detectChanges();
    };

    const pressionado = (rotulo: string) =>
      Array.from(raiz.querySelectorAll<HTMLButtonElement>('.coluna-acoes__item'))
        .find((item) => item.textContent?.includes(rotulo))
        ?.getAttribute('aria-pressed');
    expect(['Histórico', 'Anotações', 'Calculadora'].map(pressionado)).toEqual(['false', 'false', 'false']);

    acionar('Histórico');
    expect(raiz.querySelector('.historico-rolagens__painel')).not.toBeNull();
    expect(pressionado('Histórico')).toBe('true');

    acionar('Anotações');
    expect(raiz.querySelector('app-painel-flutuante .painel-flutuante__janela')).not.toBeNull();
    expect(pressionado('Anotações')).toBe('true');

    acionar('Calculadora');
    expect(raiz.querySelector('app-calculadora-flutuante .painel-flutuante__janela')).not.toBeNull();
    expect(pressionado('Calculadora')).toBe('true');

    acionar('Histórico');
    expect(pressionado('Histórico')).toBe('false');
  });

  it('anotações em janela: recolhe o painel, foca a janela pelo item da coluna e devolve ao fechar', () => {
    const janela = { closed: false, opener: window as Window | null, focus: vi.fn(), close: vi.fn(), location: { replace: vi.fn() } };
    const abrir = vi.spyOn(window, 'open').mockReturnValue(janela as unknown as Window);
    const { raiz, fixture } = montar({ usuarioLogadoId: 7 });
    const itemAnotacoes = () =>
      Array.from(raiz.querySelectorAll<HTMLButtonElement>('.coluna-acoes__item')).find((item) =>
        item.textContent?.includes('Anotações'),
      )!;
    const painel = () => raiz.querySelector('#ficha-anotacoes .painel-flutuante__janela');

    itemAnotacoes().click();
    fixture.detectChanges();
    raiz.querySelector<HTMLButtonElement>('[aria-label="Abrir anotações em janela"]')!.click();
    fixture.detectChanges();

    expect(janela.location.replace).toHaveBeenCalledWith('/janela/ficha/42/anotacoes');
    expect(painel()).toBeNull();
    expect(itemAnotacoes().getAttribute('aria-pressed')).toBe('false');

    itemAnotacoes().click();
    fixture.detectChanges();
    expect(abrir).toHaveBeenCalledTimes(1);
    expect(janela.focus).toHaveBeenCalledTimes(1);
    expect(painel()).toBeNull();

    janela.closed = true;
    window.dispatchEvent(new Event('focus'));
    fixture.detectChanges();
    expect(painel()).not.toBeNull();
    expect(itemAnotacoes().getAttribute('aria-pressed')).toBe('true');
    abrir.mockRestore();
  });

  it('gere o acesso via menu → dialog para o dono, com elegíveis corretos', () => {
    const { raiz, fixture, fichaService } = montar({ usuarioLogadoId: 7 });
    // Edição no próprio lugar: a leitura recebe ajustavel = true (dono/mestre).
    expect(fixture.componentInstance['podeGerenciar']()).toBe(true);
    expect(fichaService.listarAcessos).toHaveBeenCalledWith(42);
    // O painel de acesso não ocupa o corpo: só aparece ao abrir a dialog pelo menu.
    expect(raiz.querySelector('.acesso')).toBeNull();
    fixture.componentInstance['abrirAcesso']();
    fixture.detectChanges();
    expect(raiz.querySelector('app-modal .acesso')).not.toBeNull();
    // Elegíveis excluem o dono (7) e o mestre (99): resta só Vera (11).
    const elegiveis = fixture.componentInstance['membrosElegiveis']();
    expect(elegiveis.map((membro) => membro.nome)).toEqual(['Vera']);
    const rotulos = Array.from(raiz.querySelectorAll('.acesso__select option')).map((o) =>
      o.textContent?.trim(),
    );
    expect(rotulos).toContain('Vera');
    expect(rotulos).not.toContain('Mestre');
    expect(rotulos).not.toContain('Dono');
  });

  it('oferece a ação de acesso também para o mestre', () => {
    const { raiz, fixture } = montar({ usuarioLogadoId: 99 });
    expect(fixture.componentInstance['podeGerenciar']()).toBe(true);
    expect(raiz.textContent).toContain('Acesso de visualização');
    fixture.componentInstance['abrirAcesso']();
    fixture.detectChanges();
    expect(raiz.querySelector('app-modal .acesso')).not.toBeNull();
  });

  describe('visibilidade na coluna de ações', () => {
    it('oferece Ocultar ficha quando a ficha está visível', () => {
      const { raiz } = montar({ usuarioLogadoId: 7 });
      expect(raiz.textContent).toContain('Ocultar ficha');
    });

    it('abre a mesma confirmação da ficha, via ConfirmacaoService (ui-15)', () => {
      const { raiz } = montar({ usuarioLogadoId: 7 });
      const confirmar = vi.spyOn(TestBed.inject(ConfirmacaoService), 'confirmar').mockResolvedValue(false);
      const botao = Array.from(raiz.querySelectorAll<HTMLButtonElement>('.coluna-acoes__item')).find(
        (item) => item.textContent?.includes('Ocultar ficha'),
      );
      botao?.click();

      expect(confirmar).toHaveBeenCalledWith(
        expect.objectContaining({
          titulo: 'Ocultar ficha?',
          mensagem:
            'Outros jogadores deixarão de ver esta ficha. Você e o mestre da campanha continuarão com acesso.',
        }),
      );
    });
  });

  describe('excluir ficha (m3-52)', () => {
    it('não oferece "Excluir ficha" a um membro comum, nem na coluna nem no menu "⋯"', () => {
      const { raiz, fixture } = montar({ usuarioLogadoId: 11 });
      expect(raiz.textContent).not.toContain('Excluir ficha');

      raiz.querySelector<HTMLButtonElement>('.ficha-pagina__menu-botao')?.click();
      fixture.detectChanges();
      expect(raiz.textContent).not.toContain('Excluir ficha');
    });

    it('abre a confirmação de exclusão pelo menu para o dono', () => {
      const { raiz, fixture } = montar({ usuarioLogadoId: 7 });
      expect(raiz.querySelector('.exclusao')).toBeNull();
      fixture.componentInstance['abrirExclusao']();
      fixture.detectChanges();
      expect(raiz.querySelector('app-modal .exclusao')).not.toBeNull();
    });

    it('cancelar fecha a dialog sem excluir', () => {
      const { raiz, fixture, fichaService } = montar({ usuarioLogadoId: 7 });
      fixture.componentInstance['abrirExclusao']();
      fixture.detectChanges();
      fixture.componentInstance['fecharExclusao']();
      fixture.detectChanges();
      expect(raiz.querySelector('.exclusao')).toBeNull();
      expect(fichaService.excluirFicha).not.toHaveBeenCalled();
    });

    it('confirmar exclui a ficha e navega de volta ao detalhe da campanha', () => {
      const { fixture, fichaService, navegarEspiao } = montar({ usuarioLogadoId: 7 });
      fixture.componentInstance['abrirExclusao']();
      fixture.componentInstance['confirmarExclusao']();

      expect(fichaService.excluirFicha).toHaveBeenCalledWith(42);
      expect(navegarEspiao).toHaveBeenCalledWith(['/campanhas', 9]);
    });
  });

  describe('remover da campanha', () => {
    it('oferece a ação quando a ficha está vinculada, pede confirmação e remove antes de voltar ao acervo', async () => {
      const { raiz, fixture, fichaService, navegarEspiao } = montar({ usuarioLogadoId: 7 });
      let resolver: (valor: boolean) => void = () => undefined;
      const confirmar = vi
        .spyOn(TestBed.inject(ConfirmacaoService), 'confirmar')
        .mockImplementation(() => new Promise<boolean>((resolve) => (resolver = resolve)));
      const botao = Array.from(raiz.querySelectorAll<HTMLButtonElement>('.coluna-acoes__item')).find(
        (item) => item.textContent?.includes('Remover da campanha'),
      );
      expect(botao).toBeDefined();
      botao?.click();
      fixture.detectChanges();

      expect(confirmar).toHaveBeenCalledWith(
        expect.objectContaining({ titulo: 'Remover da campanha', severidade: 'padrao' }),
      );
      expect(botao?.getAttribute('aria-pressed')).toBe('true');
      expect(fichaService.atribuirCampanha).not.toHaveBeenCalled();

      resolver(true);
      await Promise.resolve();
      await Promise.resolve();
      fixture.detectChanges();

      expect(fichaService.atribuirCampanha).toHaveBeenCalledWith(42, null);
      expect(navegarEspiao).toHaveBeenCalledWith(['/fichas']);
      expect(botao?.getAttribute('aria-pressed')).toBe('false');
    });

    it('cancelar a confirmação não remove a ficha da campanha', async () => {
      const { raiz, fichaService } = montar({ usuarioLogadoId: 7 });
      vi.spyOn(TestBed.inject(ConfirmacaoService), 'confirmar').mockResolvedValue(false);
      Array.from(raiz.querySelectorAll<HTMLButtonElement>('.coluna-acoes__item'))
        .find((item) => item.textContent?.includes('Remover da campanha'))
        ?.click();
      await Promise.resolve();
      await Promise.resolve();

      expect(fichaService.atribuirCampanha).not.toHaveBeenCalled();
    });

    it('"Acesso de visualização" e "Excluir ficha" ficam selecionados enquanto a dialog está aberta', () => {
      const { raiz, fixture } = montar({ usuarioLogadoId: 7 });
      const item = (rotulo: string) =>
        Array.from(raiz.querySelectorAll<HTMLButtonElement>('.coluna-acoes__item')).find((candidato) =>
          candidato.textContent?.includes(rotulo),
        )!;
      expect(item('Acesso de visualização').getAttribute('aria-pressed')).toBe('false');

      item('Acesso de visualização').click();
      fixture.detectChanges();
      expect(item('Acesso de visualização').getAttribute('aria-pressed')).toBe('true');
      fixture.componentInstance['fecharAcesso']();

      item('Excluir ficha').click();
      fixture.detectChanges();
      expect(item('Excluir ficha').getAttribute('aria-pressed')).toBe('true');
      expect(item('Acesso de visualização').getAttribute('aria-pressed')).toBe('false');
    });

    it('não oferece a ação quando a ficha já está solta no acervo', () => {
      const { raiz } = montar({
        usuarioLogadoId: 7,
        semCampanhaNaRota: true,
        fichaCampanhaId: null,
      });
      expect(raiz.textContent).not.toContain('Remover da campanha');
    });
  });

  describe('expulsão em tempo real ao revogar acesso (m3-51, item 27)', () => {
    it('redireciona pra fora da tela quando o próprio acesso é revogado', () => {
      const { fixture, acessoRevogado$, notificacaoService, navegarEspiao } = montar({
        usuarioLogadoId: 11,
      });
      expect(fixture.componentInstance['podeGerenciar']()).toBe(false);

      acessoRevogado$.next({ fichaId: 42, usuarioId: 11 });

      expect(notificacaoService.notificar).toHaveBeenCalledWith(
        expect.objectContaining({ severidade: 'aviso' }),
      );
      expect(navegarEspiao).toHaveBeenCalledWith(['/campanhas', 9]);
    });

    it('ignora a revogação de outro usuário (não é o próprio acesso)', () => {
      const { navegarEspiao, acessoRevogado$ } = montar({ usuarioLogadoId: 11 });

      acessoRevogado$.next({ fichaId: 42, usuarioId: 999 });

      expect(navegarEspiao).not.toHaveBeenCalled();
    });

    it('não expulsa o dono/mestre mesmo se o usuarioId bater (segunda trava defensiva)', () => {
      const { navegarEspiao, acessoRevogado$ } = montar({ usuarioLogadoId: 7 });

      acessoRevogado$.next({ fichaId: 42, usuarioId: 7 });

      expect(navegarEspiao).not.toHaveBeenCalled();
    });
  });

  it('ajusta a vitalidade na hora (otimista) e persiste os cliques em lote via alterarFicha', () => {
    vi.useFakeTimers();
    try {
      const { fixture, fichaService } = montar({ usuarioLogadoId: 7 });
      const componente = fixture.componentInstance;

      componente['fichaEdicao'].ajustarVitalidade({ campo: 'vidaAtual', valor: 3 });
      // Otimista: a tela já reflete o novo valor, sem esperar o backend.
      expect(componente['ficha']()?.dados.estado.vidaAtual).toBe(3);
      expect(fichaService.alterarFicha).not.toHaveBeenCalled();

      componente['fichaEdicao'].ajustarVitalidade({ campo: 'vidaAtual', valor: 2 });
      vi.advanceTimersByTime(500);

      // Cliques seguidos viram um único PUT, com o último valor.
      expect(fichaService.alterarFicha).toHaveBeenCalledTimes(1);
      expect(fichaService.alterarFicha).toHaveBeenCalledWith(42, {
        nome: 'Kane',
        cor: null,
        imagemFoco: null,
        oculta: false,
        dados: { ...dados, estado: { ...dados.estado, vidaAtual: 2 } },
      });
    } finally {
      vi.useRealTimers();
    }
  });

  it('deriva o Machucado (I-032) da Vida quando há vidaMaxima — liga em ≤ 50%, mantém entre 50%-99%, desliga em 100%', () => {
    vi.useFakeTimers();
    try {
      const { fixture } = montar({
        usuarioLogadoId: 7,
        dadosExtra: { estado: { ...dados.estado, vidaMaxima: 40 } },
      });
      const componente = fixture.componentInstance;

      componente['fichaEdicao'].ajustarVitalidade({ campo: 'vidaAtual', valor: 20 });
      expect(componente['ficha']()?.dados.estado.machucado).toBe(true);

      componente['fichaEdicao'].ajustarVitalidade({ campo: 'vidaAtual', valor: 30 });
      // Histerese: entre 50% e 99% mantém o Machucado já ligado.
      expect(componente['ficha']()?.dados.estado.machucado).toBe(true);

      componente['fichaEdicao'].ajustarVitalidade({ campo: 'vidaAtual', valor: 40 });
      expect(componente['ficha']()?.dados.estado.machucado).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('edita as listas de Sanidade otimista e persiste em lote (m3-12)', () => {
    vi.useFakeTimers();
    try {
      const { fixture, fichaService } = montar({ usuarioLogadoId: 99 });
      const componente = fixture.componentInstance;

      const novasSequelas = [{ nome: 'Vertigem' }];
      componente['fichaEdicao'].ajustarSanidade({
        sequelas: novasSequelas,
        traumas: dados.estado.traumas,
        lesoes: dados.estado.lesoes,
      });

      // Otimista: os três blocos entram no estado sem esperar o backend.
      expect(componente['ficha']()?.dados.estado.sequelas).toEqual(novasSequelas);
      vi.advanceTimersByTime(500);

      expect(fichaService.alterarFicha).toHaveBeenCalledTimes(1);
      expect(fichaService.alterarFicha).toHaveBeenCalledWith(42, {
        nome: 'Kane',
        cor: null,
        imagemFoco: null,
        oculta: false,
        dados: { ...dados, estado: { ...dados.estado, sequelas: novasSequelas } },
      });
    } finally {
      vi.useRealTimers();
    }
  });

  it('alterna condições otimista e persiste em lote, sem recalcular outra stat (m2-16b)', () => {
    vi.useFakeTimers();
    try {
      const { fixture, fichaService } = montar({ usuarioLogadoId: 99 });
      const componente = fixture.componentInstance;

      componente['fichaEdicao'].ajustarCondicoes({ morrendo: true, machucado: false, inconsciente: false });

      // Otimista: reflete na hora, sem esperar o backend.
      expect(componente['ficha']()?.dados.estado.morrendo).toBe(true);
      expect(fichaService.alterarFicha).not.toHaveBeenCalled();
      vi.advanceTimersByTime(500);

      expect(fichaService.alterarFicha).toHaveBeenCalledTimes(1);
      expect(fichaService.alterarFicha).toHaveBeenCalledWith(42, {
        nome: 'Kane',
        cor: null,
        imagemFoco: null,
        oculta: false,
        dados: {
          ...dados,
          estado: { ...dados.estado, morrendo: true, machucado: false, inconsciente: false },
        },
      });
    } finally {
      vi.useRealTimers();
    }
  });

  it('edita a lista de habilidades otimista e persiste em lote (m3-13)', () => {
    vi.useFakeTimers();
    try {
      const { fixture, fichaService } = montar({ usuarioLogadoId: 99 });
      const componente = fixture.componentInstance;

      const novasHabilidades = [
        { nome: 'Investida', categoria: HabilidadeCategoriaEnum.GERAL, custoEnergia: null, descricao: '' },
      ];
      componente['fichaEdicao'].ajustarHabilidades(novasHabilidades);

      // Otimista: a lista entra em dados.habilidades sem esperar o backend.
      expect(componente['ficha']()?.dados.habilidades).toEqual(novasHabilidades);
      vi.advanceTimersByTime(500);

      expect(fichaService.alterarFicha).toHaveBeenCalledTimes(1);
      expect(fichaService.alterarFicha).toHaveBeenCalledWith(42, {
        nome: 'Kane',
        cor: null,
        imagemFoco: null,
        oculta: false,
        dados: { ...dados, habilidades: novasHabilidades },
      });
    } finally {
      vi.useRealTimers();
    }
  });

  it('ganhar "Mochileiro" ajusta o Inventário Máximo stored (Força → Intelecto − 1)', () => {
    const { fixture } = montar({ usuarioLogadoId: 7 });
    const componente = fixture.componentInstance;
    const carregada = componente['ficha']()!;
    const classe = carregada.dados.classe;
    const atributos = { ...carregada.dados.atributos, forca: 1, intelecto: 4 };

    componente['ficha'].set({
      ...carregada,
      dados: {
        ...carregada.dados,
        atributos,
        derivados: { inventarioMaximo: calcularInventario({ classe, forca: atributos.forca }) },
      },
    });

    const mochileiro = [
      { nome: 'Mochileiro', categoria: HabilidadeCategoriaEnum.GERAL, custoEnergia: 0, descricao: '' },
    ];
    componente['fichaEdicao'].ajustarHabilidades(mochileiro);

    const d = componente['ficha']()!.dados;
    expect(d.habilidades).toEqual(mochileiro);
    // Sem a habilidade o cálculo usa Força; com ela, Intelecto − 1 — o stored acompanha via delta,
    // sem esperar uma mudança de atributo/nível para "empurrar" a progressão (bug reportado).
    expect(d.derivados!.inventarioMaximo).toBe(
      calcularInventario({
        classe,
        forca: atributos.forca,
        intelecto: atributos.intelecto,
        habilidades: mochileiro,
      }),
    );
  });

  it('ganhar e perder "Tanque" ajusta a Vida Máxima stored pelo delta da progressão', () => {
    const { fixture } = montar({ usuarioLogadoId: 7 });
    const componente = fixture.componentInstance;
    const carregada = componente['ficha']()!;
    const vidaAntes = calcularVida({
      classe: carregada.dados.classe,
      nivel: carregada.dados.nivel,
      vigor: carregada.dados.atributos.vigor,
    });
    componente['ficha'].set({
      ...carregada,
      dados: {
        ...carregada.dados,
        estado: { ...carregada.dados.estado, vidaMaxima: vidaAntes },
      },
    });
    const tanque = [{
      nome: 'Tanque',
      categoria: HabilidadeCategoriaEnum.ARQUETIPO,
      custoEnergia: 0,
      descricao: '',
    }];

    componente['fichaEdicao'].ajustarHabilidades(tanque);
    expect(componente['ficha']()!.dados.estado.vidaMaxima).toBe(
      vidaAntes + carregada.dados.nivel,
    );

    componente['fichaEdicao'].ajustarHabilidades([]);
    expect(componente['ficha']()!.dados.estado.vidaMaxima).toBe(vidaAntes);
  });

  it('lesão PERMANENTE cascateia às máximas/derivados; temporária não; base e Maestria intactos', () => {
    const classe = ClasseEnum.COMBATENTE;
    const nivel = 2;
    const atributos = { ...dados.atributos, vigor: 4, forca: 6 };
    const vidaMaxima = calcularVida({ classe, nivel, vigor: 4 });
    const rico: FichaRecuperadaDto = {
      id: 42,
      campanhaId: 9,
      usuarioId: 7,
      nome: 'Kane',
      cor: null,
      imagemUrl: null,
      imagemFoco: null,
      oculta: false,
      dados: {
        ...dados,
        classe,
        nivel,
        atributos,
        maestria: 'forca',
        estado: {
          ...dados.estado,
          vidaMaxima,
          energiaMaxima: calcularEnergia({ classe, nivel, destreza: atributos.destreza }),
        },
        derivados: calcularDerivados(classe, nivel, atributos),
      },
    };
    const { fixture } = montar({ usuarioLogadoId: 99 });
    const componente = fixture.componentInstance;

    // Lesão PERMANENTE de −1 Vigor → Vida máxima cai pelo delta de progressão.
    componente['ficha'].set(rico);
    const lesao = {
      atributo: 'vigor' as const,
      pontos: 1,
      severidade: SeveridadeLesaoEnum.LEVE,
      permanente: true,
    };
    componente['fichaEdicao'].ajustarSanidade({ sequelas: [], traumas: [], lesoes: [lesao] });

    const esperado =
      vidaMaxima + (calcularVida({ classe, nivel, vigor: 3 }) - calcularVida({ classe, nivel, vigor: 4 }));
    expect(componente['ficha']()?.dados.estado.vidaMaxima).toBe(esperado);
    // Base e Maestria intactos (a permanente afeta os cálculos, não o valor base).
    expect(componente['ficha']()?.dados.atributos.vigor).toBe(4);
    expect(componente['ficha']()?.dados.maestria).toBe('forca');

    // A MESMA lesão como TEMPORÁRIA não mexe nas máximas (documento: não reduz Vida/Energia).
    componente['ficha'].set(rico);
    componente['fichaEdicao'].ajustarSanidade({
      sequelas: [],
      traumas: [],
      lesoes: [{ ...lesao, permanente: false }],
    });
    expect(componente['ficha']()?.dados.estado.vidaMaxima).toBe(vidaMaxima);
  });

  it('editar o Nível soma o delta de progressão às máximas stored (m3-10)', () => {
    const { fixture } = montar({ usuarioLogadoId: 7 });
    const componente = fixture.componentInstance;

    // Semeia máximas stored na ficha carregada.
    const carregada = componente['ficha']()!;
    componente['ficha'].set({
      ...carregada,
      dados: {
        ...carregada.dados,
        estado: { ...carregada.dados.estado, vidaMaxima: 100, energiaMaxima: 50 },
      },
    });

    const nivelAntigo = carregada.dados.nivel; // 2
    componente['fichaEdicao'].ajustarCampoDados({ campo: 'nivel', valor: nivelAntigo + 1 });

    const deltaVida =
      calcularVida({ classe: dados.classe, nivel: nivelAntigo + 1, vigor: dados.atributos.vigor }) -
      calcularVida({ classe: dados.classe, nivel: nivelAntigo, vigor: dados.atributos.vigor });
    const novo = componente['ficha']()!.dados;
    expect(novo.nivel).toBe(nivelAntigo + 1);
    // A máxima stored (100) recebeu o delta — não recalculou do zero.
    expect(novo.estado.vidaMaxima).toBe(100 + deltaVida);
  });

  it('editar o Nível soma o delta aos derivados stored que dependem do Nível', () => {
    const { fixture } = montar({ usuarioLogadoId: 7 });
    const componente = fixture.componentInstance;

    // Semeia derivados stored (Combatente, atributos 1). Nível 2 → 4 (cruza o marco 3 do furtivo).
    const carregada = componente['ficha']()!;
    componente['ficha'].set({
      ...carregada,
      dados: {
        ...carregada.dados,
        derivados: {
          defesa: 20,
          esquiva: 22,
          bloqueio: 25,
          proficiencia: 5,
          habilidadesPorTurno: 9,
          deslocamento: 9,
          percepcao: 10,
          inventarioMaximo: 5,
          danoFurtivo: '1D6+1',
          danoCorpoACorpo: '1D3 [Físico]',
        },
      },
    });

    componente['fichaEdicao'].ajustarCampoDados({ campo: 'nivel', valor: 4 });

    const novos = componente['ficha']()!.dados.derivados!;
    // Defesa 10+Nível: +2 ao subir 2→4; Esquiva/Bloqueio idem (10+Nível+atributo).
    expect(novos.defesa).toBe(22);
    expect(novos.esquiva).toBe(24);
    expect(novos.bloqueio).toBe(27);
    // Proficiência = Nível: +2.
    expect(novos.proficiencia).toBe(7);
    // Hab./Turno: os Níveis 2 e 4 dão +1 cada → +1 ao subir 2→4.
    expect(novos.habilidadesPorTurno).toBe(10);
    // Dano Furtivo: cruza 1 marco (Nível 3) → +1D6+1.
    expect(novos.danoFurtivo).toBe('2D6+2');
    // Derivados que não dependem do Nível passam intactos (Dano C.a.C. depende de atributo, não Nível).
    expect(novos.deslocamento).toBe(9);
    expect(novos.percepcao).toBe(10);
    expect(novos.inventarioMaximo).toBe(5);
    expect(novos.danoCorpoACorpo).toBe('1D3 [Físico]');
  });

  it('editar atributos impacta os derivados dependentes (Sentidos→Percepção, Vigor→Vida, …)', () => {
    const { fixture } = montar({ usuarioLogadoId: 7 });
    const componente = fixture.componentInstance;

    // Combatente, Nível 2, atributos 1. Dano C.a.C. semeado = calculado (não customizado).
    const carregada = componente['ficha']()!;
    const classe = carregada.dados.classe;
    const nivel = carregada.dados.nivel; // 2
    componente['ficha'].set({
      ...carregada,
      dados: {
        ...carregada.dados,
        estado: { ...carregada.dados.estado, vidaMaxima: 100, energiaMaxima: 50 },
        derivados: {
          defesa: 12,
          esquiva: 13,
          bloqueio: 13,
          deslocamento: 9,
          proficiencia: 2,
          percepcao: 10,
          inventarioMaximo: 5,
          habilidadesPorTurno: 5,
          danoFurtivo: '1D6+1',
          danoCorpoACorpo: calcularDanoCorpo({ classe, forca: 1, vigor: 1 }),
        },
      },
    });

    const novosAtributos = {
      ...carregada.dados.atributos,
      sentidos: 3,
      vigor: 4,
      destreza: 5,
      forca: 6,
    };
    componente['fichaEdicao'].ajustarAtributos({
      atributos: novosAtributos,
      maestria: null,
      modificadoresTeste: {} as AjusteAtributos['modificadoresTeste'],
      dadosTeste: {} as AjusteAtributos['dadosTeste'],
    });
    const d = componente['ficha']()!.dados;

    // Máximas somam o delta do atributo (no Nível atual), sem recalcular do zero.
    const deltaVida =
      calcularVida({ classe, nivel, vigor: 4 }) - calcularVida({ classe, nivel, vigor: 1 });
    expect(d.estado.vidaMaxima).toBe(100 + deltaVida);
    const deltaEnergia =
      calcularEnergia({ classe, nivel, destreza: 5 }) - calcularEnergia({ classe, nivel, destreza: 1 });
    expect(d.estado.energiaMaxima).toBe(50 + deltaEnergia);

    // Percepção (Sentidos), Inventário (Força), Deslocamento (Destreza).
    expect(d.derivados!.percepcao).toBe(
      10 + (calcularAreaPercepcao({ sentidos: 3 }) - calcularAreaPercepcao({ sentidos: 1 })),
    );
    expect(d.derivados!.inventarioMaximo).toBe(
      5 + (calcularInventario({ classe, forca: 6 }) - calcularInventario({ classe, forca: 1 })),
    );
    expect(d.derivados!.deslocamento).toBe(
      9 + (calcularDeslocamento({ classe, destreza: 5 }) - calcularDeslocamento({ classe, destreza: 1 })),
    );

    // Esquiva soma Destreza, Bloqueio soma Vigor; Defesa base (Nível) não muda com atributo.
    const defAntes = calcularDefesa({ classe, nivel, destreza: 1, vigor: 1 })!;
    const defDepois = calcularDefesa({ classe, nivel, destreza: 5, vigor: 4 })!;
    expect(d.derivados!.esquiva).toBe(13 + (defDepois.esquiva - defAntes.esquiva));
    expect(d.derivados!.bloqueio).toBe(13 + (defDepois.bloqueio - defAntes.bloqueio));
    expect(d.derivados!.defesa).toBe(12);

    // Dano C.a.C. recalcula (não foi customizado): Força+Vigor 2 → 10.
    expect(d.derivados!.danoCorpoACorpo).toBe(calcularDanoCorpo({ classe, forca: 6, vigor: 4 }));
    // O que não depende de atributo fica intacto (Dano Furtivo, Proficiência, Hab./Turno).
    expect(d.derivados!.danoFurtivo).toBe('1D6+1');
    expect(d.derivados!.proficiencia).toBe(2);
    expect(d.derivados!.habilidadesPorTurno).toBe(5);
  });

  it('preserva o Dano C.a.C. customizado ao mudar atributos (só recalcula se não foi editado)', () => {
    const { fixture } = montar({ usuarioLogadoId: 7 });
    const componente = fixture.componentInstance;
    const carregada = componente['ficha']()!;
    componente['ficha'].set({
      ...carregada,
      dados: {
        ...carregada.dados,
        derivados: { danoCorpoACorpo: '9D6+9 [Custom]' },
      },
    });

    componente['fichaEdicao'].ajustarAtributos({
      atributos: { ...carregada.dados.atributos, forca: 6, vigor: 4 },
      maestria: null,
      modificadoresTeste: {} as AjusteAtributos['modificadoresTeste'],
      dadosTeste: {} as AjusteAtributos['dadosTeste'],
    });

    // Valor editado à mão diverge do calculado → preservado.
    expect(componente['ficha']()!.dados.derivados!.danoCorpoACorpo).toBe('9D6+9 [Custom]');
  });

  it('trocar de arquétipo aplica o delta dos Atributos Bônus fixos (Lutador → Mercenário)', () => {
    const { fixture } = montar({ usuarioLogadoId: 7 });
    const componente = fixture.componentInstance;
    const carregada = componente['ficha']()!;

    // Ficha como Lutador, com o bônus (+1 Luta, +1 Força) já embutido nos atributos.
    componente['ficha'].set({
      ...carregada,
      dados: {
        ...carregada.dados,
        classe: ClasseEnum.COMBATENTE,
        arquetipo: ArquetipoEnum.LUTADOR,
        atributos: { ...carregada.dados.atributos, luta: 3, forca: 4, pontaria: 1, destreza: 2 },
      },
    });

    componente['fichaEdicao'].ajustarClasse({ classe: ClasseEnum.COMBATENTE, arquetipo: ArquetipoEnum.MERCENARIO });

    const a = componente['ficha']()!.dados.atributos;
    // Sai +1 Luta / +1 Força (Lutador); entra +1 Pontaria / +1 Destreza (Mercenário).
    expect(a.luta).toBe(2);
    expect(a.forca).toBe(3);
    expect(a.pontaria).toBe(2);
    expect(a.destreza).toBe(3);
    // Os demais atributos ficam intactos.
    expect(a.vigor).toBe(carregada.dados.atributos.vigor);
    expect(componente['ficha']()!.dados.arquetipo).toBe(ArquetipoEnum.MERCENARIO);
  });

  it('entrar num arquétipo adiciona os bônus e a progressão propaga aos derivados', () => {
    const { fixture } = montar({ usuarioLogadoId: 7 });
    const componente = fixture.componentInstance;
    const carregada = componente['ficha']()!; // Combatente, arquétipo null, atributos 1
    const classe = carregada.dados.classe;

    componente['ficha'].set({
      ...carregada,
      dados: {
        ...carregada.dados,
        arquetipo: null,
        derivados: { inventarioMaximo: calcularInventario({ classe, forca: 1 }) },
      },
    });

    componente['fichaEdicao'].ajustarClasse({ classe, arquetipo: ArquetipoEnum.LUTADOR });

    const d = componente['ficha']()!.dados;
    // Lutador: +1 Luta, +1 Força.
    expect(d.atributos.luta).toBe(2);
    expect(d.atributos.forca).toBe(2);
    // Força 1 → 2 faz o Inventário (stored) acompanhar via a progressão.
    expect(d.derivados!.inventarioMaximo).toBe(calcularInventario({ classe, forca: 2 }));
  });

  it('trocar de classe recalcula Vida/Energia e derivados do zero (descarta ajuste; clampa a atual)', () => {
    const { fixture } = montar({ usuarioLogadoId: 7 });
    const componente = fixture.componentInstance;
    const carregada = componente['ficha']()!; // Combatente, nível 2, atributos 1
    const nivel = carregada.dados.nivel;

    // Máximas e um derivado CUSTOMIZADOS (divergentes do cálculo) + atuais infladas.
    componente['ficha'].set({
      ...carregada,
      dados: {
        ...carregada.dados,
        arquetipo: null,
        estado: {
          ...carregada.dados.estado,
          vidaMaxima: 999,
          energiaMaxima: 999,
          vidaAtual: 999,
          energiaAtual: 999,
        },
        derivados: { defesa: 50 },
      },
    });

    componente['fichaEdicao'].ajustarClasse({
      classe: ClasseEnum.ESPECIALISTA,
      arquetipo: ArquetipoEnum.ENGENHEIRO,
    });

    const d = componente['ficha']()!.dados;
    // Recalculado do zero para Especialista (não 999 + delta).
    expect(d.estado.vidaMaxima).toBe(
      calcularVida({ classe: ClasseEnum.ESPECIALISTA, nivel, vigor: d.atributos.vigor }),
    );
    expect(d.estado.energiaMaxima).toBe(
      calcularEnergia({ classe: ClasseEnum.ESPECIALISTA, nivel, destreza: d.atributos.destreza }),
    );
    // A atual (999) foi clampada ao novo teto.
    expect(d.estado.vidaAtual).toBe(d.estado.vidaMaxima);
    expect(d.estado.energiaAtual).toBe(d.estado.energiaMaxima);
    // Derivados recalculados do zero (não o defesa 50 customizado).
    expect(d.derivados).toEqual(calcularDerivados(ClasseEnum.ESPECIALISTA, nivel, d.atributos));
  });

  describe('Identidade (m3-25)', () => {
    function origemComFormacao(bonus: FormacaoBonusEnum, nome = 'Ex-Militar'): FichaOrigemDto {
      return {
        nome,
        descricao: 'Serviu antes da Fundação.',
        saberDeCampo: 'Táticas de combate urbano',
        formacao: [
          { bonus, parametro: null, texto: 'Bônus principal' },
          { bonus: null, parametro: null, texto: 'Bônus custom autorizado pelo Mestre' },
        ],
        especialidade: { gatilho: 'Sob fogo direto', efeito: '+1 dado em um teste' },
      };
    }

    it('define a Personalidade pela primeira vez — otimista, sem cascata', () => {
      const { fixture } = montar({ usuarioLogadoId: 7 });
      const componente = fixture.componentInstance;

      componente['fichaEdicao'].ajustarPersonalidade('Valente');

      expect(componente['ficha']()!.dados.identidade).toEqual({ personalidade: 'Valente', origem: null });
    });

    it('define a Origem pela primeira vez: aplica o delta de Formação aos derivados (+1m de Deslocamento)', () => {
      const { fixture } = montar({ usuarioLogadoId: 7 });
      const componente = fixture.componentInstance;
      const carregada = componente['ficha']()!;
      const derivadosBase = calcularDerivados(carregada.dados.classe, carregada.dados.nivel, carregada.dados.atributos);
      componente['ficha'].set({ ...carregada, dados: { ...carregada.dados, derivados: derivadosBase } });

      const origem = origemComFormacao(FormacaoBonusEnum.MOVIMENTO_DESLOCAMENTO);
      componente['fichaEdicao'].ajustarOrigem(origem);

      const d = componente['ficha']()!.dados;
      expect(d.identidade).toEqual({ personalidade: null, origem });
      expect(d.derivados!.deslocamento).toBe(derivadosBase.deslocamento! + 1);
      // Os outros derivados não tocados pela Formação ficam intactos.
      expect(d.derivados!.defesa).toBe(derivadosBase.defesa);
    });

    it('trocar a Origem: remove o delta da anterior e aplica o da nova a partir da mesma base', () => {
      const { fixture } = montar({ usuarioLogadoId: 99 }); // mestre — livre pra trocar Origem já definida
      const componente = fixture.componentInstance;
      const carregada = componente['ficha']()!;
      const derivadosBase = calcularDerivados(carregada.dados.classe, carregada.dados.nivel, carregada.dados.atributos);
      const origemAntiga = origemComFormacao(FormacaoBonusEnum.MOVIMENTO_DESLOCAMENTO);
      componente['ficha'].set({
        ...carregada,
        dados: {
          ...carregada.dados,
          identidade: { personalidade: null, origem: origemAntiga },
          derivados: { ...derivadosBase, deslocamento: derivadosBase.deslocamento! + 1 },
        },
      });

      const origemNova = origemComFormacao(FormacaoBonusEnum.LOGISTICA_INVENTARIO_MAXIMO, 'Ex-Policial');
      componente['fichaEdicao'].ajustarOrigem(origemNova);

      const d = componente['ficha']()!.dados;
      expect(d.identidade!.origem).toEqual(origemNova);
      // Deslocamento devolveu ao valor base (delta antigo removido); Inventário Máximo ganhou o novo.
      expect(d.derivados!.deslocamento).toBe(derivadosBase.deslocamento);
      expect(d.derivados!.inventarioMaximo).toBe(derivadosBase.inventarioMaximo! + 1);
    });

    it('"+1 dado em testes de Vigor" (efeito ainda pendente) é gravado sem alterar nenhum derivado numérico', () => {
      const { fixture } = montar({ usuarioLogadoId: 7 });
      const componente = fixture.componentInstance;
      const carregada = componente['ficha']()!;
      const derivadosBase = calcularDerivados(carregada.dados.classe, carregada.dados.nivel, carregada.dados.atributos);
      componente['ficha'].set({ ...carregada, dados: { ...carregada.dados, derivados: derivadosBase } });

      const origem = origemComFormacao(FormacaoBonusEnum.PERICIA_DADO_ATRIBUTO);
      componente['fichaEdicao'].ajustarOrigem(origem);

      // ROLAGEM ainda não tem consumidor (m3-23) — o registro é gravado, mas nenhum derivado muda.
      expect(componente['ficha']()!.dados.derivados).toEqual(derivadosBase);
      expect(componente['ficha']()!.dados.identidade!.origem).toEqual(origem);
    });

    it('sem derivados stored (ficha antiga), define a Origem sem quebrar', () => {
      const { fixture } = montar({ usuarioLogadoId: 7 });
      const componente = fixture.componentInstance;
      const carregada = componente['ficha']()!;
      componente['ficha'].set({ ...carregada, dados: { ...carregada.dados, derivados: undefined } });

      const origem = origemComFormacao(FormacaoBonusEnum.MOVIMENTO_DESLOCAMENTO);
      expect(() => componente['fichaEdicao'].ajustarOrigem(origem)).not.toThrow();
      expect(componente['ficha']()!.dados.derivados).toBeUndefined();
      expect(componente['ficha']()!.dados.identidade!.origem).toEqual(origem);
    });

    it('limparOrigem: remove a Origem e o delta de Formação dela, sem tocar Personalidade', () => {
      const { fixture } = montar({ usuarioLogadoId: 99 }); // mestre
      const componente = fixture.componentInstance;
      const carregada = componente['ficha']()!;
      const derivadosBase = calcularDerivados(carregada.dados.classe, carregada.dados.nivel, carregada.dados.atributos);
      const origem = origemComFormacao(FormacaoBonusEnum.MOVIMENTO_DESLOCAMENTO);
      componente['ficha'].set({
        ...carregada,
        dados: {
          ...carregada.dados,
          identidade: { personalidade: 'Instável', origem },
          derivados: { ...derivadosBase, deslocamento: derivadosBase.deslocamento! + 1 },
        },
      });

      componente['fichaEdicao'].limparOrigem();

      const d = componente['ficha']()!.dados;
      expect(d.identidade).toEqual({ personalidade: 'Instável', origem: null });
      expect(d.derivados!.deslocamento).toBe(derivadosBase.deslocamento);
    });

    it('limparOrigem sem Origem definida é um no-op seguro', () => {
      const { fixture } = montar({ usuarioLogadoId: 99 });
      const componente = fixture.componentInstance;

      expect(() => componente['fichaEdicao'].limparOrigem()).not.toThrow();
      expect(componente['ficha']()!.dados.identidade?.origem ?? null).toBeNull();
    });
  });

  it('concede acesso ao membro selecionado e recarrega os acessos', () => {
    const { fixture, fichaService } = montar({ usuarioLogadoId: 7 });
    const componente = fixture.componentInstance;
    componente['membroParaConceder'].setValue(11);

    componente['conceder']();

    expect(fichaService.concederAcesso).toHaveBeenCalledWith(42, 11);
    // Boot (1) + recarga pós-concessão (2).
    expect(fichaService.listarAcessos).toHaveBeenCalledTimes(2);
  });

  it('revoga o acesso de um membro concedido (na dialog)', () => {
    const { raiz, fixture, fichaService } = montar({
      usuarioLogadoId: 7,
      acessos: [{ usuarioId: 11, nome: 'Vera' }],
    });
    fixture.componentInstance['abrirAcesso']();
    fixture.detectChanges();
    expect(raiz.querySelector('app-modal .acesso__item')).not.toBeNull();

    fixture.componentInstance['revogar'](11);

    expect(fichaService.revogarAcesso).toHaveBeenCalledWith(42, 11);
  });

  it('entra na sala da ficha ao abrir e a esquece ao destruir (m3-08)', () => {
    const { fixture, tempoRealService } = montar({ usuarioLogadoId: 99 });
    expect(tempoRealService.conectar).toHaveBeenCalled();
    expect(tempoRealService.entrarSalaFicha).toHaveBeenCalledWith(42);
    expect(tempoRealService.sairSalaFicha).not.toHaveBeenCalled();
    fixture.destroy();
    expect(tempoRealService.sairSalaFicha).toHaveBeenCalledWith(42);
  });

  describe('tempo real de rolagem (m3-77)', () => {
    it("não repovoa histórico nem bandeja após a leitura ser retirada", () => {
      const { fixture, acessoRevogado$, rolagemRegistrada$ } = montar({ usuarioLogadoId: 11 });
      const bandeja = TestBed.inject(BandejaDadosService);
      const mostrar = vi.spyOn(bandeja, "mostrar");
      acessoRevogado$.next({ fichaId: 42, usuarioId: 11 });
      rolagemRegistrada$.next(rolagemRemota());
      expect(fixture.componentInstance["historicoRolagens"]()).toEqual([]);
      expect(mostrar).not.toHaveBeenCalled();
    });

    function rolagemRemota(sobrescrever: Partial<RolagemResumoDto> = {}): RolagemResumoDto {
      return {
        id: 501,
        fichaId: 42,
        encontroCombatenteId: null,
        campanhaId: 9,
        usuarioId: 99,
        nomeAutor: 'Mestre',
        nomeFicha: 'Kane',
        rotulo: 'Luta',
        formula: null,
        visibilidade: RolagemVisibilidadeEnum.PUBLICA,
        resultado: { dados: [], atributos: [], constante: 0, total: 12 },
        createdDate: '2026-08-23T12:00:00.000Z',
        corFicha: '#ff0000',
        ...sobrescrever,
      };
    }

    it('entra na sala da campanha (ficha vinculada) e a esquece ao destruir', () => {
      const { fixture, tempoRealService } = montar({ usuarioLogadoId: 7 });
      expect(tempoRealService.entrarSalaCampanha).toHaveBeenCalledWith(9);
      expect(tempoRealService.sairSalaCampanha).not.toHaveBeenCalled();
      fixture.destroy();
      expect(tempoRealService.sairSalaCampanha).toHaveBeenCalledWith(9);
    });

    it('não entra em sala de campanha para uma ficha solta (m3-28) — só a sala ficha:<id> já basta', () => {
      const { tempoRealService } = montar({
        usuarioLogadoId: 7,
        semCampanhaNaRota: true,
        fichaCampanhaId: null,
      });
      expect(tempoRealService.entrarSalaCampanha).not.toHaveBeenCalled();
    });

    it('rolagem de outro caminho: entra no histórico e abre a bandeja', () => {
      const { fixture, rolagemRegistrada$ } = montar({ usuarioLogadoId: 7 });
      const componente = fixture.componentInstance;
      const bandeja = TestBed.inject(BandejaDadosService);
      expect(componente['historicoRolagens']()).toEqual([]);

      rolagemRegistrada$.next(rolagemRemota());

      expect(componente['historicoRolagens']()[0]?.id).toBe(501);
      expect(bandeja.entradas()[0]).toMatchObject({ rotulo: 'Luta', corFicha: '#ff0000' });
    });

    it('ignora rolagem de outra ficha (sala compartilhada da campanha)', () => {
      const { fixture, rolagemRegistrada$ } = montar({ usuarioLogadoId: 7 });
      const componente = fixture.componentInstance;

      rolagemRegistrada$.next(rolagemRemota({ fichaId: 999 }));

      expect(componente['historicoRolagens']()).toEqual([]);
    });

    it('não duplica histórico nem reabre a bandeja quando a rolagem já chegou pelo caminho local (eco do próprio autor)', () => {
      const { fixture, rolagemRegistrada$ } = montar({ usuarioLogadoId: 7 });
      const componente = fixture.componentInstance;
      const bandeja = TestBed.inject(BandejaDadosService);
      const propria = rolagemRemota({ usuarioId: 7 });

      // Caminho síncrono local (FichaRolagemRegistroService.registrada$) já prependou e mostrou.
      componente['onRolagemRegistrada'](propria);
      bandeja.mostrar({
        rotulo: propria.rotulo,
        resultado: propria.resultado,
        corFicha: propria.corFicha,
        visibilidade: propria.visibilidade,
      });
      expect(bandeja.entradas().length).toBe(1);

      // Eco do broadcast pro mesmo cliente.
      rolagemRegistrada$.next(propria);

      expect(componente['historicoRolagens']().length).toBe(1);
      expect(bandeja.entradas().length).toBe(1);
    });
  });

  it('aplica o ficha:alterada recebido por WebSocket sem recarregar (critério de aceite)', () => {
    // O mestre (99) vê a ficha aberta; um ficha:alterada do jogador chega pela sala e atualiza a tela.
    const { fixture, emitirAlteracao, fichaService } = montar({ usuarioLogadoId: 99 });
    const componente = fixture.componentInstance;
    expect(componente['ficha']()?.nome).toBe('Kane');

    const remota: FichaAlteradaDto = {
      id: 42,
      campanhaId: 9,
      usuarioId: 7,
      nome: 'Kane Ferido',
      cor: null,
      imagemUrl: null,
      imagemFoco: null,
      oculta: false,
      dados: { ...dados, estado: { ...dados.estado, vidaAtual: 1 } },
    };
    emitirAlteracao(remota);

    // Atualizou o estado local sem recarregar — o mestre busca o documento completo pelo REST.
    expect(componente['ficha']()?.nome).toBe('Kane Ferido');
    expect(componente['ficha']()?.dados.estado.vidaAtual).toBe(1);
    expect(fichaService.recuperarFicha).toHaveBeenCalledTimes(2);
  });

  it('mescla o remoto com a edição local pendente: o campo remoto entra e o local sobrevive (m3-17)', () => {
    vi.useFakeTimers();
    try {
      const { fixture, emitirAlteracao } = montar({ usuarioLogadoId: 99 });
      const componente = fixture.componentInstance;

      // O mestre ajusta a Vida (edição local pendente, debounce de 500ms em voo).
      componente['fichaEdicao'].ajustarVitalidade({ campo: 'vidaAtual', valor: 4 });
      expect(componente['ficha']()?.dados.estado.vidaAtual).toBe(4);

      // Dentro da janela, o jogador renomeia a ficha — campo que o mestre NÃO está editando.
      emitirAlteracao({
        id: 42,
        campanhaId: 9,
        usuarioId: 7,
        nome: 'Kane Renomeado',
        dados,
      } as FichaAlteradaDto);

      // O nome remoto entra; o ajuste local de Vida não é perdido.
      expect(componente['ficha']()?.nome).toBe('Kane Renomeado');
      expect(componente['ficha']()?.dados.estado.vidaAtual).toBe(4);
    } finally {
      vi.useRealTimers();
    }
  });

  it('o PUT em lote carrega o campo remoto mesclado — não sobrescreve a edição concorrente (m3-17)', () => {
    vi.useFakeTimers();
    try {
      const { fixture, emitirAlteracao, fichaService } = montar({ usuarioLogadoId: 99 });
      const componente = fixture.componentInstance;

      componente['fichaEdicao'].ajustarVitalidade({ campo: 'vidaAtual', valor: 4 });
      emitirAlteracao({
        id: 42,
        campanhaId: 9,
        usuarioId: 7,
        nome: 'Kane Renomeado',
        dados,
      } as FichaAlteradaDto);

      vi.advanceTimersByTime(500); // dispara o save debounced

      // É esta asserção que fecha a perda de dados: o payload leva o nome do jogador.
      expect(fichaService.alterarFicha).toHaveBeenCalledTimes(1);
      const [, corpo] = fichaService.alterarFicha.mock.calls[0] as unknown as [
        number,
        FichaAlterarDto,
      ];
      expect(corpo.nome).toBe('Kane Renomeado');
      expect(corpo.dados.estado.vidaAtual).toBe(4);
    } finally {
      vi.useRealTimers();
    }
  });

  it('ignora eventos de outra ficha; no MESMO campo a edição local vence até salvar', () => {
    vi.useFakeTimers();
    try {
      const { fixture, emitirAlteracao, fichaAlterada$ } = montar({ usuarioLogadoId: 99 });
      const componente = fixture.componentInstance;

      // Evento de outra ficha (id 7) é ignorado.
      fichaAlterada$.next({
        id: 7,
        campanhaId: 9,
        usuarioId: 7,
        nome: 'Outra',
        dados,
      } as FichaAlteradaDto);
      expect(componente['ficha']()?.nome).toBe('Kane');

      // Mesmo campo (`nome`) editado nos dois lados: o local vence até salvar (m3-17).
      componente['fichaEdicao'].ajustarNome('Editando');
      emitirAlteracao({
        id: 42,
        campanhaId: 9,
        usuarioId: 7,
        nome: 'Remoto',
        dados,
      } as FichaAlteradaDto);
      expect(componente['ficha']()?.nome).toBe('Editando');

      // Ao concluir o save (debounced), a resposta autoritativa reconcilia e libera novos remotos.
      vi.advanceTimersByTime(500);
      emitirAlteracao({
        id: 42,
        campanhaId: 9,
        usuarioId: 7,
        nome: 'Remoto Pós-Save',
        dados,
      } as FichaAlteradaDto);
      expect(componente['ficha']()?.nome).toBe('Remoto Pós-Save');
    } finally {
      vi.useRealTimers();
    }
  });

  it('um erro de save libera a edição pendente — não congela os live-updates', () => {
    vi.useFakeTimers();
    try {
      const { fixture, fichaService, emitirAlteracao } = montar({ usuarioLogadoId: 99 });
      const componente = fixture.componentInstance;

      // O próximo save falha (ex.: 400/403 revalidado pelo backend).
      fichaService.alterarFicha.mockReturnValueOnce(throwError(() => new Error('400')));
      componente['fichaEdicao'].ajustarNome('Tentativa');
      vi.advanceTimersByTime(500); // dispara o save → erro → catchError libera a flag

      // Com a flag liberada, um ficha:alterada remoto volta a ser aplicado (não fica congelado).
      emitirAlteracao({
        id: 42,
        campanhaId: 9,
        usuarioId: 7,
        nome: 'Remoto',
        dados,
      } as FichaAlteradaDto);
      expect(componente['ficha']()?.nome).toBe('Remoto');
    } finally {
      vi.useRealTimers();
    }
  });

  it('ao receber o eco sem anotações/história, dono/mestre mantêm os campos privados pelo REST (P-080)', () => {
    const { fixture, fichaAlterada$, fichaService } = montar({ usuarioLogadoId: 99 });
    const completo = { ...recuperadaBase(), dados: { ...dados, anotacoes: 'Nota nova.' } };
    fichaService.recuperarFicha.mockReturnValue(of(completo as FichaRecuperadaDto));
    const semPrivados = { ...dados };
    delete semPrivados.anotacoes;
    delete semPrivados.historia;

    fichaAlterada$.next({ ...completo, dados: semPrivados } as FichaAlteradaDto);

    expect(fixture.componentInstance['ficha']()?.dados.anotacoes).toBe('Nota nova.');
  });

  it('visualizador só-acesso absorve o payload do eco sem nova busca', () => {
    const { fixture, fichaAlterada$, fichaService } = montar({ usuarioLogadoId: 11 });

    fichaAlterada$.next({ ...recuperadaBase(), nome: 'Kane Visto' } as FichaAlteradaDto);

    expect(fixture.componentInstance['ficha']()?.nome).toBe('Kane Visto');
    expect(fichaService.recuperarFicha).toHaveBeenCalledTimes(1);
  });

  it('o refetch da reconexão mescla em vez de engolir a edição local pendente (m3-17)', () => {
    const { fixture, reconexao$, fichaService } = montar({ usuarioLogadoId: 99 });
    const componente = fixture.componentInstance;

    // Um save que nunca resolve mantém `edicaoPendente` verdadeiro (PUT em voo).
    fichaService.alterarFicha.mockReturnValueOnce(NEVER);
    componente['fichaEdicao'].ajustarVitalidade({ campo: 'vidaAtual', valor: 4 });

    // A reconexão traz um documento com o nome mudado por outro usuário.
    fichaService.recuperarFicha.mockReturnValueOnce(
      of({ id: 42, campanhaId: 9, usuarioId: 7, nome: 'Kane Remoto', dados } as FichaRecuperadaDto),
    );
    reconexao$.next();
    fixture.detectChanges();

    // O nome remoto entra; o ajuste local em voo não é descartado pelo refetch.
    expect(componente['ficha']()?.nome).toBe('Kane Remoto');
    expect(componente['ficha']()?.dados.estado.vidaAtual).toBe(4);
  });

  it('ressincroniza a ficha aberta ao reconectar via reconexao$ (§9, P-083)', () => {
    const { fixture, reconexao$, fichaService } = montar({ usuarioLogadoId: 99 });
    expect(fichaService.recuperarFicha).toHaveBeenCalledTimes(1);

    // Uma reconexão real emite em `reconexao$` → refetch da ficha aberta.
    reconexao$.next();
    fixture.detectChanges();

    expect(fichaService.recuperarFicha).toHaveBeenCalledTimes(2);
  });

  it('abrir a ficha depois de uma reconexão já ocorrida não duplica a carga inicial (P-083)', () => {
    const { fichaService } = montar({ usuarioLogadoId: 99 });

    expect(fichaService.recuperarFicha).toHaveBeenCalledTimes(1);
  });

  // === Deep-link das abas (m3-11) ===
  // As duas provas de DOM (`#painel-combate`/`#painel-visao-geral` por `?aba=`) saíram nesta
  // rodada: o redesenho de comparação visual (branch `claude/redesign-ficha-screen-*`) removeu a
  // navegação por abas do template do `FichaVisualizacao` — só um card fica na tela, qualquer
  // valor de `?aba=`. A reflexão da aba na URL (esta página → router) continua correta e testada
  // abaixo, independente do filho renderizar ou não um painel por aba.

  it('reflete a aba escolhida no ?aba= da URL sem empilhar histórico (replaceUrl)', () => {
    const { fixture } = montar({ usuarioLogadoId: 99 });
    const router = TestBed.inject(Router);
    const navegar = vi.spyOn(router, 'navigate');

    fixture.componentInstance['mudarAba']('sanidade');

    expect(navegar).toHaveBeenCalledWith(
      [],
      expect.objectContaining({
        queryParams: { aba: 'sanidade' },
        queryParamsHandling: 'merge',
        replaceUrl: true,
      }),
    );
  });

  // === Acervo campanha-agnóstico (m3-28) — rota /fichas/:id, sem :campanhaId na URL ===
  describe('sob /fichas/:id (m3-28 — sem :campanhaId na rota)', () => {
    it('resolve campanhaId a partir do payload da ficha quando ela pertence a uma campanha', () => {
      const { fixture, campanhaService } = montar({
        usuarioLogadoId: 7,
        semCampanhaNaRota: true,
        fichaCampanhaId: 9,
      });
      const componente = fixture.componentInstance;

      expect(componente['campanhaId']()).toBe(9);
      expect(campanhaService.listarMembros).toHaveBeenCalledWith(9);
    });

    it('ficha solta (campanhaId null): não busca membros, ehMestre fica false, dono ainda gerencia', () => {
      const { fixture, campanhaService } = montar({
        usuarioLogadoId: 7,
        semCampanhaNaRota: true,
        fichaCampanhaId: null,
      });
      const componente = fixture.componentInstance;

      expect(componente['campanhaId']()).toBeNull();
      expect(campanhaService.listarMembros).not.toHaveBeenCalled();
      expect(componente['ehMestre']()).toBe(false);
      expect(componente['podeGerenciar']()).toBe(true);
    });

    it('membro sem concessão numa ficha solta não gerencia (só dono, m3-28)', () => {
      const { fixture } = montar({
        usuarioLogadoId: 11,
        semCampanhaNaRota: true,
        fichaCampanhaId: null,
      });

      expect(fixture.componentInstance['podeGerenciar']()).toBe(false);
    });

    it('o link "Voltar" aponta pro acervo (/fichas) quando a ficha está solta', () => {
      const { raiz } = montar({ usuarioLogadoId: 7, semCampanhaNaRota: true, fichaCampanhaId: null });

      const voltar = raiz.querySelector('.ficha-pagina__voltar');
      expect(voltar?.getAttribute('aria-label')).toBe('Voltar ao acervo');
      expect(voltar?.getAttribute('href')).toBe('/fichas');
    });

    it('exclusão de uma ficha solta redireciona ao acervo (/fichas), não a /campanhas', () => {
      const { fixture, navegarEspiao } = montar({
        usuarioLogadoId: 7,
        semCampanhaNaRota: true,
        fichaCampanhaId: null,
      });
      const componente = fixture.componentInstance;

      componente['abrirExclusao']();
      componente['confirmarExclusao']();

      expect(navegarEspiao).toHaveBeenCalledWith(['/fichas']);
    });
  });
});
