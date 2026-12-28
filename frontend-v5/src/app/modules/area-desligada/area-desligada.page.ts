import { ChangeDetectionStrategy, Component, input } from "@angular/core";

import { type IconeNome } from "../../shared/icone/icone.component";
import { Cartao } from "../../shared/ui/cartao/cartao.component";
import { EstadoVazio } from "../../shared/ui/estado-vazio/estado-vazio.component";

/**
 * Área que ainda não chegou ao site da 5.0.0 (m13-01). As telas que dependem das regras voltam uma
 * a uma; até lá, o endereço delas abre esta página, na mesma moldura do acervo de fichas vazio. Os
 * textos vêm do `data` da rota (`withComponentInputBinding`).
 */
@Component({
  selector: "app-area-desligada-page",
  imports: [Cartao, EstadoVazio],
  templateUrl: "./area-desligada.page.html",
  styleUrl: "./area-desligada.page.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AreaDesligadaPage {
  /** Nome da área, no título do cartão. */
  readonly titulo = input.required<string>();

  readonly icone = input.required<IconeNome>();

  /** Frase principal: o que ainda não chegou. */
  readonly mensagem = input.required<string>();

  /** Onde a pessoa encontra aquilo enquanto isso. */
  readonly apoio = input.required<string>();
}
