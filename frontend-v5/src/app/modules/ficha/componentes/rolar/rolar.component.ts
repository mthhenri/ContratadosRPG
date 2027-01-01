import { Component, inject, signal } from "@angular/core";

import { Icone } from "../../../../shared/icone/icone.component";
import { Tooltip } from "../../../../shared/tooltip/tooltip.directive";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";
import { Campo } from "../../../../shared/ui/campo/campo.component";
import { GuiaFormula } from "../../../../shared/montador-rolagem/guia-formula.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { Segmentado } from "../../../../shared/ui/segmentado/segmentado.component";
import { SegmentadoItem } from "../../../../shared/ui/segmentado/segmentado-item.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { JogoAgente } from "../../jogo-agente";
import { somarDado, somarFixo } from "../../rolagem-livre";
import { DadosRolados } from "../dados-rolados/dados-rolados.component";

const FACES = [4, 6, 8, 10, 12, 20];

/** Rolar qualquer coisa: a fórmula escrita ou montada tocando nos dados. */
@Component({
  selector: "app-rolar",
  imports: [
    Botao, BotaoIcone, Campo, Cartao, DadosRolados, GuiaFormula, Icone, Segmentado, SegmentadoItem,
    Tooltip,
  ],
  templateUrl: "./rolar.component.html",
  styleUrl: "./rolar.component.scss",
})
export class Rolar {
  protected readonly jogo = inject(JogoAgente);
  protected readonly podeRolar = inject(FichaAgenteStore).podeEditar;
  protected readonly FACES = FACES;
  protected readonly guia = signal(false);

  protected escrever(evento: Event): void {
    this.jogo.alterarFormula((evento.target as HTMLInputElement).value);
  }

  protected tocar(faces: number): void {
    this.jogo.alterarFormula(somarDado(this.jogo.formula(), faces));
  }

  protected somar(passo: number): void {
    this.jogo.alterarFormula(somarFixo(this.jogo.formula(), passo));
  }
}
