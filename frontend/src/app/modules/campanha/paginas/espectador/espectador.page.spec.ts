import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { provideRouter } from '@angular/router';
import { By } from '@angular/platform-browser';
import { Subject, of } from 'rxjs';
import { ClasseEnum, RolagemVisibilidadeEnum, TipoCampanhaMembroPapelEnum } from '@contratados-rpg/shared/enums';
import type { CampanhaMembroResumoDto, CampanhaPainelEspectadorDto, CampanhaResumoDto } from '@contratados-rpg/shared/dtos/campanha';
import type { FichaResumoDto } from '@contratados-rpg/shared/dtos/ficha';
import type { RolagemResumoDto } from '@contratados-rpg/shared/dtos/rolagem';

import { CampanhaEspectador } from './espectador.page';
import { BibliotecaFlutuante } from '../../../documento/componentes/biblioteca-flutuante/biblioteca-flutuante.component';
import { CampanhaProjecaoService } from '../../campanha-projecao.service';
import { CampanhaService } from '../../campanha.service';
import { TempoRealService } from '../../../../core/services/tempo-real.service';
import { CampanhaCenaAtivaService } from '../../componentes/campanha-ir-para/campanha-cena-ativa.service';

/**
 * Prova o Painel do espectador (m8-03, painel de jogadores estendido na m8-07): entrada no painel,
 * visibilidade por papel (espectador vs. mestre em prévia), prepend em tempo real com
 * deduplicação, estados vazio/carregando e a ausência de qualquer controle de escrita no template
 * (fichas, convites, gestão, rolar).
 */
describe('CampanhaEspectador', () => {
  const CAMPANHA_ID = 8;

  function rolagem(sobrescritas: Partial<RolagemResumoDto> = {}): RolagemResumoDto {
    return {
      id: 1,
      fichaId: 3,
      encontroCombatenteId: null,
      campanhaId: CAMPANHA_ID,
      usuarioId: 1,
      nomeAutor: 'Mestre',
      nomeFicha: 'Kane',
      rotulo: '1d20+5',
      formula: '1d20+5',
      visibilidade: RolagemVisibilidadeEnum.PUBLICA,
      resultado: { dados: [], atributos: [], constante: 5, total: 17 },
      createdDate: new Date().toISOString(),
      corFicha: null,
      ...sobrescritas,
    };
  }

  function ficha(sobrescritas: Partial<FichaResumoDto> = {}): FichaResumoDto {
    return {
      id: 3,
      campanhaId: CAMPANHA_ID,
      campanhaNome: 'Contenção Delta',
      usuarioId: 1,
      nome: 'Kane',
      cor: '#ff0000',
      classe: ClasseEnum.COMBATENTE,
      arquetipo: null,
      nivel: 2,
      vidaAtual: 8,
      vidaMaxima: 20,
      energiaAtual: 4,
      energiaMaxima: 10,
      morrendo: false,
      machucado: false,
      inconsciente: false,
      imagemUrl: null,
      defesa: 12,
      ...sobrescritas,
    };
  }

  function membro(sobrescritas: Partial<CampanhaMembroResumoDto> = {}): CampanhaMembroResumoDto {
    return {
      usuarioId: 1,
      nome: 'Matheus',
      papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      fichas: [],
      ...sobrescritas,
    };
  }

  function painel(rolagens: RolagemResumoDto[] = [], paginaAtual = 1, totalPaginas = 1): CampanhaPainelEspectadorDto {
    return {
      campanha: { id: CAMPANHA_ID, nome: 'Contenção Delta', descricao: null, naBase: true },
      rolagens: { itens: rolagens, totalItens: rolagens.length, paginaAtual, totalPaginas },
      encontroAtivo: null,
      fichas: [],
      membros: [],
    };
  }

  function itensColuna(raiz: HTMLElement): HTMLElement[] {
    return Array.from(raiz.querySelectorAll<HTMLElement>('app-coluna-acoes [app-coluna-acoes-item]:not(.coluna-acoes__mais)'));
  }

  function montar(opts: {
    painelRetorno?: CampanhaPainelEspectadorDto;
    campanhas?: CampanhaResumoDto[];
  }) {
    const campanhaProjecaoService = {
      recuperarPainelEspectador: vi.fn(() => of(opts.painelRetorno ?? painel())),
    };
    const campanhaService = {
      listarCampanhas: vi.fn(() => of(opts.campanhas ?? [])),
    };
    const rolagemRegistrada$ = new Subject<RolagemResumoDto>();
    const recortes$ = new Subject<{ campanhaId: number }>();
    const exclusoes$ = new Subject<{ campanhaId: number; id: number }>();
    const reconexao$ = new Subject<void>();
    const tempoRealService = {
      conectar: vi.fn(),
      entrarSalaCampanha: vi.fn(),
      sairSalaCampanha: vi.fn(),
      rolagemRegistrada$: rolagemRegistrada$.asObservable(),
      rolagemExcluida$: exclusoes$.asObservable(),
      rolagemRecortesAlterados$: recortes$.asObservable(),
      reconexao$: reconexao$.asObservable(),
    };

    TestBed.configureTestingModule({
      imports: [CampanhaEspectador],
      providers: [ { provide: CampanhaCenaAtivaService, useValue: { observar: () => of(null) } },
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => String(CAMPANHA_ID) } } } },
        { provide: CampanhaProjecaoService, useValue: campanhaProjecaoService },
        { provide: CampanhaService, useValue: campanhaService },
        { provide: TempoRealService, useValue: tempoRealService },
      ],
    });

    const fixture = TestBed.createComponent(CampanhaEspectador);
    fixture.detectChanges();
    return {
      fixture,
      raiz: fixture.nativeElement as HTMLElement,
      campanhaProjecaoService,
      campanhaService,
      tempoRealService,
      rolagemRegistrada$, recortes$, exclusoes$, reconexao$,
    };
  }

  it('entra na sala de campanha e carrega o painel — nome, selo e feed', () => {
    const { raiz, tempoRealService, campanhaProjecaoService } = montar({
      painelRetorno: painel([rolagem()]),
    });

    expect(tempoRealService.conectar).toHaveBeenCalled();
    expect(tempoRealService.entrarSalaCampanha).toHaveBeenCalledWith(CAMPANHA_ID);
    expect(campanhaProjecaoService.recuperarPainelEspectador).toHaveBeenCalledWith(CAMPANHA_ID, 1, 20);

    expect(raiz.querySelector('.espectador__titulo')?.textContent?.trim()).toBe('Contenção Delta');
    expect(raiz.querySelector('.espectador__selo')?.textContent).toContain('Modo espectador');
    expect(raiz.querySelector('li[app-cartao-rolagem]')?.textContent).toContain('1d20+5');
  });

  it('mostra o esqueleto enquanto carrega', () => {
    const campanhaProjecaoService = {
      recuperarPainelEspectador: vi.fn(() => new Subject<CampanhaPainelEspectadorDto>()),
    };
    TestBed.configureTestingModule({
      imports: [CampanhaEspectador],
      providers: [ { provide: CampanhaCenaAtivaService, useValue: { observar: () => of(null) } },
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => String(CAMPANHA_ID) } } } },
        { provide: CampanhaProjecaoService, useValue: campanhaProjecaoService },
        { provide: CampanhaService, useValue: { listarCampanhas: vi.fn(() => of([])) } },
        {
          provide: TempoRealService,
          useValue: {
            conectar: vi.fn(),
            entrarSalaCampanha: vi.fn(),
            sairSalaCampanha: vi.fn(),
            rolagemRegistrada$: new Subject<RolagemResumoDto>().asObservable(),
            rolagemExcluida$: new Subject().asObservable(),
      rolagemRecortesAlterados$: new Subject().asObservable(),
      reconexao$: new Subject().asObservable(),
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(CampanhaEspectador);
    fixture.detectChanges();
    const raiz = fixture.nativeElement as HTMLElement;

    expect(raiz.querySelector('.espectador__esqueleto')).not.toBeNull();
    expect(raiz.querySelector('li[app-cartao-rolagem]')).toBeNull();
    expect(raiz.querySelector('.espectador__lista')).toBeNull();
  });

  it('mostra o estado vazio quando não há rolagem pública', () => {
    const { raiz } = montar({ painelRetorno: painel([]) });
    expect(raiz.querySelector('app-estado-vazio')).not.toBeNull();
    expect(raiz.querySelector('.espectador__lista')).toBeNull();
  });

  it('espectador real não vê a prévia na coluna, e tem "voltar às campanhas" e Iniciativa ativa', () => {
    const { raiz, fixture } = montar({
      campanhas: [
        { id: CAMPANHA_ID, nome: 'x', descricao: null, papel: TipoCampanhaMembroPapelEnum.ESPECTADOR,
          totalMembros: 2, totalFichas: 0, temFichaCritica: false, fichaCriticaNome: null,
          minhaFichaResumo: null, codigoConvite: null, codigoConviteEspectador: null,
          alteradoEm: new Date().toISOString() },
      ],
    });
    expect(raiz.querySelector('.espectador__preview-barra')).toBeNull();
    expect(itensColuna(raiz).map((item) => item.textContent?.trim())).toEqual(['Campanha', 'Cena atual', 'Quadro', 'Biblioteca', 'Calendário', 'Rolagens']);
    // m9-12: "Biblioteca" abre o painel flutuante (forma leitura), cuja página é a do espectador.
    expect(itensColuna(raiz)[2].getAttribute('href')).toBe(`/campanhas/${CAMPANHA_ID}/espectador/quadro`);
    const biblioteca = itensColuna(raiz)[3];
    expect(biblioteca.getAttribute('href')).toBeNull();
    const painel = fixture.debugElement.query(By.directive(BibliotecaFlutuante))
      .componentInstance as BibliotecaFlutuante;
    expect(painel.ehMestre()).toBe(false);
    expect(painel.paginaRota()).toEqual(['/campanhas', CAMPANHA_ID, 'espectador', 'documentos']);
    const alternar = vi.spyOn(painel, 'alternar').mockImplementation(() => undefined);
    (biblioteca as HTMLButtonElement).click();
    expect(alternar).toHaveBeenCalledTimes(1);
    expect(raiz.querySelector('.espectador__voltar')).not.toBeNull();
  });

  it('mestre em prévia vê "Sair da prévia" na coluna e a Iniciativa e a Biblioteca desabilitadas — sem "voltar às campanhas"', () => {
    const { raiz } = montar({
      campanhas: [
        { id: CAMPANHA_ID, nome: 'x', descricao: null, papel: TipoCampanhaMembroPapelEnum.MESTRE,
          totalMembros: 2, totalFichas: 0, temFichaCritica: false, fichaCriticaNome: null,
          minhaFichaResumo: null, codigoConvite: 'ABC', codigoConviteEspectador: 'DEF',
          alteradoEm: new Date().toISOString() },
      ],
    });

    expect(raiz.querySelector('.espectador__preview-barra')).toBeNull();
    expect(raiz.querySelector('app-coluna-acoes .coluna-acoes__categoria')?.textContent).toContain('Prévia');
    const [sair, campanha, iniciativa, quadro, biblioteca] = itensColuna(raiz);
    expect(quadro.getAttribute('href')).toBe(`/campanhas/${CAMPANHA_ID}/espectador/quadro`);
    expect(campanha.getAttribute('href')).toBe(`/campanhas/${CAMPANHA_ID}/espectador`);
    expect(sair.textContent).toContain('Sair da prévia');
    expect(sair.getAttribute('href')).toBe(`/campanhas/${CAMPANHA_ID}`);
    expect(iniciativa.tagName).toBe('A');
    expect(iniciativa.textContent).toContain('Cena atual');
    expect(iniciativa.getAttribute('href')).toBe(`/campanhas/${CAMPANHA_ID}/espectador/iniciativa`);
    expect(biblioteca.tagName).toBe('BUTTON');
    expect(biblioteca.textContent).toContain('Biblioteca');
    expect((biblioteca as HTMLButtonElement).disabled).toBe(true);
    expect(biblioteca.getAttribute('href')).toBeNull();
    // Na prévia o painel da Biblioteca nem é montado (m9-12).
    expect(raiz.querySelector('app-biblioteca-flutuante')).toBeNull();
    // Mestre em prévia não tem o "voltar às campanhas" genérico — a saída é pela coluna.
    expect(raiz.querySelector('.espectador__voltar')).toBeNull();
  });

  it('incorpora rolagem:registrada pública em tempo real, sem duplicar o item que já veio pelo REST', () => {
    const existente = rolagem({ id: 1 });
    const { fixture, raiz, rolagemRegistrada$, campanhaProjecaoService } = montar({ painelRetorno: painel([existente]) });

    rolagemRegistrada$.next(existente);
    fixture.detectChanges();
    expect(raiz.querySelectorAll('li[app-cartao-rolagem]')).toHaveLength(1);

    const nova = rolagem({ id: 2, rotulo: '2d6+3' });
    campanhaProjecaoService.recuperarPainelEspectador.mockReturnValue(of(painel([nova, existente])));
    rolagemRegistrada$.next(nova);
    fixture.detectChanges();

    const itens = raiz.querySelectorAll('li[app-cartao-rolagem]');
    expect(itens).toHaveLength(2);
    expect(itens[0].textContent).toContain('2d6+3');
  });

  it('nunca exibe a identidade privilegiada do socket do mestre; relê a projeção', () => {
    const { fixture, raiz, rolagemRegistrada$, campanhaProjecaoService } = montar({});
    const reservada = rolagem({ fichaId: null, nomeFicha: null, identidadeReservada: true });
    campanhaProjecaoService.recuperarPainelEspectador.mockReturnValue(of(painel([reservada])));
    rolagemRegistrada$.next(rolagem({ nomeFicha: 'IDENTIDADE SECRETA', fichaId: 999 }));
    fixture.detectChanges();
    expect(raiz.textContent).not.toContain('IDENTIDADE SECRETA');
    expect(raiz.textContent).toContain('Origem reservada');
  });

  it('invalidação limpa imediatamente e impede página antiga de restaurar identidade', () => {
    const { fixture, recortes$, campanhaProjecaoService } = montar({ painelRetorno: painel([rolagem()], 1, 2) });
    const antiga = new Subject<CampanhaPainelEspectadorDto>();
    campanhaProjecaoService.recuperarPainelEspectador.mockReturnValueOnce(antiga);
    fixture.componentInstance['carregarMais']();
    const atual = new Subject<CampanhaPainelEspectadorDto>();
    campanhaProjecaoService.recuperarPainelEspectador.mockReturnValueOnce(atual);
    recortes$.next({ campanhaId: CAMPANHA_ID });
    expect(fixture.componentInstance['rolagens']()).toEqual([]);
    antiga.next(painel([rolagem({ nomeFicha: 'IDENTIDADE ANTIGA' })], 2, 2));
    expect(fixture.componentInstance['rolagens']()).toEqual([]);
    atual.next(painel([rolagem({ fichaId: null, nomeFicha: null, identidadeReservada: true })]));
    expect(fixture.componentInstance['rolagens']()[0].nomeFicha).toBeNull();
  });

  it('exclusão durante refetch não reaparece na resposta atrasada e reconexão relê', () => {
    const { fixture, recortes$, exclusoes$, reconexao$, campanhaProjecaoService } = montar({});
    const resposta = new Subject<CampanhaPainelEspectadorDto>();
    campanhaProjecaoService.recuperarPainelEspectador.mockReturnValueOnce(resposta);
    recortes$.next({ campanhaId: CAMPANHA_ID });
    exclusoes$.next({ campanhaId: CAMPANHA_ID, id: 1 });
    resposta.next(painel([rolagem()]));
    expect(fixture.componentInstance['rolagens']()).toEqual([]);
    campanhaProjecaoService.recuperarPainelEspectador.mockClear();
    reconexao$.next();
    expect(campanhaProjecaoService.recuperarPainelEspectador).toHaveBeenCalledTimes(1);
  });

  it('rolagem PRIVADA vinda pelo socket (mestre em prévia está na sala `:mestre`) nunca entra no feed', () => {
    const { fixture, raiz, rolagemRegistrada$ } = montar({ painelRetorno: painel([]) });

    rolagemRegistrada$.next(
      rolagem({ id: 3, rotulo: 'Segredo', visibilidade: RolagemVisibilidadeEnum.PRIVADA }),
    );
    fixture.detectChanges();

    expect(raiz.querySelectorAll('li[app-cartao-rolagem]')).toHaveLength(0);
  });

  it('mostra a rolagem avulsa do mestre como "autor · Mestre", nunca "null" (P-076)', () => {
    const { fixture, raiz, rolagemRegistrada$ } = montar({ painelRetorno: painel([rolagem({ id: 9, fichaId: null, nomeAutor: "Codex", nomeFicha: null })]) });

    rolagemRegistrada$.next(rolagem({ id: 9, fichaId: null, nomeAutor: "Codex", nomeFicha: null }));
    fixture.detectChanges();

    const autor = raiz.querySelector("li[app-cartao-rolagem] .cartao-rolagem__autor");
    expect(autor?.textContent?.trim()).toBe("Codex · Mestre");
  });

  it('"Carregar mais" busca a próxima página e acrescenta ao final', () => {
    const { fixture, raiz, campanhaProjecaoService } = montar({
      painelRetorno: painel([rolagem({ id: 1 })], 1, 2),
    });

    campanhaProjecaoService.recuperarPainelEspectador.mockReturnValue(
      of(painel([rolagem({ id: 1 })], 1, 2)),
    );
    expect(raiz.querySelector('.espectador__mais')).not.toBeNull();

    campanhaProjecaoService.recuperarPainelEspectador.mockReturnValue(
      of({
        campanha: { id: CAMPANHA_ID, nome: 'Contenção Delta', descricao: null, naBase: true },
        rolagens: { itens: [rolagem({ id: 2 })], totalItens: 2, paginaAtual: 2, totalPaginas: 2 },
        encontroAtivo: null,
        fichas: [],
        membros: [],
      }),
    );
    (raiz.querySelector('.espectador__mais') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(campanhaProjecaoService.recuperarPainelEspectador).toHaveBeenCalledWith(CAMPANHA_ID, 2, 20);
    expect(raiz.querySelectorAll('li[app-cartao-rolagem]')).toHaveLength(2);
    expect(raiz.querySelector('.espectador__mais')).toBeNull();
  });

  it('não tem nenhum controle de escrita — sem card de ficha, convite, gestão de membros ou rolar', () => {
    const { raiz } = montar({ painelRetorno: painel([rolagem()]) });

    expect(raiz.querySelector('.detalhe__ficha-card')).toBeNull();
    expect(raiz.querySelector('.detalhe__codigo')).toBeNull();
    expect(raiz.querySelector('.detalhe__membro-acoes')).toBeNull();
    expect(raiz.querySelector('input')).toBeNull();
    expect(raiz.querySelector('select')).toBeNull();
    expect(raiz.textContent).not.toContain('Rolar');
  });

  describe('Painel de jogadores (m8-07)', () => {
    it('mostra estado vazio sem nenhuma ficha', () => {
      const { raiz } = montar({ painelRetorno: painel([]) });
      expect(raiz.querySelector('.espectador__ficha-grid')).toBeNull();
      expect(raiz.querySelectorAll('app-estado-vazio')).toHaveLength(2);
    });

    it('mostra o esqueleto da grade de fichas enquanto carrega', () => {
      const campanhaProjecaoService = {
        recuperarPainelEspectador: vi.fn(() => new Subject<CampanhaPainelEspectadorDto>()),
      };
      TestBed.configureTestingModule({
        imports: [CampanhaEspectador],
        providers: [ { provide: CampanhaCenaAtivaService, useValue: { observar: () => of(null) } },
          provideRouter([]),
          { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => String(CAMPANHA_ID) } } } },
          { provide: CampanhaProjecaoService, useValue: campanhaProjecaoService },
          { provide: CampanhaService, useValue: { listarCampanhas: vi.fn(() => of([])) } },
          {
            provide: TempoRealService,
            useValue: {
              conectar: vi.fn(),
              entrarSalaCampanha: vi.fn(),
              sairSalaCampanha: vi.fn(),
              rolagemRegistrada$: new Subject<RolagemResumoDto>().asObservable(),
              rolagemExcluida$: new Subject().asObservable(),
      rolagemRecortesAlterados$: new Subject().asObservable(),
      reconexao$: new Subject().asObservable(),
            },
          },
        ],
      });
      const fixture = TestBed.createComponent(CampanhaEspectador);
      fixture.detectChanges();
      const raiz = fixture.nativeElement as HTMLElement;

      expect(raiz.querySelector('.espectador__ficha-esqueleto-grid')).not.toBeNull();
      expect(raiz.querySelector('app-espectador-ficha-card')).toBeNull();
    });

    it('renderiza um cartão por agente, com o nome do dono resolvido por usuarioId (via membros)', () => {
      const { raiz } = montar({
        painelRetorno: {
          ...painel([]),
          fichas: [ficha({ id: 3, usuarioId: 1, nome: 'Kane' }), ficha({ id: 4, usuarioId: 2, nome: 'Vera' })],
          membros: [membro({ usuarioId: 1, nome: 'Matheus' }), membro({ usuarioId: 2, nome: 'Ana' })],
        },
      });

      const cartoes = raiz.querySelectorAll('app-espectador-ficha-card');
      expect(cartoes).toHaveLength(2);
      // `ordenarMembros` ordena os dois JOGADOR por nome (Ana antes de Matheus) — mesma ordem de
      // `fichasEsquadrao` de `CampanhaDetalhe`.
      const donos = Array.from(raiz.querySelectorAll('.espectador-ficha__dono')).map((elemento) =>
        elemento.textContent?.trim(),
      );
      expect(donos).toEqual(['Ana', 'Matheus']);
    });

    it('mostra "Nenhuma rolagem carregada ainda" quando nenhuma rolagem daquela ficha está na página carregada', () => {
      const { raiz } = montar({
        painelRetorno: {
          ...painel([rolagem({ id: 1, fichaId: 99 })]), // rolagem de outra ficha, fora deste teste
          fichas: [ficha({ id: 3, usuarioId: 1 })],
          membros: [membro({ usuarioId: 1 })],
        },
      });

      expect(raiz.querySelector('.espectador-ficha__ultima-rolagem-vazio')?.textContent).toBe(
        'Nenhuma rolagem carregada ainda',
      );
      expect(raiz.textContent).not.toContain('nunca rolou');
    });

    it('deriva a última rolagem do feed já carregado (primeira ocorrência daquele fichaId)', () => {
      const { raiz } = montar({
        painelRetorno: {
          ...painel([rolagem({ id: 5, fichaId: 3, rotulo: '2d6+3' }), rolagem({ id: 1, fichaId: 3, rotulo: '1d20' })]),
          fichas: [ficha({ id: 3, usuarioId: 1 })],
          membros: [membro({ usuarioId: 1 })],
        },
      });

      // O feed vem mais-recente-primeiro — a primeira ocorrência (id 5) é a última rolagem, não a
      // segunda (id 1), mesmo os dois pertencendo à mesma ficha.
      expect(raiz.querySelector('.espectador-ficha__ultima-rolagem-texto')?.textContent).toContain(
        '2d6+3',
      );
    });

    it('mestre em prévia recebe o mesmo recorte de fichas que o espectador real', () => {
      const fichasDoPainel = [ficha({ id: 3, usuarioId: 1 })];
      const membrosDoPainel = [membro({ usuarioId: 1 })];

      const espectadorReal = montar({
        painelRetorno: { ...painel([]), fichas: fichasDoPainel, membros: membrosDoPainel },
      });
      const nomesReal = Array.from(espectadorReal.raiz.querySelectorAll('.espectador-ficha__nome')).map(
        (elemento) => elemento.textContent?.trim(),
      );

      // Cada `montar()` chama `TestBed.configureTestingModule` — precisa resetar antes de montar
      // uma segunda instância da página na mesma `it()`.
      TestBed.resetTestingModule();

      const mestreEmPrevia = montar({
        painelRetorno: { ...painel([]), fichas: fichasDoPainel, membros: membrosDoPainel },
        campanhas: [
          { id: CAMPANHA_ID, nome: 'x', descricao: null, papel: TipoCampanhaMembroPapelEnum.MESTRE,
            totalMembros: 2, totalFichas: 1, temFichaCritica: false, fichaCriticaNome: null,
            minhaFichaResumo: null, codigoConvite: 'ABC', codigoConviteEspectador: 'DEF',
            alteradoEm: new Date().toISOString() },
        ],
      });
      const nomesPreview = Array.from(mestreEmPrevia.raiz.querySelectorAll('.espectador-ficha__nome')).map(
        (elemento) => elemento.textContent?.trim(),
      );
      expect(nomesReal).toEqual(nomesPreview);
    });
  });

  describe('Coluna de ações e cabeçalho (redesenho)', () => {
    it('tem a coluna de ações com "Iniciativa" (routerLink) sempre presente, mesmo sem encontro ativo', () => {
      const { raiz } = montar({ painelRetorno: painel([]) });

      const iniciativa = Array.from(raiz.querySelectorAll('a[app-coluna-acoes-item]')).find(
        (item) => item.textContent?.includes('Cena atual'),
      );
      expect(iniciativa?.textContent).toContain('Cena atual');
      expect(iniciativa?.getAttribute('href')).toBe(`/campanhas/${CAMPANHA_ID}/espectador/iniciativa`);
      // Botão "Ver Iniciativa"/modal do header antigo não existem mais — a navegação é real.
      expect(raiz.querySelector('.espectador__ver-iniciativa')).toBeNull();
      expect(raiz.querySelector('app-iniciativa-leitura')).toBeNull();
      expect(raiz.querySelector('app-modal')).toBeNull();
    });

    it('o item "Rolagens" esconde a coluna de Rolagens públicas e expande a grade de fichas', () => {
      const { fixture, raiz } = montar({ painelRetorno: painel([rolagem()]) });

      const itemRolagens = Array.from(
        raiz.querySelectorAll<HTMLButtonElement>('button[app-coluna-acoes-item]'),
      ).find((item) => item.textContent?.trim() === 'Rolagens')!;
      expect(itemRolagens.getAttribute('aria-pressed')).toBe('true');
      expect(raiz.querySelector('.espectador__feed')).not.toBeNull();
      expect(raiz.querySelector('.espectador__grade--sem-rolagens')).toBeNull();

      itemRolagens.click();
      fixture.detectChanges();

      // A coluna some por CSS (`display: none` em `.espectador__grade--sem-rolagens
      // .espectador__feed`) — o modificador na grade é o sinal verificável em jsdom, que não
      // aplica folhas de estilo.
      expect(itemRolagens.getAttribute('aria-pressed')).toBe('false');
      expect(raiz.querySelector('.espectador__grade--sem-rolagens')).not.toBeNull();
    });

    it('destaca o feed sem deixar coluna vazia e o restaura quando a janela fecha', () => {
      const { fixture, raiz } = montar({ painelRetorno: painel([rolagem()]) });
      const janela = { closed: false, opener: window, location: { replace: vi.fn() }, focus: vi.fn(), close: vi.fn() };
      const abrir = vi.spyOn(window, 'open').mockReturnValue(janela as unknown as Window);
      vi.useFakeTimers();
      try {
        (raiz.querySelector('.espectador__abrir-rolagens') as HTMLButtonElement).click();
        fixture.detectChanges();
        // A janela do espectador volta ao painel dele, nunca a `/campanhas/:id` (403 para ele).
        expect(janela.location.replace).toHaveBeenCalledWith(
          expect.stringMatching(/^\/janela\/campanha\/\d+\/historico-rolagens\?origem=espectador$/),
        );
        expect(raiz.querySelector('.espectador__feed')).toBeNull();
        expect(raiz.querySelector('.espectador__grade--sem-rolagens')).not.toBeNull();

        janela.closed = true;
        vi.advanceTimersByTime(500);
        fixture.detectChanges();
        expect(raiz.querySelector('.espectador__feed')).not.toBeNull();
        expect(raiz.querySelector('.espectador__grade--sem-rolagens')).toBeNull();
      } finally {
        abrir.mockRestore();
        vi.useRealTimers();
      }
    });

    it('sem descrição, o ícone "i" não aparece', () => {
      const { raiz } = montar({ painelRetorno: painel([]) });
      expect(raiz.querySelector('.espectador__info')).toBeNull();
    });

    it('com descrição, o ícone "i" alterna a exibição do texto', () => {
      const { fixture, raiz } = montar({
        painelRetorno: { ...painel([]), campanha: { ...painel([]).campanha, descricao: 'Contenção ativa.' } },
      });

      const botaoInfo = raiz.querySelector('.espectador__info') as HTMLButtonElement;
      expect(botaoInfo).not.toBeNull();
      expect(botaoInfo.getAttribute('aria-pressed')).toBe('false');
      expect(raiz.querySelector('.espectador__descricao')).toBeNull();

      botaoInfo.click();
      fixture.detectChanges();

      expect(botaoInfo.getAttribute('aria-pressed')).toBe('true');
      expect(raiz.querySelector('.espectador__descricao')?.textContent).toBe('Contenção ativa.');
    });
  });
});
