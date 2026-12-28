import { Component, computed, input, output } from "@angular/core";

import { Icone } from "../../../../shared/icone/icone.component";
import { Tooltip } from "../../../../shared/tooltip/tooltip.directive";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";
import { Chip } from "../../../../shared/ui/chip/chip.component";
import { Esqueleto } from "../../../../shared/ui/esqueleto/esqueleto.component";
import {
  LeitorDocumento, type DocumentoLeitura,
} from "../../../documento/componentes/leitor-documento/leitor-documento.component";
import { criarTelaEstreita, TELA_DE_CELULAR } from "../../../ficha/tela-estreita";

/**
 * O documento que o Mestre está mostrando à mesa. Livre, só o Mestre vê o palco; no celular, onde
 * ele é uma aba, todos veem que está livre.
 */
@Component({
  selector: "app-palco",
  imports: [Botao, BotaoIcone, Chip, Esqueleto, Icone, LeitorDocumento, Tooltip],
  templateUrl: "./palco.component.html",
  styleUrl: "./palco.component.scss",
})
export class Palco {
  /** Há algo no palco, mesmo que o texto ou a imagem ainda não tenha chegado. */
  readonly ocupado = input.required<boolean>();
  readonly documento = input<DocumentoLeitura | null>(null);
  readonly falhou = input(false);
  readonly ehMestre = input(false);
  readonly podeTirar = input(false);
  readonly minimizavel = input(false);

  readonly tirou = output<void>();
  readonly minimizou = output<void>();
  readonly tentouDeNovo = output<void>();

  private readonly celular = criarTelaEstreita(TELA_DE_CELULAR);
  protected readonly aVista = computed(() => this.ocupado() || this.ehMestre() || this.celular());
}
