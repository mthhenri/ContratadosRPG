import { Component, computed, inject, signal } from "@angular/core";
import {
  AtributoEnum,
  CondicaoEnum,
  type GrauLesaoEnum,
  NumeroAgenteEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import {
  calcularDtInicialMorrendo,
  calcularDtMorrendo,
  GRAUS_LESAO,
  NOME_LESAO,
} from "@contratados-rpg/shared/motores/v5/estado";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { Escolha } from "../escolha/escolha.component";
import { NumeroDigitado } from "../numero-digitado/numero-digitado.component";
import { NumeroFicha } from "../numero-ficha/numero-ficha.component";

const SEM_LESAO = "";

/**
 * Vida em 0: entrar em Morrendo ou ficar Enlouquecido, a DT de cada teste e como sair. A DT fica na
 * ficha até o fim da cena, porque quem cai de novo continua de onde parou.
 */
@Component({
  selector: "app-morrendo",
  imports: [AvisoFicha, Botao, Escolha, NumeroDigitado, NumeroFicha],
  templateUrl: "./morrendo.component.html",
  styleUrl: "./morrendo.component.scss",
})
export class Morrendo {
  private readonly store = inject(FichaAgenteStore);

  protected readonly podeEditar = this.store.podeEditar;
  protected readonly lesao = signal<string>(SEM_LESAO);
  protected readonly opcoesLesao = [
    { valor: SEM_LESAO, rotulo: "Nenhuma" },
    ...GRAUS_LESAO.map((grau) => ({ valor: grau, rotulo: NOME_LESAO[grau] })),
  ];
  protected readonly DADOS = {
    numero: NumeroAgenteEnum.DADOS_TESTE, atributo: AtributoEnum.VIGOR,
  };
  protected readonly BONUS = {
    numero: NumeroAgenteEnum.VALOR_TESTE, atributo: AtributoEnum.VIGOR,
  };

  private readonly estado = computed(() => this.store.ficha()?.estado ?? null);
  private readonly condicao = computed(
    () => this.estado()?.condicoes.find(({ condicao }) => condicao === CondicaoEnum.MORRENDO),
  );
  protected readonly situacao = computed(() => {
    const estado = this.estado();
    const agente = this.store.agente();
    if (!estado || !agente) return null;
    if (this.condicao()) return "MORRENDO";
    const enlouquecido = estado.condicoes
      .some(({ condicao }) => condicao === CondicaoEnum.ENLOUQUECIDO);
    if (agente.vidaAtual <= 0 && !enlouquecido) return "ZERADA";
    return estado.dtMorrendo === null ? null : "FORA";
  });
  protected readonly acordado = computed(() => this.estado()?.acordado ?? false);
  protected readonly dt = computed(
    () => this.estado()?.dtMorrendo ?? calcularDtInicialMorrendo({}),
  );
  protected readonly dtAoCair = computed(() => calcularDtInicialMorrendo({
    lesao: (this.lesao() || null) as GrauLesaoEnum | null,
    proximaDt: this.estado()?.dtMorrendo ?? undefined,
  }));

  protected cair(): void {
    const valor = this.dtAoCair();
    this.store.mudar(
      this.por(CondicaoEnum.MORRENDO),
      { tipo: "DEFINIR", parte: "estado.dtMorrendo", valor },
      { tipo: "DEFINIR", parte: "estado.acordado", valor: false },
    );
    this.lesao.set(SEM_LESAO);
  }

  protected enlouquecer(): void {
    this.store.mudar(this.por(CondicaoEnum.ENLOUQUECIDO));
  }

  /** Passou no teste do turno: a DT sobe; com crítico, o agente também acorda. */
  protected passar(critico: boolean): void {
    this.mudarDt(calcularDtMorrendo(this.dt(), 2));
    if (critico) this.store.mudar({ tipo: "DEFINIR", parte: "estado.acordado", valor: true });
  }

  protected mudarDt(valor: number): void {
    this.store.mudar({ tipo: "DEFINIR", parte: "estado.dtMorrendo", valor });
  }

  protected estabilizar(): void {
    const condicao = this.condicao();
    if (!condicao) return;
    this.store.mudar(
      { tipo: "TIRAR", parte: "estado.condicoes", id: condicao.id },
      { tipo: "DEFINIR", parte: "estado.acordado", valor: false },
    );
  }

  protected encerrarCena(): void {
    this.store.mudar({ tipo: "DEFINIR", parte: "estado.dtMorrendo", valor: null });
  }

  private por(condicao: CondicaoEnum) {
    return {
      tipo: "POR", parte: "estado.condicoes", elemento: { id: crypto.randomUUID(), condicao },
    } as const;
  }
}
