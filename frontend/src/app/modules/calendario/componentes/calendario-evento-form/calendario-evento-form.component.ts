import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import type { CalendarioEventoDto } from '@contratados-rpg/shared/dtos/calendario';
import {
  CALENDARIO_DESCRICAO_MAXIMA,
  CALENDARIO_TITULO_MAXIMO,
  corTextoSobreFaixaCalendario,
  duracaoCalendarioDias,
  validarCalendarioCor,
  validarCalendarioIntervalo,
} from '@contratados-rpg/shared/validators';

import { AutoFocus } from '../../../../shared/auto-focus/auto-focus.directive';
import { Botao } from '../../../../shared/ui/botao/botao.component';
import { Campo } from '../../../../shared/ui/campo/campo.component';
import { CampoData } from '../../../../shared/ui/campo-data/campo-data.component';
import { Modal } from '../../../../shared/ui/modal/modal.component';
import { SeletorCor } from '../../../../shared/ui/seletor-cor/seletor-cor.component';
import { rotuloPeriodo } from '../../calendario-rotulos';
import { CalendarioService } from '../../calendario.service';

/** Cor com que o seletor abre quando o acontecimento é novo (o destaque do tema escuro). */
const COR_INICIAL = '#d53030';

/**
 * Formulário do acontecimento (modal). Serve a "Novo acontecimento" e a "Editar": título, início,
 * fim opcional (sem fim vale só o dia de início — a duração aparece calculada), cor livre,
 * descrição e, só para o mestre, "Oculto dos jogadores". Mostra uma prévia da faixa, com o texto
 * escolhido por luminância. As regras de data e cor vêm de `shared/validators`, as mesmas que o
 * backend aplica; o backend continua sendo a autoridade (a mensagem de recusa aparece no modal).
 */
@Component({
  selector: 'app-calendario-evento-form',
  imports: [ReactiveFormsModule, AutoFocus, Botao, Campo, CampoData, Modal, SeletorCor],
  templateUrl: './calendario-evento-form.component.html',
  styleUrl: './calendario-evento-form.component.scss',
})
export class CalendarioEventoForm implements OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly calendarioService = inject(CalendarioService);

  readonly campanhaId = input.required<number>();
  /** Edição: o acontecimento existente. `null` cria um novo. */
  readonly evento = input<CalendarioEventoDto | null>(null);
  /** Criação: o dia pré-preenchido (o dia aberto ou o clicado). */
  readonly dataInicial = input<string | null>(null);
  readonly ehMestre = input(false);

  readonly salvou = output<void>();
  readonly fechou = output<void>();

  protected readonly tituloMaximo = CALENDARIO_TITULO_MAXIMO;
  protected readonly descricaoMaxima = CALENDARIO_DESCRICAO_MAXIMA;
  protected readonly enviando = signal(false);
  protected readonly tentouEnviar = signal(false);
  protected readonly erroServidor = signal('');

  protected readonly formulario = this.formBuilder.nonNullable.group({
    titulo: ['', [Validators.required, Validators.maxLength(CALENDARIO_TITULO_MAXIMO)]],
    inicioData: ['', [Validators.required]],
    fimData: [''],
    cor: [COR_INICIAL],
    descricao: ['', [Validators.maxLength(CALENDARIO_DESCRICAO_MAXIMA)]],
    oculto: [false],
  });

  private readonly valores = toSignal(this.formulario.valueChanges, {
    initialValue: this.formulario.getRawValue(),
  });

  protected readonly editando = computed(() => this.evento() !== null);
  protected readonly tituloModal = computed(() => (this.editando() ? 'Editar acontecimento' : 'Novo acontecimento'));

  protected readonly erroIntervalo = computed(() => {
    const { inicioData, fimData } = this.valores();
    return validarCalendarioIntervalo(inicioData ?? '', fimData ? fimData : null);
  });

  protected readonly duracao = computed(() => {
    const { inicioData, fimData } = this.valores();
    return this.erroIntervalo() === null
      ? duracaoCalendarioDias(inicioData ?? '', fimData ? fimData : null)
      : null;
  });

  /** Ajuda do fim: sem fim vale só o dia de início; com fim, a duração calculada. */
  protected readonly dicaFim = computed(() => {
    const duracao = this.duracao();
    if (!this.valores().fimData || duracao === null) {
      return 'Sem fim, vale só o dia de início.';
    }
    return duracao === 1 ? '1 dia' : `${duracao} dias`;
  });

  protected readonly corValida = computed(() => validarCalendarioCor(this.valores().cor ?? ''));
  protected readonly corPrevia = computed(() => (this.corValida() ? (this.valores().cor ?? COR_INICIAL) : COR_INICIAL));
  protected readonly corTextoPrevia = computed(() => corTextoSobreFaixaCalendario(this.corPrevia()));
  protected readonly tituloPrevia = computed(() => (this.valores().titulo ?? '').trim() || 'Título do acontecimento');
  protected readonly periodoPrevia = computed(() => {
    const { inicioData, fimData } = this.valores();
    return this.erroIntervalo() === null ? rotuloPeriodo(inicioData ?? '', fimData ? fimData : null) : '';
  });
  protected readonly tamanhoTitulo = computed(() => (this.valores().titulo ?? '').length);
  protected readonly tamanhoDescricao = computed(() => (this.valores().descricao ?? '').length);

  protected readonly erroTitulo = computed(() =>
    this.tentouEnviar() && (this.valores().titulo ?? '').trim().length === 0 ? 'Informe o título.' : '',
  );
  protected readonly erroFim = computed(() =>
    this.tentouEnviar() || (this.valores().fimData ?? '') !== '' ? (this.erroIntervalo() ?? '') : '',
  );

  ngOnInit(): void {
    const evento = this.evento();
    if (evento) {
      this.formulario.reset({
        titulo: evento.titulo,
        inicioData: evento.inicioData,
        fimData: evento.fimData ?? '',
        cor: evento.cor,
        descricao: evento.descricao ?? '',
        oculto: evento.oculto,
      });
    } else {
      this.formulario.patchValue({ inicioData: this.dataInicial() ?? '' });
    }
  }

  protected confirmar(): void {
    this.tentouEnviar.set(true);
    this.erroServidor.set('');
    const valores = this.formulario.getRawValue();
    if (
      valores.titulo.trim().length === 0 ||
      this.erroIntervalo() !== null ||
      !this.corValida() ||
      this.formulario.invalid
    ) {
      return;
    }
    const corpo = {
      titulo: valores.titulo.trim(),
      descricao: valores.descricao.trim() === '' ? null : valores.descricao.trim(),
      inicioData: valores.inicioData,
      fimData: valores.fimData === '' ? null : valores.fimData,
      cor: valores.cor,
    };
    const existente = this.evento();
    this.enviando.set(true);
    const chamada = existente
      ? this.calendarioService.alterarEvento(existente.id, corpo)
      : this.calendarioService.criarEvento(this.campanhaId(), {
          ...corpo,
          oculto: this.ehMestre() && valores.oculto,
        });
    chamada.subscribe({
      next: () => {
        this.enviando.set(false);
        this.salvou.emit();
      },
      error: (erro: unknown) => {
        this.enviando.set(false);
        const mensagem =
          erro instanceof HttpErrorResponse && typeof erro.error?.mensagem === 'string'
            ? erro.error.mensagem
            : 'Não foi possível salvar o acontecimento.';
        this.erroServidor.set(mensagem);
      },
    });
  }
}
