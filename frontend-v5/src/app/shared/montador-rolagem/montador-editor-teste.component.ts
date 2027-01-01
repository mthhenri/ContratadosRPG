import { Component, computed, input, output } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { NOME_ATRIBUTO } from "@contratados-rpg/shared/motores/v5/atributos";
import type { AtributoEnum } from "@contratados-rpg/shared/motores/v5/enums";
import {
  escreverSigla, REPETICOES_MAXIMAS, type ExpressaoPecasDto,
} from "@contratados-rpg/shared/motores/v5/rolagem";

import { Segmentado } from "../ui/segmentado/segmentado.component";
import { SegmentadoItem } from "../ui/segmentado/segmentado-item.component";
import { Seletor } from "../ui/seletor/seletor.component";
import { StepInput } from "../ui/stepper/step-input.component";
import { contarDadosTeste, escreverPool } from "./montador-leitura";
import { escreverFormula } from "./montador-modelo";
import {
  ATRIBUTOS_MONTADOR, escreverTesteMontador, lerAjuste, trocarAtributo, type AmbienteMontador,
  type TesteMontador,
} from "./montador-teste";

/** O teste de atributo em controles próprios. Devolve só o texto novo. */
@Component({
  selector: "app-montador-editor-teste",
  imports: [FormsModule, Segmentado, SegmentadoItem, Seletor, StepInput],
  templateUrl: "./montador-editor-teste.component.html",
  styleUrl: "./montador-editor-teste.component.scss",
})
export class MontadorEditorTeste {
  readonly teste = input.required<TesteMontador>();
  /** Ainda não há fórmula: o que aparece é o ponto de partida. */
  readonly vazio = input(false);
  readonly ambiente = input.required<AmbienteMontador>();
  readonly editar = output<string>();

  protected readonly repeticoesMaximas = REPETICOES_MAXIMAS;
  protected readonly margens = [
    { margem: 1, rotulo: "Só o 20" },
    { margem: 2, rotulo: "19 e 20" },
    { margem: 3, rotulo: "18 a 20" },
  ];
  protected readonly atributos = computed(() => ATRIBUTOS_MONTADOR.map((atributo) => ({
    valor: atributo,
    rotulo: `${NOME_ATRIBUTO[atributo]} (${this.ambiente().atributos[atributo]})`,
  })));
  protected readonly ajuste = computed(() => {
    const { atributo } = this.teste();
    const { dados, modificador } = lerAjuste(this.ambiente(), atributo);
    if (dados === 0 && modificador === 0) return "";
    const comSinal = (valor: number) => `${valor > 0 ? "+" : ""}${valor}`;
    const partes = [
      dados !== 0 && `${comSinal(dados)} ${Math.abs(dados) === 1 ? "dado" : "dados"}`,
      modificador !== 0 && `${comSinal(modificador)} no resultado`,
    ].filter(Boolean);
    return `Da ficha em ${NOME_ATRIBUTO[atributo]}: ${partes.join(" e ")}. Já entram abaixo.`;
  });
  protected readonly pool = computed(() => {
    const [primeira] = escreverTesteMontador(this.teste()).pecas;
    const dados = primeira.forma === "TESTE"
      ? contarDadosTeste(primeira.dados, this.ambiente()) : null;
    return dados === null ? "" : escreverPool(dados);
  });
  protected readonly leitura = computed(() => {
    const { atributo } = this.teste();
    return `${escreverSigla(atributo)} ${this.ambiente().atributos[atributo]}`;
  });
  protected readonly nivel = computed(() => this.ambiente().nivel);

  protected escolherAtributo(atributo: AtributoEnum): void {
    this.publicar(escreverTesteMontador(trocarAtributo(this.teste(), atributo, this.ambiente())));
  }

  protected alterar(mudanca: Partial<TesteMontador>): void {
    this.publicar(escreverTesteMontador({ ...this.teste(), ...mudanca }));
  }

  private publicar(formula: ExpressaoPecasDto): void {
    this.editar.emit(escreverFormula(formula));
  }
}
