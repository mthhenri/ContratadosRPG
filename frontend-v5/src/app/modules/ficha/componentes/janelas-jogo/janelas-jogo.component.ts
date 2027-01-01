import {
  afterNextRender, Component, computed, type ElementRef, inject, Injector, viewChild,
} from "@angular/core";
import { ITENS } from "@contratados-rpg/shared/motores/v5/equipamento";
import { CONDICOES } from "@contratados-rpg/shared/motores/v5/estado";
import { HABILIDADES } from "@contratados-rpg/shared/motores/v5/habilidades";

import { Icone } from "../../../../shared/icone/icone.component";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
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
import { JanelaRecurso } from "../janela-recurso/janela-recurso.component";
import { JanelaResistir } from "../janela-resistir/janela-resistir.component";
import { JanelaTeste } from "../janela-teste/janela-teste.component";

const TITULO_RECURSO = { CURAR: "Curar", GASTAR: "Gastar Energia", GANHAR: "Ganhar Energia" };

/**
 * O lugar único das janelas de rolagem: quem rola pede por `JogoAgente`, e um pedido novo troca o
 * que está aberto, do começo. O que rola no toque sai num cartão no canto, sem tapar a ficha; o
 * resto abre numa janela.
 */
@Component({
  selector: "app-janelas-jogo",
  imports: [
    JanelaAtaque, JanelaCondicao, JanelaDescanso, JanelaEfeito, JanelaFormula, JanelaGolpe,
    JanelaHabilidade, JanelaIniciativa, JanelaItem, JanelaItemCena, JanelaMontar,
    JanelaRecurso, JanelaResistir, JanelaTeste, BotaoIcone, Cartao, Icone, Modal,
  ],
  template: `
    <app-modal
      largura="min(92vw, 560px)"
      posicao="inferior"
      [titulo]="titulo()"
      [aberto]="pedidos().length > 0 && !noCartao()"
      (fechou)="noCartao() || jogo.fechar()"
    >
      <div #conteudo class="conteudo" tabindex="-1">
        @for (pedido of noCartao() ? [] : pedidos(); track pedido) {
          @switch (pedido.janela) {
            @case ("TESTE") {
              <app-janela-teste [pedido]="pedido" />
            }
            @case ("ATAQUE") {
              <app-janela-ataque [pedido]="pedido" />
            }
            @case ("RECURSO") {
              <app-janela-recurso [acao]="pedido.acao" />
            }
            @case ("GOLPE") {
              <app-janela-golpe />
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
              <app-janela-descanso [inicial]="pedido.tipo" />
            }
            @case ("EFEITO") {
              <app-janela-efeito />
            }
          }
        }
      </div>
    </app-modal>
    @if (noCartao()) {
      <aside class="visor" animate.leave="visor--saindo" role="dialog" [attr.aria-label]="titulo()">
        <app-cartao>
          <button
            app-botao-icone
            tamanho="compacto"
            type="button"
            class="visor__fechar"
            aria-label="Fechar o resultado"
            (click)="jogo.fechar()"
          >
            <app-icone nome="fechar-painel" />
          </button>
          <div #conteudo class="conteudo" tabindex="-1">
            @for (pedido of pedidos(); track pedido) {
              @if (pedido.janela === "TESTE") {
                <app-janela-teste [pedido]="pedido" compacta />
              } @else if (pedido.janela === "ATAQUE") {
                <app-janela-ataque [pedido]="pedido" compacta />
              } @else if (pedido.janela === "INICIATIVA") {
                <app-janela-iniciativa />
              }
            }
          </div>
        </app-cartao>
      </aside>
    }
  `,
  styles: `
    .conteudo:focus {
      outline: none;
    }

    .visor {
      --pad-card: 14px;
      position: fixed;
      z-index: 60;
      right: 22px;
      bottom: 22px;
      width: 400px;
      max-width: calc(100vw - 20px);
      max-height: min(70dvh, 560px);
      overflow-y: auto;
      filter: drop-shadow(0 10px 24px rgb(0 0 0 / 45%));
      animation: visor-sobe 0.22s ease-out;
    }

    app-cartao {
      display: block;
    }

    /* O dado rolado vai até a borda, onde fica o X. */
    .visor app-janela-iniciativa {
      display: block;
      padding-right: 36px;
    }

    .visor__fechar {
      position: absolute;
      top: var(--space-8);
      right: var(--space-8);
      z-index: 1;
    }

    @keyframes visor-sobe {
      from {
        opacity: 0;
        translate: 0 12px;
      }
    }

    // Sai pelo mesmo caminho por onde entrou, sem segurar o clique no que está atrás.
    .visor--saindo {
      animation: visor-desce 0.18s ease-in forwards;
      pointer-events: none;
    }

    @keyframes visor-desce {
      to {
        opacity: 0;
        translate: 0 12px;
      }
    }

    // No celular, encostado nas bordas e acima da barra de baixo.
    @media (max-width: 767px) {
      .visor {
        right: 10px;
        left: 10px;
        width: auto;
        bottom: calc(var(--altura-barra-celular) + 10px);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .visor,
      .visor--saindo {
        animation: none;
      }
    }
  `,
  host: {
    "(click)": "guardarFoco()",
    "(document:keydown.escape)": "aoEscapar()",
  },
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
  /**
   * O Escape fecha o resultado no canto. Nada devolve: um `false` aqui cancelaria a tecla, e as
   * outras janelas da ficha deixariam de fechar com ela.
   */
  protected aoEscapar(): void {
    if (this.noCartao()) this.jogo.fechar();
  }

  /** O que rolou no próprio toque não tapa a ficha. */
  protected readonly noCartao = computed(() => {
    const pedido = this.jogo.pedido();
    if (pedido?.janela === "INICIATIVA") return true;
    return (pedido?.janela === "TESTE" || pedido?.janela === "ATAQUE") && Boolean(pedido.direto);
  });
  protected readonly titulo = computed(() => {
    const pedido = this.jogo.pedido();
    switch (pedido?.janela) {
      case "TESTE": case "FORMULA": return pedido.titulo;
      case "ATAQUE": return pedido.simples ? "Ataque simples" : "Ataque";
      case "GOLPE": return "Levei dano";
      case "RECURSO": return TITULO_RECURSO[pedido.acao];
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
