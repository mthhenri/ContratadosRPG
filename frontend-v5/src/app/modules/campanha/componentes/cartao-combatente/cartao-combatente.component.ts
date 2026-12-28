import { Component, computed, input, output } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { debounceTime, Subject } from "rxjs";

import { Icone, type IconeNome } from "../../../../shared/icone/icone.component";
import { Tooltip } from "../../../../shared/tooltip/tooltip.directive";
import { BarraRecurso } from "../../../../shared/ui/barra-recurso/barra-recurso.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";
import { Chip } from "../../../../shared/ui/chip/chip.component";
import { StepInput } from "../../../../shared/ui/stepper/step-input.component";
import { Retrato } from "../../../ficha/componentes/retrato/retrato.component";
import { descreverCondicao } from "../../descrever-condicao";
import { descreverCombatente, type Combatente } from "../../ler-combate";
import { descreverResistencias } from "../../resistencias-inimigo";

const ESPERA_DOS_PASSOS = 400;

/** Um combatente na mesa do Mestre. A Vida do avulso muda aqui; a do agente, na ficha dele. */
@Component({
  selector: "app-cartao-combatente",
  imports: [BarraRecurso, Botao, BotaoIcone, Chip, Icone, Retrato, StepInput, Tooltip],
  templateUrl: "./cartao-combatente.component.html",
  styleUrl: "./cartao-combatente.component.scss",
})
export class CartaoCombatente {
  readonly combatente = input.required<Combatente>();
  readonly ehAVez = input(false);
  readonly jaAgiu = input(false);

  readonly abriuFicha = output<void>();
  /** Quanto somar à Vida do avulso. */
  readonly mudouVida = output<number>();
  /** Levou um golpe: abre a janela do dano dele. */
  readonly recebeuDano = output<void>();
  /** Onde abrir o menu de ações. */
  readonly menu = output<DOMRect>();

  protected readonly descreverCondicao = descreverCondicao;
  protected readonly ehAvulso = computed(() => this.combatente().fichaId === null);
  protected readonly legenda = computed(() => descreverCombatente(this.combatente()));
  protected readonly reacoes = computed(() => {
    const { bloqueio, defesa, esquiva } = this.combatente();
    const todas: readonly { nome: string; icone: IconeNome; valor: number | null }[] = [
      { nome: "Defesa", icone: "defesa", valor: defesa },
      { nome: "Esquiva", icone: "reacao-esquiva", valor: esquiva },
      { nome: "Bloqueio", icone: "reacao-bloqueio", valor: bloqueio },
    ];
    return this.ehAvulso() ? [] : todas.filter(({ valor }) => valor !== null);
  });
  protected readonly resistencias = computed(() =>
    descreverResistencias(this.combatente().dadosAvulso?.resistencias));
  protected readonly estado = computed(() => {
    const { inconsciente, machucado, morrendo } = this.combatente();
    if (morrendo) return "Morrendo";
    if (inconsciente) return "Inconsciente";
    return machucado ? "Machucado" : null;
  });
  /** Morrendo e as outras do estado já têm o selo delas. */
  protected readonly condicoes = computed(() =>
    this.combatente().condicoes.filter(({ nome }) => nome !== this.estado()));

  /** Segurar o botão muda vários pontos: eles saem juntos, como uma mudança só. */
  protected readonly vidas = new Subject<number>();

  constructor() {
    this.vidas.pipe(debounceTime(ESPERA_DOS_PASSOS), takeUntilDestroyed()).subscribe((vida) => {
      const diferenca = vida - this.combatente().vidaAtual;
      if (diferenca !== 0) this.mudouVida.emit(diferenca);
    });
  }

  protected abrirMenu(evento: Event): void {
    this.menu.emit((evento.currentTarget as HTMLElement).getBoundingClientRect());
  }
}
