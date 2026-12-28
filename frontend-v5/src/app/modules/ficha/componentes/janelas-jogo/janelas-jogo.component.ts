import {
  afterNextRender, Component, computed, type ElementRef, inject, Injector, viewChild,
} from "@angular/core";
import { ITENS } from "@contratados-rpg/shared/motores/v5/equipamento";
import { CONDICOES } from "@contratados-rpg/shared/motores/v5/estado";
import { HABILIDADES } from "@contratados-rpg/shared/motores/v5/habilidades";

import { Modal } from "../../../../shared/ui/modal/modal.component";
import { JogoAgente, type PedidoJogo } from "../../jogo-agente";
import { JanelaAtaque } from "../janela-ataque/janela-ataque.component";
import { JanelaCondicao } from "../janela-condicao/janela-condicao.component";
import { JanelaDescanso } from "../janela-descanso/janela-descanso.component";
import { JanelaEfeito } from "../janela-efeito/janela-efeito.component";
import { JanelaFormula } from "../janela-formula/janela-formula.component";
import { JanelaGolpe } from "../janela-golpe/janela-golpe.component";
import { JanelaHabilidade } from "../janela-habilidade/janela-habilidade.component";
import { JanelaIniciativa } from "../janela-iniciativa/janela-iniciativa.component";
import { JanelaItemCena } from "../janela-item-cena/janela-item-cena.component";
import { JanelaItem } from "../janela-item/janela-item.component";
import { JanelaMontar } from "../janela-montar/janela-montar.component";
import { JanelaResistir } from "../janela-resistir/janela-resistir.component";
import { JanelaTeste } from "../janela-teste/janela-teste.component";

/**
 * O lugar único das janelas de rolagem: quem rola pede por `JogoAgente`, e um pedido novo troca a
 * janela aberta por outra, do começo.
 */
@Component({
  selector: "app-janelas-jogo",
  imports: [
    JanelaAtaque, JanelaCondicao, JanelaDescanso, JanelaEfeito, JanelaFormula, JanelaGolpe,
    JanelaHabilidade, JanelaIniciativa, JanelaItem, JanelaItemCena, JanelaMontar,
    JanelaResistir, JanelaTeste, Modal,
  ],
  template: `
    <app-modal
      largura="min(92vw, 560px)"
      posicao="inferior"
      [titulo]="titulo()"
      [aberto]="pedidos().length > 0"
      (fechou)="jogo.fechar()"
    >
      <div #conteudo class="conteudo" tabindex="-1">
        @for (pedido of pedidos(); track pedido) {
          @switch (pedido.janela) {
            @case ("TESTE") {
              <app-janela-teste [pedido]="pedido" />
            }
            @case ("ATAQUE") {
              <app-janela-ataque [pedido]="pedido" />
            }
            @case ("GOLPE") {
              <app-janela-golpe />
            }
            @case ("INICIATIVA") {
              <app-janela-iniciativa />
            }
            @case ("CONDICAO") {
              <app-janela-condicao [codigo]="pedido.id" />
            }
            @case ("RESISTIR") {
              <app-janela-resistir />
            }
            @case ("FORMULA") {
              <app-janela-formula [pedido]="pedido" />
            }
            @case ("HABILIDADE") {
              <app-janela-habilidade [codigo]="pedido.codigo" />
            }
            @case ("ITEM") {
              <app-janela-item [pedido]="pedido" />
            }
            @case ("ITEM_NA_CENA") {
              <app-janela-item-cena [pedido]="pedido" />
            }
            @case ("MONTAR") {
              <app-janela-montar [pedido]="pedido" />
            }
            @case ("DESCANSO") {
              <app-janela-descanso />
            }
            @case ("EFEITO") {
              <app-janela-efeito />
            }
          }
        }
      </div>
    </app-modal>
  `,
  styles: `
    .conteudo:focus {
      outline: none;
    }
  `,
  host: { "(click)": "guardarFoco()" },
})
export class JanelasJogo {
  protected readonly jogo = inject(JogoAgente);
  private readonly injetor = inject(Injector);
  private readonly conteudo = viewChild<ElementRef<HTMLElement>>("conteudo");

  /** Uma lista de um só: trocar o pedido recria a janela, sem sobra da anterior. */
  protected readonly pedidos = computed<readonly PedidoJogo[]>(() => {
    const pedido = this.jogo.pedido();
    return pedido ? [pedido] : [];
  });
  protected readonly titulo = computed(() => {
    const pedido = this.jogo.pedido();
    switch (pedido?.janela) {
      case "TESTE": case "FORMULA": return pedido.titulo;
      case "ATAQUE": return pedido.simples ? "Ataque simples" : "Ataque";
      case "GOLPE": return "Recebi um golpe";
      case "INICIATIVA": return "Iniciativa";
      case "CONDICAO": return this.nomearCondicao(pedido.id);
      case "DESCANSO": return "Descanso";
      case "RESISTIR": return "Resistir a uma condição";
      case "HABILIDADE":
        return this.jogo.usaveis().find(({ codigo }) => codigo === pedido.codigo)?.nome ?? "";
      case "ITEM": return ITENS[pedido.item].nome;
      case "ITEM_NA_CENA":
        return pedido.habilidade ? HABILIDADES[pedido.habilidade].nome : "Até o fim da cena";
      case "MONTAR": return "Montar Explosivo";
      case "EFEITO": return "Efeito recebido";
      default: return "";
    }
  });

  /** O botão que rola some com o passo dele: o foco vai para o resultado, e não para a página. */
  protected guardarFoco(): void {
    afterNextRender(() => {
      if (document.activeElement === document.body) this.conteudo()?.nativeElement.focus();
    }, { injector: this.injetor });
  }

  private nomearCondicao(codigo: string): string {
    const sofrida = this.jogo.estado()?.condicoes.find(({ id }) => id === codigo);
    return sofrida ? CONDICOES[sofrida.condicao].nome : "Condição";
  }
}
