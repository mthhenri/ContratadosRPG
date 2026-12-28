import {
  Component, computed, inject, input, linkedSignal, output, signal,
} from "@angular/core";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { ContaDano } from "../../../ficha/componentes/conta-dano/conta-dano.component";
import { Marcas } from "../../../ficha/componentes/marcas/marcas.component";
import {
  GOLPE_NOVO, lerPartesGolpe, PartesGolpe, somarGolpe,
} from "../../../ficha/componentes/partes-golpe/partes-golpe.component";
import { Passo } from "../../../ficha/componentes/passo/passo.component";
import { CombateDaCampanha } from "../../combate-da-campanha";
import { CombateService } from "../../combate.service";
import type { Combatente } from "../../ler-combate";
import {
  calcularDanoNoInimigo, listarCamposResistencia, SEM_RESISTENCIAS,
} from "../../resistencias-inimigo";
import { PassosResistencia } from "../passos-resistencia/passos-resistencia.component";

/** O golpe que um inimigo levou: o dano dito na mesa, o que ele resiste e o que passa. */
@Component({
  selector: "app-janela-dano-inimigo",
  imports: [Botao, ContaDano, Marcas, Modal, PartesGolpe, Passo, PassosResistencia],
  templateUrl: "./janela-dano-inimigo.component.html",
  styleUrl: "../../../ficha/componentes/formulario-ficha.scss",
})
export class JanelaDanoInimigo {
  private readonly servico = inject(CombateService);
  private readonly estado = inject(CombateDaCampanha);

  readonly combatente = input.required<Combatente>();
  readonly fechou = output<void>();

  protected readonly emOperacao = this.estado.emOperacao;
  protected readonly partes = signal(GOLPE_NOVO);
  protected readonly metade = signal(false);
  protected readonly ignorada = signal(0);
  /** O que se muda aqui vale só neste golpe. */
  protected readonly resistencias = linkedSignal({
    source: () => this.combatente().id,
    computation: () => this.combatente().dadosAvulso?.resistencias ?? SEM_RESISTENCIAS,
  });

  protected readonly campos = computed(() => listarCamposResistencia([...new Set(
    lerPartesGolpe(this.partes()).flatMap(({ tipo }) => tipo ?? []),
  )]));
  protected readonly opcoes = computed(() => [
    { codigo: "METADE", rotulo: "Metade do dano", ligado: this.metade() },
  ]);
  protected readonly bruto = computed(() => somarGolpe(this.partes()));
  protected readonly recebido = computed(() => calcularDanoNoInimigo(this.resistencias(), {
    partes: lerPartesGolpe(this.partes()), metades: Number(this.metade()),
    resistenciaIgnorada: this.ignorada(),
  }));
  protected readonly previa = computed(() => {
    const [bruto, passa] = [this.bruto(), this.recebido().total];
    if (bruto === 0) return "";
    const { vidaAtual } = this.combatente();
    return `${passa === 1 ? "Passa" : "Passam"} ${passa} de ${bruto}. `
      + (passa >= vidaAtual ? "A Vida chega a 0." : `A Vida fica em ${vidaAtual - passa}.`);
  });

  protected readonly rotulo = computed(() => {
    const { total } = this.recebido();
    return this.bruto() > 0 && total === 0 ? "Não passou nada" : `Tirar ${total} de Vida`;
  });

  protected levar(): void {
    const { total } = this.recebido();
    if (total === 0) {
      this.fechou.emit();
      return;
    }
    this.estado.mudar(
      () => this.servico.ajustarVida(this.combatente().id, { delta: -total, origemTexto: null }),
      () => this.fechou.emit(),
    );
  }
}
