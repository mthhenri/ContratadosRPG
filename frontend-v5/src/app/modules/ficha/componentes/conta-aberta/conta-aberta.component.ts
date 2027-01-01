import { DatePipe } from "@angular/common";
import { Component, computed, effect, inject, signal, untracked } from "@angular/core";
import {
  escreverFormula, ORIGEM_AJUSTE, type ParcelaDto,
} from "@contratados-rpg/shared/motores/v5/comum";
import { NumeroAgenteEnum } from "@contratados-rpg/shared/motores/v5/enums";
import {
  nomearNumero,
  NUMEROS_AJUSTAVEIS,
  obterContaNumero,
} from "@contratados-rpg/shared/motores/v5/ficha";
import {
  montarIdAjuste,
  type AgenteAjusteDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Campo } from "../../../../shared/ui/campo/campo.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { StepInput } from "../../../../shared/ui/stepper/step-input.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { MarcasHabilidade } from "../../marcas-habilidade";
import { formatarComSinal, formatarNumero } from "../../formatar-numero";
import { montarBarra } from "./barra-conta";
import { ContasAbertasService } from "./contas-abertas.service";
import { explicarResistencia } from "./explicacao-resistencia.dados";

const COR: Partial<Record<NumeroAgenteEnum, "vida" | "energia">> = {
  [NumeroAgenteEnum.VIDA_MAXIMA]: "vida",
  [NumeroAgenteEnum.ENERGIA_MAXIMA]: "energia",
  [NumeroAgenteEnum.LIMITE_GASTO]: "energia",
};
/** Quantos tons a barra alterna antes de repetir. */
const TONS = 4;

/**
 * A conta de um número da ficha: de onde veio cada parte e, nos números que aceitam, o ajuste na
 * mão (m13-07). Lê a ficha viva: se ela muda, por esta pessoa ou por outra, a conta aberta muda.
 */
@Component({
  selector: "app-conta-aberta",
  imports: [Botao, Campo, DatePipe, Modal, StepInput],
  templateUrl: "./conta-aberta.component.html",
  styleUrl: "./conta-aberta.component.scss",
})
export class ContaAberta {
  private readonly store = inject(FichaAgenteStore);
  private readonly contas = inject(ContasAbertasService);
  private readonly marcas = inject(MarcasHabilidade, { optional: true });

  /** O que a pessoa digitou e ainda não salvou. Sem isso, os campos seguem a ficha. */
  private readonly totalDigitado = signal<number | null>(null);
  private readonly motivoDigitado = signal<string | null>(null);

  private readonly alvo = computed(() => {
    const aberta = this.contas.aberta();
    return aberta && "numero" in aberta ? aberta : null;
  });

  private readonly conta = computed(() => {
    const aberta = this.contas.aberta();
    if (!aberta) return null;
    if ("conta" in aberta) return "total" in aberta.conta ? aberta.conta : null;
    const agente = this.store.agente();
    return agente && obterContaNumero(agente, aberta);
  });

  /** A conta de um dano ou de uma cura, em dados: não tem barra nem ajuste. */
  protected readonly formula = computed(() => {
    const aberta = this.contas.aberta();
    if (!aberta || !("conta" in aberta) || "total" in aberta.conta) return null;
    return {
      titulo: aberta.titulo,
      total: escreverFormula(aberta.conta),
      linhas: aberta.conta.parcelas.map((parcela, indice) => ({
        origem: parcela.origem, texto: escreverFormula(parcela), tom: indice % TONS,
      })),
    };
  });

  protected readonly ajuste = computed(() => {
    const alvo = this.alvo();
    if (!alvo) return null;
    const id = montarIdAjuste(alvo);
    return this.store.ficha()?.ajustes.find((ajuste) => ajuste.id === id) ?? null;
  });

  protected readonly explicacao = computed(() => {
    const alvo = this.alvo();
    if (!alvo) return "";
    return alvo.numero === NumeroAgenteEnum.LIMITE_GASTO
      ? this.explicarTurno() : explicarResistencia(alvo);
  });

  protected readonly podeAjustar = computed(() => {
    const alvo = this.alvo();
    return !!alvo && this.store.podeEditar() && NUMEROS_AJUSTAVEIS.includes(alvo.numero);
  });

  protected readonly vista = computed(() => {
    const aberta = this.contas.aberta();
    const conta = this.conta();
    if (!aberta || !conta) return null;
    const { parcelas, total } = conta;
    /** O ajuste deste número é sempre a última parte, e tem linha própria. */
    const temAjuste = !!this.ajuste() && parcelas.at(-1)?.origem === ORIGEM_AJUSTE;
    const daRegra = temAjuste ? parcelas.slice(0, -1) : parcelas;
    const diferenca = total - daRegra.reduce((soma, { valor }) => soma + valor, 0);
    return {
      titulo: "titulo" in aberta ? aberta.titulo : nomearNumero(aberta),
      rotuloTotal: "titulo" in aberta ? "Total" : "Total na ficha",
      cor: "numero" in aberta ? (COR[aberta.numero] ?? "neutra") : "neutra",
      linhas: daRegra.map((parcela, indice) => ({
        ...parcela,
        texto: this.escrever(parcela, indice),
        tom: indice % TONS,
      })),
      barra: montarBarra(parcelas).map((pedaco) => ({
        ...pedaco,
        tom: pedaco.parcela % TONS,
        ajuste: temAjuste && pedaco.parcela === parcelas.length - 1,
      })),
      regra: total - diferenca,
      diferenca: temAjuste ? diferenca : 0,
      total,
    };
  });

  protected readonly totalDesejado = computed(
    () => this.totalDigitado() ?? this.vista()?.total ?? 0,
  );
  protected readonly motivo = computed(() => this.motivoDigitado() ?? this.ajuste()?.motivo ?? "");
  /** A diferença sai do número da regra de agora, mesmo que ele mude com a janela aberta. */
  protected readonly novaDiferenca = computed(() => {
    const vista = this.vista();
    return vista ? Math.round((this.totalDesejado() - vista.regra) * 100) / 100 : 0;
  });
  protected readonly mudou = computed(() => {
    const ajuste = this.ajuste();
    if (this.novaDiferenca() !== (ajuste?.diferenca ?? 0)) return true;
    return !!ajuste && this.motivo().trim() !== (ajuste.motivo ?? "");
  });

  protected readonly formatarNumero = formatarNumero;
  protected readonly formatarComSinal = formatarComSinal;

  constructor() {
    effect(() => {
      this.contas.aberta();
      untracked(() => this.esquecerDigitado());
    });
  }

  protected digitarTotal(valor: number): void {
    this.totalDigitado.set(valor);
  }

  protected digitarMotivo(evento: Event): void {
    this.motivoDigitado.set((evento.target as HTMLInputElement).value);
  }

  protected salvar(evento: Event): void {
    evento.preventDefault();
    const alvo = this.alvo();
    if (!alvo || !this.podeAjustar() || !this.mudou()) return;
    const diferenca = this.novaDiferenca();
    if (diferenca === 0) {
      this.zerar();
      return;
    }
    const motivo = this.motivo().trim();
    const novo: AgenteAjusteDto = {
      id: montarIdAjuste(alvo), ...alvo, diferenca, ...(motivo && { motivo }),
    };
    this.store.mudar({ tipo: "POR", parte: "ajustes", elemento: novo });
    this.esquecerDigitado();
  }

  protected zerar(): void {
    const ajuste = this.ajuste();
    if (ajuste) this.store.mudar({ tipo: "TIRAR", parte: "ajustes", id: ajuste.id });
    this.esquecerDigitado();
  }

  protected fechar(): void {
    this.contas.fechar();
  }

  private explicarTurno(): string {
    const gasto = this.store.ficha()?.estado.gastoTurno ?? 0;
    const marcado = this.marcas?.total() ?? 0;
    return `É o máximo de Energia que dá para gastar num turno. Neste, você já gastou ${gasto}`
      + `${marcado > 0 ? ` e marcou ${marcado}` : ""}. Abaixo, como o limite é calculado.`;
  }

  private escrever({ valor }: ParcelaDto, indice: number): string {
    return indice === 0 ? formatarNumero(valor) : formatarComSinal(valor);
  }

  private esquecerDigitado(): void {
    this.totalDigitado.set(null);
    this.motivoDigitado.set(null);
  }
}
