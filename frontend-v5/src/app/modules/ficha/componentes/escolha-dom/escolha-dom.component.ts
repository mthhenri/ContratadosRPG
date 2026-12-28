import { Component, computed, input, output } from "@angular/core";
import { ATRIBUTOS, NOME_ATRIBUTO } from "@contratados-rpg/shared/motores/v5/atributos";
import {
  AtributoEnum, ModuloFragmentoEnum, MoldeDomEnum, ReacaoEnum, TipoDanoEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import { NOME_MOLDE_DOM, type DomDto } from "@contratados-rpg/shared/motores/v5/fragmentos";

import {
  escreverTipoDano, lerTipoDano, OPCAO_SEM_TIPO, OPCOES_TIPO_DANO,
} from "../../tipos-dano";
import { Escolha } from "../escolha/escolha.component";

const DE_PERSONAGEM = "PERSONAGEM";
const OPCOES_ATRIBUTO = ATRIBUTOS.map((atributo) =>
  ({ valor: atributo as string, rotulo: NOME_ATRIBUTO[atributo] }));
const PROTECOES = [
  { valor: "RD", rotulo: "Resistência a dano" }, { valor: "DEFESA", rotulo: "Defesa" },
  { valor: "MENTAL", rotulo: "Resistência Mental" },
];
const SUSTENTOS = [
  { valor: "VIDA", rotulo: "Vida" }, { valor: "ENERGIA", rotulo: "Energia" },
  { valor: "MENTAL", rotulo: "Mental" },
];
const REACOES = [
  { valor: ReacaoEnum.ESQUIVAR, rotulo: "Esquivar" },
  { valor: ReacaoEnum.BLOQUEAR, rotulo: "Bloquear" },
  { valor: ReacaoEnum.RESISTIR, rotulo: "Resistir" },
];

/** O Dom de cada molde assim que ele é escolhido. */
export function criarDom(molde: MoldeDomEnum): DomDto {
  switch (molde) {
    case MoldeDomEnum.DANO: return { molde, tipo: { tipo: TipoDanoEnum.FISICO } };
    case MoldeDomEnum.TESTE: return { molde, atributo: AtributoEnum.LUTA };
    case MoldeDomEnum.PROTECAO: return { molde, opcao: "DEFESA", reacao: ReacaoEnum.ESQUIVAR };
    case MoldeDomEnum.SUSTENTO: return { molde, opcao: "VIDA" };
    case MoldeDomEnum.DOMINIO: return { molde, atributo: null };
    default: return { molde };
  }
}

/** O molde de um Dom e a opção que ele pede. */
@Component({
  selector: "app-escolha-dom",
  imports: [Escolha],
  template: `
    <app-escolha
      [rotulo]="rotulo()"
      [opcoes]="moldes()"
      [valor]="dom().molde"
      (escolheu)="escolherMolde($event)"
    />
    @for (campo of campos(); track campo.rotulo) {
      <app-escolha
        [rotulo]="campo.rotulo"
        [opcoes]="campo.opcoes"
        [valor]="campo.valor"
        (escolheu)="mudou.emit(campo.trocar($event))"
      />
    }
  `,
  styles: `
    :host {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 150px), 1fr));
      align-items: end;
      gap: var(--space-12);
    }
  `,
})
export class EscolhaDom {
  readonly dom = input.required<DomDto>();
  readonly rotulo = input.required<string>();
  readonly modulo = input.required<ModuloFragmentoEnum>();
  /** O molde do outro Dom: os dois são diferentes. */
  readonly menos = input<MoldeDomEnum | null>(null);
  readonly mudou = output<DomDto>();

  protected readonly moldes = computed(() => Object.values(MoldeDomEnum)
    .filter((molde) => molde !== this.menos())
    .map((molde) => ({ valor: molde, rotulo: NOME_MOLDE_DOM[molde] })));

  protected readonly campos = computed(() => {
    const dom = this.dom();
    switch (dom.molde) {
      case MoldeDomEnum.DANO: {
        const semTipo = dom.tipo === null
          || [ModuloFragmentoEnum.I, ModuloFragmentoEnum.ZERO].includes(this.modulo());
        return [{
          rotulo: "Tipo do dano",
          opcoes: [...(semTipo ? [OPCAO_SEM_TIPO] : []), ...OPCOES_TIPO_DANO],
          valor: escreverTipoDano(dom.tipo),
          trocar: (nome: string): DomDto => ({ ...dom, tipo: lerTipoDano(nome) }),
        }];
      }
      case MoldeDomEnum.TESTE:
        return [{
          rotulo: "Testes de", opcoes: OPCOES_ATRIBUTO, valor: dom.atributo,
          trocar: (atributo: string): DomDto =>
            ({ ...dom, atributo: atributo as AtributoEnum }),
        }];
      case MoldeDomEnum.PROTECAO:
        return [{
          rotulo: "Protege com", opcoes: PROTECOES, valor: dom.opcao,
          trocar: (opcao: string): DomDto => (opcao === "DEFESA"
            ? criarDom(dom.molde) : { molde: dom.molde, opcao: opcao as "RD" | "MENTAL" }),
        }, ...(dom.opcao === "DEFESA" ? [{
          rotulo: "Reação escolhida", opcoes: REACOES,
          valor: dom.reacao ?? ReacaoEnum.ESQUIVAR,
          trocar: (reacao: string): DomDto => ({ ...dom, reacao: reacao as ReacaoEnum }),
        }] : [])];
      case MoldeDomEnum.SUSTENTO:
        return [{
          rotulo: "Sustenta", opcoes: SUSTENTOS, valor: dom.opcao,
          trocar: (opcao: string): DomDto => ({ ...dom, opcao: opcao as typeof dom.opcao }),
        }];
      case MoldeDomEnum.DOMINIO:
        return [{
          rotulo: "Qual DT",
          opcoes: [{ valor: DE_PERSONAGEM, rotulo: "DT de personagem" }, ...OPCOES_ATRIBUTO],
          valor: dom.atributo ?? DE_PERSONAGEM,
          trocar: (atributo: string): DomDto => ({
            ...dom, atributo: atributo === DE_PERSONAGEM ? null : atributo as AtributoEnum,
          }),
        }];
      default: return [];
    }
  });

  protected escolherMolde(molde: string): void {
    this.mudou.emit(criarDom(molde as MoldeDomEnum));
  }
}
