import { Component, computed, effect, inject, input, output, signal } from "@angular/core";
import { MomentoHabilidadeEnum } from "@contratados-rpg/shared/motores/v5/enums";
import type { HabilidadePersonalizadaDto } from "@contratados-rpg/shared/motores/v5/gravacao";
import { NOME_MOMENTO } from "@contratados-rpg/shared/motores/v5/habilidades";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Campo } from "../../../../shared/ui/campo/campo.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { StepInput } from "../../../../shared/ui/stepper/step-input.component";
import { HabilidadesAgente } from "../../habilidades-agente";
import { escreverNivel, lerNivel, listarOpcoesNivel } from "../../melhorias-nivel";
import { BonusMesa } from "../bonus-mesa/bonus-mesa.component";
import { Escolha } from "../escolha/escolha.component";

const SEM_TAG = "SEM_TAG";
const FIXO = "FIXO";
const NO_TEXTO = "NO_TEXTO";

export interface RascunhoHabilidade {
  /** `null` quando é nova. */
  readonly id: string | null;
  readonly personalizado: HabilidadePersonalizadaDto;
  readonly nivel: number | null;
}

export function criarRascunho(peculiaridade = false): RascunhoHabilidade {
  return {
    id: null,
    nivel: null,
    personalizado: {
      nome: peculiaridade ? "Peculiaridade" : "", texto: "", custo: 0, momento: null, bonus: [],
      ...(peculiaridade && { peculiaridade }),
    },
  };
}

/** O formulário de uma habilidade inventada na mesa, ou da Peculiaridade do Experimento. */
@Component({
  selector: "app-habilidade-personalizada",
  imports: [BonusMesa, Botao, Campo, Escolha, Modal, StepInput],
  templateUrl: "./habilidade-personalizada.component.html",
  styleUrl: "../formulario-ficha.scss",
})
export class HabilidadePersonalizada {
  private readonly habilidades = inject(HabilidadesAgente);

  /** O que o formulário abre; `null` com ele fechado. */
  readonly inicial = input.required<RascunhoHabilidade | null>();
  readonly fechou = output<void>();

  protected readonly rascunho = signal<RascunhoHabilidade | null>(null);
  protected readonly niveis = computed(() => listarOpcoesNivel(this.habilidades.nivel()));
  protected readonly escreverNivel = escreverNivel;
  protected readonly SEM_TAG = SEM_TAG;
  protected readonly MOMENTOS = [
    { valor: SEM_TAG, rotulo: "Sem tag" },
    ...Object.values(MomentoHabilidadeEnum)
      .map((momento) => ({ valor: momento, rotulo: NOME_MOMENTO[momento] })),
  ];
  protected readonly CUSTOS = [
    { valor: FIXO, rotulo: "Um número" }, { valor: NO_TEXTO, rotulo: "Está no texto" },
  ];

  constructor() {
    effect(() => this.rascunho.set(this.inicial()));
  }

  protected preencher(campos: Partial<HabilidadePersonalizadaDto>): void {
    this.rascunho.update((atual) =>
      atual && { ...atual, personalizado: { ...atual.personalizado, ...campos } });
  }

  protected ler(campo: "nome" | "texto", evento: Event): void {
    this.preencher({ [campo]: (evento.target as HTMLInputElement | HTMLTextAreaElement).value });
  }

  protected escolherMomento(momento: string): void {
    this.preencher({ momento: momento === SEM_TAG ? null : momento as MomentoHabilidadeEnum });
  }

  protected escolherCusto(forma: string): void {
    this.preencher({ custo: forma === FIXO ? 0 : null });
  }

  protected escolherNivel(nivel: string): void {
    this.rascunho.update((atual) => atual && { ...atual, nivel: lerNivel(nivel) });
  }

  protected salvar(evento: Event): void {
    evento.preventDefault();
    const rascunho = this.rascunho();
    if (!rascunho?.personalizado.nome.trim()) return;
    const { id, nivel, personalizado } = rascunho;
    this.habilidades.salvarPersonalizada(id, {
      ...personalizado, nome: personalizado.nome.trim(), texto: personalizado.texto.trim(),
    }, nivel);
    this.fechou.emit();
  }
}
