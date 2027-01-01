import {
  Component, computed, inject, input, signal, untracked, type OnInit,
} from "@angular/core";
import { obterTipoCondicaoDano } from "@contratados-rpg/shared/motores/v5/dano";
import { calcularDanoRecebido } from "@contratados-rpg/shared/motores/v5/defesa";
import { TipoDanoEnum } from "@contratados-rpg/shared/motores/v5/enums";
import { CONDICOES } from "@contratados-rpg/shared/motores/v5/estado";
import { NOME_TIPO_DANO } from "@contratados-rpg/shared/motores/v5/ficha";
import {
  rolarFormula, type FormulaRoladaDto,
} from "@contratados-rpg/shared/motores/v5/rolagem";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { JogoAgente } from "../../jogo-agente";
import { guardarFormula } from "../../resultado-guardado";
import { ContaDano } from "../conta-dano/conta-dano.component";
import { DadosRolados } from "../dados-rolados/dados-rolados.component";

/** O dano que uma condição causa no começo do turno, já com a resistência. */
@Component({
  selector: "app-janela-condicao",
  imports: [Botao, ContaDano, DadosRolados],
  template: `
    <div class="formulario">
      @if (rolada(); as rolada) {
        <app-dados-rolados [dados]="dados()" [total]="rolada.total" rotulo="Dano" />
        <p class="formulario__nota" role="status">{{ conta() }}</p>
        @if (recebido(); as recebido) {
          <app-conta-dano [conta]="recebido" />
        }
        <button
          app-botao
          variante="primario"
          tamanho="medio"
          type="button"
          class="formulario__salvar"
          (click)="sofrer()"
        >
          {{ passa() > 0 ? "Sofrer " + passa() : "Não passou nada" }}
        </button>
      }
    </div>
  `,
  styleUrl: "../formulario-ficha.scss",
})
export class JanelaCondicao implements OnInit {
  private readonly store = inject(FichaAgenteStore);
  private readonly jogo = inject(JogoAgente);

  readonly codigo = input.required<string>();

  protected readonly rolada = signal<FormulaRoladaDto | null>(null);
  private readonly condicao = computed(() =>
    this.jogo.estado()?.condicoes.find(({ id }) => id === this.codigo()) ?? null);
  private readonly tipo = computed(() => obterTipoCondicaoDano(this.condicao()!.condicao));
  protected readonly recebido = computed(() => {
    const [agente, rolada] = [this.store.agente(), this.rolada()];
    if (!agente || !rolada || !this.condicao()) return null;
    const { dano, tipos } = agente.resistencias;
    return calcularDanoRecebido({
      partes: [{ dano: rolada.total, tipo: this.tipo() }],
      resistenciaDano: dano.total,
      resistencias: Object.fromEntries(Object.values(TipoDanoEnum).map((tipo) =>
        [tipo, tipos[tipo].total])),
      fraquezas: agente.fraquezas,
    });
  });
  protected readonly dados = computed(() =>
    (this.rolada()?.dados ?? []).map((dado) => ({ ...dado, dano: this.tipo() })));
  protected readonly passa = computed(() => this.recebido()?.total ?? 0);
  protected readonly conta = computed(() => {
    const total = this.rolada()?.total ?? 0;
    return !this.condicao() ? "" : `${total} de dano ${NOME_TIPO_DANO[this.tipo()]}. Depois da `
      + `resistência do agente, ${this.passa() === 1 ? "passa" : "passam"} ${this.passa()}.`;
  });

  ngOnInit(): void {
    const condicao = untracked(this.condicao);
    if (!condicao) return;
    const { acumulos = 1, faces = 6 } = condicao;
    const rolada = rolarFormula({
      formula: { dados: [{ quantidade: acumulos, faces }], fixo: 0 },
    });
    this.rolada.set(rolada);
    this.jogo.registrar({
      titulo: CONDICOES[condicao.condicao].nome, detalhe: `${acumulos}D${faces} no turno`,
      total: String(rolada.total), resultado: guardarFormula({ ...rolada, dano: this.tipo() }),
    });
  }

  /** Conta como já sofrida neste turno, mesmo que a resistência segure tudo. */
  protected sofrer(): void {
    const golpe = this.jogo.preverGolpe(this.passa());
    this.jogo.lesaoDoGolpe.set(null);
    this.jogo.contar(this.codigo(), ...(this.passa() > 0 ? golpe?.mudancas ?? [] : []));
    this.jogo.fechar();
  }
}
