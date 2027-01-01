import { NgTemplateOutlet } from "@angular/common";
import { Component, computed, input, linkedSignal, model, output, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { NOME_ATRIBUTO } from "@contratados-rpg/shared/motores/v5/atributos";
import {
  escreverSigla, REPETICOES_MAXIMAS, type ExpressaoPecasDto, type FontePeca, type PecaExpressaoDto,
} from "@contratados-rpg/shared/motores/v5/rolagem";

import { Icone } from "../icone/icone.component";
import { Botao } from "../ui/botao/botao.component";
import { Campo } from "../ui/campo/campo.component";
import { Segmentado } from "../ui/segmentado/segmentado.component";
import { SegmentadoItem } from "../ui/segmentado/segmentado-item.component";
import { Seletor } from "../ui/seletor/seletor.component";
import { StepInput } from "../ui/stepper/step-input.component";
import { iconeDoDado } from "./montador-apresentacao";
import { avaliarConta, escreverValorConta, nomearDano, resumirFormula } from "./montador-leitura";
import {
  adicionarDado, adicionarPeca, danoDoModo, escreverFormula, escreverPeca, FACES_MONTADOR,
  novaPecaFonte, novaPecaNumero, removerPeca, substituirPeca, type MontadorModo,
} from "./montador-modelo";
import { MontadorEditorTermo } from "./montador-editor-termo.component";
import { ATRIBUTOS_MONTADOR, type AmbienteMontador } from "./montador-teste";

type UsoConta = "BONUS" | "QUANTIDADE";

/** A peça escolhida e a bandeja do que se soma à fórmula. */
@Component({
  selector: "app-montador-editor-termos",
  imports: [
    Botao, Campo, FormsModule, Icone, MontadorEditorTermo, NgTemplateOutlet, Segmentado,
    SegmentadoItem, Seletor, StepInput,
  ],
  templateUrl: "./montador-editor-termos.component.html",
  styleUrl: "./montador-editor-termos.component.scss",
})
export class MontadorEditorTermos {
  readonly formula = input.required<ExpressaoPecasDto>();
  readonly modo = input<MontadorModo>("LIVRE");
  readonly ambiente = input.required<AmbienteMontador>();
  readonly editar = output<string>();

  protected readonly faces = FACES_MONTADOR;
  protected readonly icone = iconeDoDado;
  protected readonly repeticoesMaximas = REPETICOES_MAXIMAS;
  /** A peça escolhida. Quem a guarda é o montador, que a mostra na fita. */
  readonly selecionado = model.required<number>();
  protected readonly peca = computed(() => this.formula().pecas[this.selecionado()] ?? null);

  protected readonly atributos = computed(() => ATRIBUTOS_MONTADOR.map((atributo) => ({
    valor: atributo,
    nome: NOME_ATRIBUTO[atributo],
    sigla: escreverSigla(atributo),
    total: this.ambiente().atributos[atributo],
  })));
  /** Só vale na janela estreita, onde eles ficam recolhidos. */
  protected readonly atributosAbertos = signal(false);
  /** A conta toma o lugar da gaveta, até outra peça ser escolhida. */
  protected readonly contaAberta = linkedSignal({
    source: () => this.selecionado(),
    computation: () => false,
  });
  protected readonly opcoesFaces = FACES_MONTADOR
    .map((faces) => ({ valor: String(faces), rotulo: `d${faces}` }));
  protected readonly escrita = signal("");
  protected readonly uso = signal<UsoConta>("BONUS");
  protected readonly facesConta = signal("6");
  private readonly avaliada = computed(
    () => avaliarConta(this.escrita(), this.uso(), this.ambiente()));
  protected readonly podeAdicionarConta = computed(() => this.avaliada().valida);
  protected readonly leituraConta = computed(() => {
    const avaliada = this.avaliada();
    if (avaliada.valida) return `Dá ${escreverValorConta(avaliada, this.uso())}.`;
    return this.escrita() ? avaliada.erro : "Atributos, NIV, + − * / e parênteses.";
  });

  protected detalhe(peca: PecaExpressaoDto): string {
    const dano = peca.dano ? nomearDano(peca.dano) : "Sem tipo";
    if (peca.forma === "DADO" || peca.forma === "TESTE") return dano;
    const faixa = resumirFormula(escreverPeca(peca), this.ambiente());
    return faixa ? `${dano} · vale ${faixa.minimo}` : dano;
  }

  protected adicionarDado(faces: number): void {
    this.contaAberta.set(false);
    const { formula, indice } = adicionarDado(this.formula(), faces, danoDoModo(this.modo()));
    this.publicar(formula, indice);
  }

  protected adicionarFonte(fonte: string): void {
    this.acrescentar(novaPecaFonte(fonte as FontePeca, danoDoModo(this.modo())));
  }

  protected adicionarNumero(): void {
    this.acrescentar(novaPecaNumero(1, danoDoModo(this.modo())));
  }

  protected adicionarConta(): void {
    if (!this.podeAdicionarConta()) return;
    const texto = this.escrita().replace(/\s+/g, "").toUpperCase();
    const dano = danoDoModo(this.modo());
    const resto = { sinal: 1 as const, ...(dano && { dano }) };
    this.acrescentar(this.uso() === "BONUS"
      ? { forma: "CONTA", texto, ...resto }
      : { forma: "DADO", quantidade: texto, faces: Number(this.facesConta()), ...resto });
    this.escrita.set("");
  }

  protected escrever(evento: Event): void {
    this.escrita.set((evento.target as HTMLInputElement).value);
  }

  /** Quem fica escolhida é a que veio para o lugar, ou a última. */
  protected remover(): void {
    const indice = this.selecionado();
    const proxima = Math.max(0, Math.min(indice, this.formula().pecas.length - 2));
    this.publicar(removerPeca(this.formula(), indice), proxima);
  }

  protected substituir(peca: PecaExpressaoDto): void {
    this.publicar(substituirPeca(this.formula(), this.selecionado(), peca), this.selecionado());
  }

  protected repetir(repeticoes: number): void {
    this.publicar({ ...this.formula(), repeticoes }, this.selecionado());
  }

  private acrescentar(peca: PecaExpressaoDto): void {
    this.contaAberta.set(false);
    this.atributosAbertos.set(false);
    this.publicar(adicionarPeca(this.formula(), peca), this.formula().pecas.length);
  }

  /** Escreve o texto novo e segue com o termo mexido, que pode mudar de lugar na escrita. */
  private publicar(formula: ExpressaoPecasDto, indice: number): void {
    const alvo = formula.pecas[indice];
    const pecas = [
      ...formula.pecas.filter(({ dano }) => dano), ...formula.pecas.filter(({ dano }) => !dano),
    ];
    this.selecionado.set(Math.max(0, pecas.indexOf(alvo)));
    this.editar.emit(escreverFormula({ ...formula, pecas }));
  }
}
