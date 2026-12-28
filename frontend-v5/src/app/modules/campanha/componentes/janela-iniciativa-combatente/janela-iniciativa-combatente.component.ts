import {
  Component, computed, inject, input, linkedSignal, output, signal,
} from "@angular/core";
import { rerolarPioresIniciativa } from "@contratados-rpg/shared/motores/v5/combate";
import { escreverFormula } from "@contratados-rpg/shared/motores/v5/comum";
import { rolarFormula, type FormulaRoladaDto } from "@contratados-rpg/shared/motores/v5/rolagem";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import {
  DadosRolados,
} from "../../../ficha/componentes/dados-rolados/dados-rolados.component";
import { Passo } from "../../../ficha/componentes/passo/passo.component";
import { CombateDaCampanha } from "../../combate-da-campanha";
import { CombateService } from "../../combate.service";
import { montarIniciativa, type Combatente } from "../../ler-combate";

/** O Mestre dizendo a Iniciativa de alguém: a que ouviu na mesa ou uma rolada aqui. */
@Component({
  selector: "app-janela-iniciativa-combatente",
  imports: [Botao, DadosRolados, Modal, Passo],
  template: `
    <app-modal
      largura="min(92vw, 460px)"
      posicao="inferior"
      [titulo]="'Iniciativa de ' + combatente().nome"
      [aberto]="true"
      (fechou)="fechou.emit()"
    >
      <div class="formulario">
        @if (rolada(); as rolada) {
          <app-dados-rolados
            rotulo="Iniciativa"
            [dados]="rolada.dados"
            [fixo]="rolada.fixo"
            [total]="rolada.total"
          />
        }
        <div class="convite">
          <button
            app-botao
            variante="secundario"
            tamanho="medio"
            type="button"
            (click)="rolar()"
          >
            Rolar {{ escrita() }}
          </button>
          <span class="resumo">{{ regra() }}</span>
        </div>
        <app-passo
          rotulo="Iniciativa"
          [min]="-99"
          [max]="999"
          [valor]="valor()"
          (mudou)="valor.set($event)"
        />
        <button
          app-botao
          variante="primario"
          tamanho="medio"
          type="button"
          class="formulario__salvar"
          [disabled]="emOperacao()"
          (click)="salvar()"
        >
          Salvar
        </button>
      </div>
    </app-modal>
  `,
  styleUrl: "../../../ficha/componentes/formulario-ficha.scss",
})
export class JanelaIniciativaCombatente {
  private readonly servico = inject(CombateService);
  private readonly estado = inject(CombateDaCampanha);

  readonly combatente = input.required<Combatente>();
  readonly fechou = output<void>();

  protected readonly emOperacao = this.estado.emOperacao;
  protected readonly rolada = signal<FormulaRoladaDto | null>(null);
  protected readonly valor = linkedSignal(() => this.combatente().iniciativa ?? 0);
  private readonly conta = computed(() => montarIniciativa(this.combatente()));
  protected readonly escrita = computed(() => escreverFormula(this.conta().formula));
  protected readonly regra = computed(() => {
    const { rerolagens } = this.conta();
    return rerolagens > 0
      ? `Já rola de novo ${rerolagens === 1 ? "o pior dado" : `os ${rerolagens} piores dados`} `
        + "abaixo de 4."
      : "Sem Sentidos para rolar um dado de novo.";
  });

  protected rolar(): void {
    const { formula, rerolagens } = this.conta();
    const rolada = rerolarPioresIniciativa(rolarFormula({ formula }), rerolagens);
    this.rolada.set(rolada);
    this.valor.set(rolada.total);
  }

  protected salvar(): void {
    this.estado.mudar(
      () => this.servico.dizerIniciativa(this.combatente().id, this.valor()),
      () => this.fechou.emit(),
    );
  }
}
