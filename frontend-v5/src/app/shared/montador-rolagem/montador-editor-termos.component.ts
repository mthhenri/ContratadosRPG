import { Component, computed, input, linkedSignal, output, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { NOME_ATRIBUTO } from "@contratados-rpg/shared/motores/v5/atributos";
import {
  REPETICOES_MAXIMAS, type ExpressaoPecasDto, type FontePeca, type PecaExpressaoDto,
} from "@contratados-rpg/shared/motores/v5/rolagem";

import { Icone } from "../icone/icone.component";
import { Botao } from "../ui/botao/botao.component";
import { Campo } from "../ui/campo/campo.component";
import { EstadoVazio } from "../ui/estado-vazio/estado-vazio.component";
import { FichaTermo } from "../ui/ficha-termo/ficha-termo.component";
import { Segmentado } from "../ui/segmentado/segmentado.component";
import { SegmentadoItem } from "../ui/segmentado/segmentado-item.component";
import { Seletor } from "../ui/seletor/seletor.component";
import { StepInput } from "../ui/stepper/step-input.component";
import {
  corDaPeca, definirValorDaPeca, iconeDoDado, lerContaDaPeca, lerValorDaPeca, limitarValorDaPeca,
  nomearValorDaPeca, rotularPeca,
} from "./montador-apresentacao";
import { avaliarConta, escreverValorConta, nomearDano, resumirFormula } from "./montador-leitura";
import {
  adicionarDado, adicionarPeca, danoDoModo, escreverFormula, escreverPeca, FACES_MONTADOR,
  novaPecaFonte, novaPecaNumero, removerPeca, substituirPeca, type MontadorModo,
} from "./montador-modelo";
import { MontadorEditorTermo } from "./montador-editor-termo.component";
import { ATRIBUTOS_MONTADOR, type AmbienteMontador } from "./montador-teste";

type UsoConta = "BONUS" | "QUANTIDADE";

/** A lista de termos, o que se acrescenta a ela e o termo escolhido. */
@Component({
  selector: "app-montador-editor-termos",
  imports: [
    Botao, Campo, EstadoVazio, FichaTermo, FormsModule, Icone, MontadorEditorTermo, Segmentado,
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
  protected readonly rotular = rotularPeca;
  protected readonly cor = corDaPeca;
  protected readonly conta = lerContaDaPeca;
  protected readonly valor = lerValorDaPeca;
  protected readonly limites = limitarValorDaPeca;
  protected readonly nomeValor = nomearValorDaPeca;

  protected readonly selecionado = linkedSignal<number, number>({
    source: () => this.formula().pecas.length,
    computation: (total, antes) => Math.max(0, Math.min(antes?.value ?? 0, total - 1)),
  });
  protected readonly peca = computed(() => this.formula().pecas[this.selecionado()] ?? null);

  protected readonly atributos = ATRIBUTOS_MONTADOR
    .map((atributo) => ({ valor: atributo as string, rotulo: NOME_ATRIBUTO[atributo] }));
  protected readonly atributo = signal<string>(ATRIBUTOS_MONTADOR[0]);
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

  /** O toque no "×" não muda o termo escolhido. */
  protected aoFocar(indice: number, evento: Event): void {
    const alvo = evento.target as HTMLElement;
    if (!alvo.closest(".ficha-termo__remover")) this.selecionado.set(indice);
  }

  protected adicionarDado(faces: number): void {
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

  protected remover(indice: number): void {
    const antes = this.selecionado();
    this.publicar(removerPeca(this.formula(), indice), Math.max(0, antes > indice ? antes - 1 : antes));
  }

  protected alterarValor(indice: number, valor: number): void {
    const peca = definirValorDaPeca(this.formula().pecas[indice], valor);
    this.publicar(substituirPeca(this.formula(), indice, peca), indice);
  }

  protected substituir(peca: PecaExpressaoDto): void {
    this.publicar(substituirPeca(this.formula(), this.selecionado(), peca), this.selecionado());
  }

  protected repetir(repeticoes: number): void {
    this.publicar({ ...this.formula(), repeticoes }, this.selecionado());
  }

  private acrescentar(peca: PecaExpressaoDto): void {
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
