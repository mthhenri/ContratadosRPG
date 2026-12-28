import { Component, computed, input, output } from "@angular/core";
import type { EncontroRecuperadoDto } from "@contratados-rpg/shared/dtos/encontro";
import { CenaTipoEnum } from "@contratados-rpg/shared/enums";
import { escreverFormula } from "@contratados-rpg/shared/motores/v5/comum";
import type { CondicaoEnum } from "@contratados-rpg/shared/motores/v5/enums";

import { Icone } from "../../../../shared/icone/icone.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { nomearEncontro } from "../../../cena/rotulos-cena";
import type { PedidoAFicha } from "../../../ficha/combate-da-ficha";
import { AvisoFicha } from "../../../ficha/componentes/aviso-ficha/aviso-ficha.component";
import {
  acharDaVez, estaEmAndamento, listarDanosDoTurno, listarPosicoes, type DanoDoTurno,
} from "../../ler-combate";
import { TrilhaTurnos } from "../trilha-turnos/trilha-turnos.component";

const SEM_FICHAS: ReadonlySet<number> = new Set();

/**
 * A cena com Iniciativa para quem joga ou assiste: a ordem dos turnos e o que falta a pessoa fazer
 * agora. Tudo vem do combate gravado, e não do aviso: quem chega no meio vê o mesmo que os outros.
 */
@Component({
  selector: "app-combate-jogador",
  imports: [AvisoFicha, Botao, Cartao, Icone, TrilhaTurnos],
  templateUrl: "./combate-jogador.component.html",
  styleUrl: "./combate-jogador.component.scss",
})
export class CombateJogador {
  readonly combate = input.required<EncontroRecuperadoDto>();
  readonly tipo = input(CenaTipoEnum.COMBATE);
  /** As fichas de quem está olhando. Sem nenhuma, a pessoa só assiste. */
  readonly minhasFichas = input<ReadonlySet<number>>(SEM_FICHAS);
  /** O Mestre conferindo a visão de um jogador: nada aqui muda. */
  readonly soLeitura = input(false);
  readonly esperando = input(false);
  readonly passou = output<void>();
  readonly pediu = output<PedidoAFicha>();

  protected readonly escreverFormula = escreverFormula;
  private readonly posicoes = computed(() => listarPosicoes(this.combate(), this.minhasFichas()));
  private readonly meus = computed(() => this.posicoes().filter(({ ehMeu }) => ehMeu));

  protected readonly titulo = computed(() => nomearEncontro(this.tipo()));
  protected readonly andando = computed(() => estaEmAndamento(this.combate()));
  protected readonly daVez = computed(() => acharDaVez(this.combate())?.nome ?? "");
  protected readonly minhaVez = computed(() => this.meus().some(({ ehAVez }) => ehAVez));
  /** Quem pode levar um golpe agora: os meus, com o combate andando. */
  protected readonly alvos = computed(() => (this.andando() && !this.soLeitura()
    ? this.meus().map(({ combatente }) => combatente) : []));
  protected readonly danos = computed(() =>
    (this.minhaVez() ? listarDanosDoTurno(this.combate()) : []));
  /** O primeiro dos meus que ainda não rolou. */
  protected readonly semIniciativa = computed(() =>
    this.meus().find(({ combatente }) => combatente.iniciativa === null)?.combatente ?? null);
  protected readonly espera = computed(() => {
    const [meu] = this.meus();
    if (!meu) return "Você está assistindo a esta cena.";
    const { iniciativa } = meu.combatente;
    if (!this.andando()) return `Iniciativa ${iniciativa}. O Mestre começa quando todos rolarem.`;
    const { ordemRodada, turnoIndice } = this.combate();
    const faltam = Math.min(...this.meus().map(({ combatente }) => {
      const lugar = ordemRodada.findIndex(({ combatenteId }) => combatenteId === combatente.id);
      return lugar < 0 ? Infinity
        : (lugar - turnoIndice + ordemRodada.length) % ordemRodada.length;
    }));
    if (faltam === 1) return "A sua vez é a próxima.";
    return Number.isFinite(faltam) ? `A sua vez é daqui a ${faltam} turnos.` : "";
  });

  protected rolar(): void {
    const fichaId = this.semIniciativa()?.fichaId;
    if (fichaId) this.pediu.emit({ fichaId, janela: "INICIATIVA" });
  }

  protected receberDano(fichaId: number | null): void {
    if (fichaId) this.pediu.emit({ fichaId, janela: "GOLPE" });
  }

  protected cobrar({ combatente, condicao }: DanoDoTurno): void {
    this.pediu.emit({
      fichaId: combatente.fichaId!, janela: "CONDICAO",
      condicao: condicao.condicao as CondicaoEnum,
    });
  }
}
