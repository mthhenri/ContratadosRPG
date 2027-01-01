import { Component, computed, input, linkedSignal, output } from "@angular/core";
import type { SubtipoDanoEnum, TipoDanoEnum } from "@contratados-rpg/shared/motores/v5/enums";
import type { PecaDadoDto, PecaExpressaoDto } from "@contratados-rpg/shared/motores/v5/rolagem";

import { Icone } from "../icone/icone.component";
import { Tooltip } from "../tooltip/tooltip.directive";
import { Botao } from "../ui/botao/botao.component";
import { Campo } from "../ui/campo/campo.component";
import { Segmentado } from "../ui/segmentado/segmentado.component";
import { SegmentadoItem } from "../ui/segmentado/segmentado-item.component";
import { StepInput } from "../ui/stepper/step-input.component";
import {
  definirValorDaPeca, lerContaDaPeca, lerValorDaPeca, limitarValorDaPeca, listarSubtipos,
  nomearValorDaPeca, rotularPeca, TIPOS_MONTADOR,
} from "./montador-apresentacao";
import { avaliarConta, escreverValorConta } from "./montador-leitura";
import {
  definirDano, definirExplosao, definirManter, lerManter, QUANTIDADE_MAXIMA, type ManterDado,
} from "./montador-modelo";
import type { AmbienteMontador } from "./montador-teste";

/** Os controles de uma peça. Só devolve a peça nova; não guarda outra fórmula. */
@Component({
  selector: "app-montador-editor-termo",
  imports: [Botao, Campo, Icone, Segmentado, SegmentadoItem, StepInput, Tooltip],
  templateUrl: "./montador-editor-termo.component.html",
  styleUrl: "./montador-editor-termo.component.scss",
})
export class MontadorEditorTermo {
  readonly peca = input.required<PecaExpressaoDto>();
  readonly ambiente = input.required<AmbienteMontador>();
  readonly detalhe = input("");
  readonly alterar = output<PecaExpressaoDto>();
  readonly remover = output<void>();

  protected readonly tipos = TIPOS_MONTADOR;
  protected readonly quantidadeMaxima = QUANTIDADE_MAXIMA;
  protected readonly margens = [
    { margem: 1, rotulo: "Só o 20" },
    { margem: 2, rotulo: "19 e 20" },
    { margem: 3, rotulo: "18 a 20" },
  ];
  protected readonly rotulo = computed(() => rotularPeca(this.peca()));
  protected readonly dado = computed(() => {
    const peca = this.peca();
    return peca.forma === "DADO" ? peca : null;
  });
  protected readonly teste = computed(() => {
    const peca = this.peca();
    return peca.forma === "TESTE" ? peca : null;
  });
  protected readonly manter = computed(() => {
    const dado = this.dado();
    return dado ? lerManter(dado) : "TODOS";
  });
  protected readonly subtipos = computed(() => {
    const { dano } = this.peca();
    return dano ? listarSubtipos(dano.tipo) : [];
  });
  protected readonly valor = computed(() => lerValorDaPeca(this.peca()));
  protected readonly limites = computed(() => limitarValorDaPeca(this.peca()));
  protected readonly nomeValor = computed(() => nomearValorDaPeca(this.peca()));
  protected readonly temConta = computed(() => lerContaDaPeca(this.peca()) !== null);
  /** O que está sendo escrito na conta; volta ao da peça quando ela muda. */
  protected readonly rascunho = linkedSignal(() => lerContaDaPeca(this.peca()) ?? "");
  private readonly uso = computed(() => (this.peca().forma === "CONTA" ? "BONUS" : "QUANTIDADE"));
  private readonly avaliada = computed(
    () => avaliarConta(this.rascunho(), this.uso(), this.ambiente()));
  protected readonly podeAplicar = computed(() => this.avaliada().valida);
  protected readonly leituraConta = computed(() => {
    const avaliada = this.avaliada();
    if (!avaliada.valida) return avaliada.erro;
    return this.peca().forma === "TESTE"
      ? "Cada atributo entra como os dados de teste dele."
      : `Dá ${escreverValorConta(avaliada, this.uso())}.`;
  });

  protected aplicarConta(): void {
    if (!this.podeAplicar()) return;
    const peca = this.peca();
    const texto = this.rascunho().replace(/\s+/g, "").toUpperCase();
    if (peca.forma === "CONTA") this.alterar.emit({ ...peca, texto });
    if (peca.forma === "TESTE") this.alterar.emit({ ...peca, dados: texto });
    if (peca.forma === "DADO") this.alterar.emit({ ...peca, quantidade: texto });
  }

  protected escrever(evento: Event): void {
    this.rascunho.set((evento.target as HTMLInputElement).value);
  }

  protected definirValor(valor: number): void {
    this.alterar.emit(definirValorDaPeca(this.peca(), valor));
  }

  protected definirSinal(sinal: 1 | -1): void {
    this.alterar.emit({ ...this.peca(), sinal });
  }

  protected definirTipo(tipo: TipoDanoEnum | null): void {
    this.alterar.emit(definirDano(this.peca(), tipo ? { tipo } : undefined));
  }

  protected definirSubtipo(subtipo: SubtipoDanoEnum | null): void {
    const { dano } = this.peca();
    if (!dano) return;
    const novo = subtipo ? { tipo: dano.tipo, subtipo } : { tipo: dano.tipo };
    this.alterar.emit(definirDano(this.peca(), novo));
  }

  protected definirManter(dado: PecaDadoDto, manter: ManterDado, quantos = 1): void {
    this.alterar.emit(definirManter(dado, manter, quantos));
  }

  protected definirExplosao(dado: PecaDadoDto, explode: boolean): void {
    this.alterar.emit(definirExplosao(dado, explode));
  }

  protected definirMargem(margem: number): void {
    const teste = this.teste();
    if (teste) this.alterar.emit({ ...teste, margem });
  }
}
