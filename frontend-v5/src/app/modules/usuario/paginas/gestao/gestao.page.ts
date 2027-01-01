import { Component, DestroyRef, HostListener, Pipe, PipeTransform, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import {
  catchError,
  debounceTime,
  distinctUntilChanged,
  EMPTY,
  finalize,
  Observable,
  Subject,
  switchMap,
  tap,
} from 'rxjs';
import { UsuarioListarDto, UsuarioResumoDto } from '@contratados-rpg/shared/dtos/usuario';
import { DirecaoEnum, SituacaoEnum, TipoUsuarioEnum } from '@contratados-rpg/shared/enums';

import { Icone } from '../../../../shared/icone/icone.component';
import { Tooltip } from '../../../../shared/tooltip/tooltip.directive';
import { UsuarioAdminService } from '../../usuario-admin.service';
import { SessaoService } from '../../../../core/services/sessao.service';
import { TempoRealService } from '../../../../core/services/tempo-real.service';
import { Botao } from '../../../../shared/ui/botao/botao.component';
import { BotaoIcone } from '../../../../shared/ui/botao-icone/botao-icone.component';
import { Cartao } from '../../../../shared/ui/cartao/cartao.component';
import { Opcao, type OpcaoTom } from '../../../../shared/ui/opcao/opcao.component';
import { Paginador } from '../../../../shared/ui/paginador/paginador.component';
import { Campo } from '../../../../shared/ui/campo/campo.component';
import { Seletor, SeletorOpcao } from '../../../../shared/ui/seletor/seletor.component';

type ModoEditor = 'perfil' | 'senha' | 'tipo';
interface EditorUsuario { readonly usuarioId: number; readonly modo: ModoEditor }

@Pipe({ name: 'tipoRotulo', standalone: true })
export class TipoRotuloPipe implements PipeTransform {
  transform(tipos: readonly { codigo: TipoUsuarioEnum; rotulo: string }[], tipo: TipoUsuarioEnum): string {
    return tipos.find((opcao) => opcao.codigo === tipo)?.rotulo ?? tipo;
  }
}

@Component({
  selector: 'app-usuario-gestao',
  imports: [ReactiveFormsModule, Icone, TipoRotuloPipe, Tooltip, Botao, BotaoIcone, Cartao, Paginador, Campo, Seletor, Opcao],
  templateUrl: './gestao.page.html',
  styleUrl: './gestao.page.scss',
})
export class UsuarioGestao {
  private readonly usuarioAdminService = inject(UsuarioAdminService);
  private readonly formBuilder = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private readonly sessaoService = inject(SessaoService);
  private readonly tempoRealService = inject(TempoRealService);
  private readonly router = inject(Router);
  protected readonly TipoUsuarioEnum = TipoUsuarioEnum;
  protected readonly SituacaoEnum = SituacaoEnum;
  protected readonly tipos = [
    { codigo: TipoUsuarioEnum.NORMAL, rotulo: 'Normal' },
    { codigo: TipoUsuarioEnum.ADMIN, rotulo: 'Administrador' },
    { codigo: TipoUsuarioEnum.TESTER, rotulo: 'Testador' },
  ];
  protected readonly opcoesTipo: readonly SeletorOpcao[] = this.tipos.map((tipo) => ({ valor: tipo.codigo, rotulo: tipo.rotulo }));
  protected readonly opcoesFiltroTipo: readonly SeletorOpcao[] = [{ valor: '', rotulo: 'Todos' }, ...this.opcoesTipo];
  protected readonly opcoesSituacao: readonly SeletorOpcao[] = [
    { valor: SituacaoEnum.ATIVOS, rotulo: 'Não deletados' },
    { valor: SituacaoEnum.EXCLUIDOS, rotulo: 'Deletados' },
    { valor: SituacaoEnum.TODOS, rotulo: 'Todos' },
  ];
  protected readonly usuarios = signal<UsuarioResumoDto[]>([]);
  protected readonly carregando = signal(true);
  protected readonly pagina = signal(1);
  protected readonly totalItens = signal(0);
  protected readonly totalPaginas = signal(0);
  protected readonly editorAberto = signal<EditorUsuario | null>(null);
  protected readonly criacaoAberta = signal(false);
  protected readonly senhaVisivel = signal(false);
  protected readonly exclusaoPendenteId = signal<number | null>(null);
  protected readonly menuTipoUsuarioId = signal<number | null>(null);
  protected readonly tipoPendente = signal<{ usuarioId: number; tipo: TipoUsuarioEnum } | null>(null);
  protected readonly impersonacaoPendenteId = signal<number | null>(null);
  protected readonly impersonandoId = signal<number | null>(null);
  private readonly intencoesListagem = new Subject<void>();
  private geracaoListagem = 0;

  protected readonly filtroForm = this.formBuilder.nonNullable.group({
    busca: [''], tipo: ['' as TipoUsuarioEnum | ''], situacao: [SituacaoEnum.ATIVOS],
  });
  protected readonly criacaoForm = this.formBuilder.nonNullable.group({
    nome: ['', Validators.required], login: ['', Validators.required],
    senha: ['', [Validators.required, Validators.minLength(6)]],
    tipo: [TipoUsuarioEnum.NORMAL, Validators.required],
  });
  protected readonly perfilForm = this.formBuilder.nonNullable.group({
    nome: ['', Validators.required], login: ['', Validators.required],
  });
  protected readonly senhaForm = this.formBuilder.nonNullable.group({
    novaSenha: ['', [Validators.required, Validators.minLength(6)]],
  });
  protected readonly tipoForm = this.formBuilder.nonNullable.group({
    tipo: [TipoUsuarioEnum.NORMAL, Validators.required],
  });

  constructor() {
    this.intencoesListagem
      .pipe(
        switchMap(() => {
          const geracao = ++this.geracaoListagem;
          this.carregando.set(true);
          return this.usuarioAdminService.listarUsuarios(this.montarFiltroListagem()).pipe(
            tap((resultado) => {
              this.usuarios.set(resultado.itens);
              this.totalItens.set(resultado.totalItens);
              this.totalPaginas.set(resultado.totalPaginas);
            }),
            catchError(() => EMPTY),
            finalize(() => {
              if (geracao === this.geracaoListagem) {
                this.carregando.set(false);
              }
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe();

    this.carregarUsuarios();
    this.filtroForm.controls.busca.valueChanges.pipe(
      debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef),
    ).subscribe(() => this.aplicarFiltros());
    this.filtroForm.controls.tipo.valueChanges.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.aplicarFiltros());
    this.filtroForm.controls.situacao.valueChanges.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.aplicarFiltros());
  }

  protected carregarUsuarios(): void { this.intencoesListagem.next(); }

  private montarFiltroListagem(): UsuarioListarDto {
    const filtro = this.filtroForm.getRawValue();
    return {
      pagina: this.pagina(), itensPorPagina: 10, ordenarPor: 'nome', direcao: DirecaoEnum.ASC,
      ...(filtro.busca.trim() ? { busca: filtro.busca.trim() } : {}),
      ...(filtro.tipo ? { tipo: filtro.tipo } : {}),
      situacao: filtro.situacao,
    };
  }

  protected aplicarFiltros(): void { this.pagina.set(1); this.fecharEdicao(); this.carregarUsuarios(); }
  protected podeImpersonar(usuario: UsuarioResumoDto): boolean {
    return !usuario.isDeleted && usuario.id !== this.sessaoService.usuario()?.id;
  }
  protected pedirImpersonacao(usuario: UsuarioResumoDto): void {
    this.fecharEdicao();
    this.impersonacaoPendenteId.set(usuario.id);
  }
  protected cancelarImpersonacao(): void { this.impersonacaoPendenteId.set(null); }
  protected confirmarImpersonacao(usuario: UsuarioResumoDto): void {
    if (this.impersonacaoPendenteId() !== usuario.id || this.impersonandoId() !== null) return;
    this.impersonandoId.set(usuario.id);
    this.usuarioAdminService.impersonarUsuario({ id: usuario.id }).pipe(
      finalize(() => this.impersonandoId.set(null)),
    ).subscribe((sessao) => {
      this.sessaoService.substituirSessao(sessao);
      this.tempoRealService.conectar();
      void this.router.navigateByUrl('/fichas');
    });
  }
  protected limparFiltros(): void {
    this.filtroForm.reset(
      { busca: '', tipo: '', situacao: SituacaoEnum.ATIVOS },
      { emitEvent: false },
    );
    this.aplicarFiltros();
  }
  protected irParaPagina(pagina: number): void { this.pagina.set(pagina); this.carregarUsuarios(); }
  protected alternarCriacao(): void { this.criacaoAberta.update((aberta) => !aberta); this.fecharEdicao(); }
  protected abrirEditor(usuario: UsuarioResumoDto, modo: ModoEditor): void {
    this.editorAberto.set({ usuarioId: usuario.id, modo }); this.criacaoAberta.set(false);
    this.exclusaoPendenteId.set(null); this.senhaVisivel.set(false);
    if (modo === 'perfil') this.perfilForm.reset({ nome: usuario.nome, login: usuario.login });
    if (modo === 'senha') this.senhaForm.reset({ novaSenha: '' });
    if (modo === 'tipo') this.tipoForm.reset({ tipo: usuario.tipo });
  }
  protected fecharEdicao(): void { this.editorAberto.set(null); this.exclusaoPendenteId.set(null); this.impersonacaoPendenteId.set(null); }
  protected alternarSenha(): void { this.senhaVisivel.update((visivel) => !visivel); }
  protected tomTipo(tipo: TipoUsuarioEnum): OpcaoTom {
    if (tipo === TipoUsuarioEnum.ADMIN) return 'neutro';
    return tipo === TipoUsuarioEnum.TESTER ? 'energia' : 'primario';
  }

  protected iconeTipo(tipo: TipoUsuarioEnum): 'agente' | 'conta-admin' | 'conta-teste' {
    if (tipo === TipoUsuarioEnum.ADMIN) return 'conta-admin';
    if (tipo === TipoUsuarioEnum.TESTER) return 'conta-teste';
    return 'agente';
  }
  protected alternarMenuTipo(usuario: UsuarioResumoDto): void {
    this.menuTipoUsuarioId.update((id) => id === usuario.id ? null : usuario.id);
    this.tipoPendente.set(null);
  }
  protected selecionarTipo(usuario: UsuarioResumoDto, tipo: TipoUsuarioEnum): void {
    this.tipoPendente.set({ usuarioId: usuario.id, tipo });
    this.menuTipoUsuarioId.set(null);
  }
  protected cancelarTipo(): void {
    this.tipoPendente.set(null);
    this.menuTipoUsuarioId.set(null);
  }
  @HostListener('document:click', ['$event'])
  protected fecharMenuTipoAoClicarFora(evento: MouseEvent): void {
    if (!(evento.target as Element | null)?.closest('.gestao__tipo-container')) {
      this.menuTipoUsuarioId.set(null);
    }
    if (!(evento.target as Element | null)?.closest('.gestao__impersonacao-contexto')) {
      this.impersonacaoPendenteId.set(null);
    }
  }
  protected confirmarTipo(usuario: UsuarioResumoDto): void {
    const pendente = this.tipoPendente();
    if (!pendente || pendente.usuarioId !== usuario.id) return;
    this.concluir(this.usuarioAdminService.alterarTipo({ id: usuario.id, tipo: pendente.tipo }));
    this.tipoPendente.set(null);
  }
  protected criar(): void {
    if (this.criacaoForm.invalid) { this.criacaoForm.markAllAsTouched(); return; }
    this.concluir(this.usuarioAdminService.criarUsuario(this.criacaoForm.getRawValue()), true);
  }
  protected salvarPerfil(usuario: UsuarioResumoDto): void {
    if (this.perfilForm.invalid) return;
    this.concluir(this.usuarioAdminService.alterarUsuario({ id: usuario.id, ...this.perfilForm.getRawValue() }));
  }
  protected salvarSenha(usuario: UsuarioResumoDto): void {
    if (this.senhaForm.invalid) return;
    this.concluir(this.usuarioAdminService.resetarSenha({ id: usuario.id, ...this.senhaForm.getRawValue() }));
  }
  protected salvarTipo(usuario: UsuarioResumoDto): void {
    this.concluir(this.usuarioAdminService.alterarTipo({ id: usuario.id, ...this.tipoForm.getRawValue() }));
  }
  protected pedirExclusao(usuario: UsuarioResumoDto): void { this.exclusaoPendenteId.set(usuario.id); this.editorAberto.set(null); }
  protected confirmarExclusao(usuario: UsuarioResumoDto): void { this.concluir(this.usuarioAdminService.excluirUsuario({ id: usuario.id })); }
  protected reativar(usuario: UsuarioResumoDto): void { this.concluir(this.usuarioAdminService.reativarUsuario({ id: usuario.id })); }
  private concluir(operacao: Observable<unknown>, criou = false): void {
    operacao.subscribe(() => { this.fecharEdicao(); this.criacaoAberta.set(false); if (criou) this.criacaoForm.reset({ nome: '', login: '', senha: '', tipo: TipoUsuarioEnum.NORMAL }); this.carregarUsuarios(); });
  }
}
