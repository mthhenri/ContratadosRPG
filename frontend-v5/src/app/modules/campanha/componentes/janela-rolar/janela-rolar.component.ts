import { Component, computed, inject, input, output, signal } from "@angular/core";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import type { RolagemRegistrarDto } from "@contratados-rpg/shared/dtos/rolagem";
import { RolagemVisibilidadeEnum } from "@contratados-rpg/shared/enums";
import { escreverFormula } from "@contratados-rpg/shared/motores/v5/comum";
import {
  rolarFormula, rolarTeste, type FormulaRoladaDto, type TesteRoladoDto,
} from "@contratados-rpg/shared/motores/v5/rolagem";

import { Icone } from "../../../../shared/icone/icone.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Campo } from "../../../../shared/ui/campo/campo.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import {
  DadosRolados, listarDadosTeste, type DadoNaMesa,
} from "../../../ficha/componentes/dados-rolados/dados-rolados.component";
import { Escolha } from "../../../ficha/componentes/escolha/escolha.component";
import { Passo } from "../../../ficha/componentes/passo/passo.component";
import { guardarFormula, guardarTeste } from "../../../ficha/resultado-guardado";
import { RolagemService } from "../../../ficha/rolagem.service";
import type { Combatente } from "../../ler-combate";

const TESTE = "TESTE";
const FACES = [3, 4, 6, 8, 10, 12, 20, 100];

interface Rolada {
  readonly dados: readonly DadoNaMesa[];
  readonly fixo: number;
  readonly total: number;
  readonly critico: boolean;
}

/** Dados do Mestre, por ele ou por um inimigo do combate: um teste, em que vale um D20, ou dados que se somam. */
@Component({
  selector: "app-janela-rolar",
  imports: [Botao, Campo, DadosRolados, Escolha, Icone, Modal, Passo, ReactiveFormsModule],
  templateUrl: "./janela-rolar.component.html",
  styleUrl: "../../../ficha/componentes/formulario-ficha.scss",
})
export class JanelaRolar {
  private readonly servico = inject(RolagemService);

  readonly campanhaId = input.required<number>();
  /** Por quem rolar. `null` é o próprio Mestre. */
  readonly combatente = input<Combatente | null>(null);
  readonly fechou = output<void>();

  protected readonly nome = new FormControl("", { nonNullable: true });
  protected readonly opcoes = [
    { valor: TESTE, rotulo: "Teste: vale um D20" },
    ...FACES.map((faces) => ({ valor: String(faces), rotulo: `Somar D${faces}` })),
  ];
  protected readonly escolha = signal(TESTE);
  protected readonly quantidade = signal(1);
  protected readonly fixo = signal(0);
  protected readonly privada = signal(false);
  protected readonly rolada = signal<Rolada | null>(null);
  protected readonly semHistorico = signal(false);
  protected readonly titulo = computed(() => {
    const combatente = this.combatente();
    return combatente ? `Rolar por ${combatente.nome}` : "Rolar dados";
  });
  protected readonly ehTeste = computed(() => this.escolha() === TESTE);
  /** Um teste com 0 dados ou menos ainda se rola: valem dois, e o pior deles. */
  protected readonly minimo = computed(() => (this.ehTeste() ? -9 : 1));

  protected escolher(valor: string): void {
    this.escolha.set(valor);
    this.quantidade.update((quantidade) => Math.max(this.minimo(), quantidade));
  }

  protected rolar(): void {
    if (this.ehTeste()) this.rolarTeste();
    else this.rolarSoma();
  }

  private rolarTeste(): void {
    const teste: TesteRoladoDto = rolarTeste({
      dados: this.quantidade(), valorFixo: this.fixo(),
    });
    this.rolada.set({
      dados: listarDadosTeste(teste), fixo: teste.valorFixo + (teste.critico ? 2 : 0),
      total: teste.total, critico: teste.critico,
    });
    this.guardar(
      "Teste", `${teste.rolados.length}D20 (${teste.rolados.join(", ")})`, guardarTeste(teste),
    );
  }

  private rolarSoma(): void {
    const formula = {
      dados: [{ quantidade: this.quantidade(), faces: Number(this.escolha()) }], fixo: this.fixo(),
    };
    const rolada: FormulaRoladaDto = rolarFormula({ formula });
    this.rolada.set({
      dados: rolada.dados, fixo: rolada.fixo, total: rolada.total, critico: false,
    });
    this.guardar("Rolagem", escreverFormula(formula), guardarFormula(rolada));
  }

  private guardar(
    padrao: string, formula: string, resultado: ReturnType<typeof guardarTeste>,
  ): void {
    this.semHistorico.set(false);
    const combatente = this.combatente();
    const rolagem: RolagemRegistrarDto = {
      rotulo: this.nome.value.trim() || padrao, formula, resultado,
      visibilidade: this.privada()
        ? RolagemVisibilidadeEnum.PRIVADA : RolagemVisibilidadeEnum.PUBLICA,
    };
    (combatente
      ? this.servico.registrarAvulso(combatente.encontroId, combatente.id, rolagem)
      : this.servico.registrarAvulsaDaCampanha(this.campanhaId(), rolagem)
    ).subscribe({ error: () => this.semHistorico.set(true) });
  }
}
