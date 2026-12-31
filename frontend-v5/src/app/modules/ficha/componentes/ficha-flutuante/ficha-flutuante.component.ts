import { Component, computed, input, output, signal, viewChild } from "@angular/core";

import { Icone } from "../../../../shared/icone/icone.component";
import { Tooltip } from "../../../../shared/tooltip/tooltip.directive";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";
import {
  PainelFlutuante,
} from "../../../../shared/ui/painel-flutuante/painel-flutuante.component";
import { criarTelaEstreita, TELA_DE_CELULAR } from "../../tela-estreita";
import { FichaNaMesa } from "../ficha-na-mesa/ficha-na-mesa.component";

const TAMANHO = { largura: 1100, altura: 640 };
const MINIMO = { largura: 380, altura: 420 };
/** Com menos que isto, a ficha tem uma coluna só. */
const DUAS_COLUNAS = 860;
/** Fora da coluna de ações, e em cascata com o Caderno e a Biblioteca. */
const POSICAO = { x: 240, y: 72 };
const MARGEM = 8;

/** Uma ficha da campanha numa janela que se arrasta, para não sair da campanha. */
@Component({
  selector: "app-ficha-flutuante",
  imports: [BotaoIcone, FichaNaMesa, Icone, PainelFlutuante, Tooltip],
  template: `
    <app-painel-flutuante
      #painel="appPainelFlutuante"
      id="ficha-flutuante"
      kicker="Ficha"
      [titulo]="nome()"
      [aberto]="true"
      [mobile]="celular()"
      [maximizada]="maximizada()"
      [largura]="celular() ? null : medidas().largura"
      [altura]="celular() ? null : medidas().altura"
      [posicaoInicial]="posicao"
      [pisoX]="220"
      [ignorarMinimizadoPersistido]="true"
      (fechar)="fechou.emit()"
    >
      <ng-container painelAcoesExtras>
        @if (!celular()) {
          <button
            app-botao-icone
            type="button"
            [attr.aria-label]="maximizada() ? 'Restaurar o tamanho da ficha' : 'Maximizar a ficha'"
            [appTooltip]="maximizada() ? 'Restaurar tamanho' : 'Maximizar'"
            (pointerdown)="$event.stopPropagation()"
            (click)="alternarMaximizada()"
          >
            <app-icone [nome]="maximizada() ? 'janela-restaurar' : 'janela-maximizar'" />
          </button>
        }
      </ng-container>
      <div class="ficha-flutuante">
        <!-- Outra ficha na mesma janela começa do zero, sem a aba nem as rolagens da anterior. -->
        @for (aberta of [id()]; track aberta) {
          <app-ficha-na-mesa
            [id]="aberta"
            [campanhaId]="campanhaId()"
            [comNome]="false"
            [soLeitura]="soLeitura()"
            [umaColuna]="celular() || medidas().largura < duasColunas"
            (abriu)="nome.set($event)"
          />
        }
      </div>
      @if (!celular() && !maximizada()) {
        <span
          painelRedimensionar
          class="ficha-flutuante__redimensionar"
          aria-hidden="true"
          (pointerdown)="puxar($event)"
        ></span>
      }
    </app-painel-flutuante>
  `,
  styleUrl: "./ficha-flutuante.component.scss",
  host: {
    "(window:pointermove)": "arrastar($event)",
    "(window:pointerup)": "soltar()",
    "(window:pointercancel)": "soltar()",
    "(window:resize)": "janela.set(medirJanela())",
  },
})
export class FichaFlutuante {
  readonly id = input.required<number>();
  readonly campanhaId = input.required<number>();
  /** Na prévia de um jogador, o Mestre só lê a ficha. */
  readonly soLeitura = input(false);
  readonly fechou = output<void>();

  protected readonly posicao = POSICAO;
  protected readonly duasColunas = DUAS_COLUNAS;
  protected readonly nome = signal("Agente");
  protected readonly celular = criarTelaEstreita(TELA_DE_CELULAR);
  protected readonly maximizada = signal(false);
  protected readonly janela = signal(medirJanela());
  private readonly escolhido = signal(TAMANHO);
  private readonly painel = viewChild.required(PainelFlutuante);

  /** O tamanho escolhido, até onde a janela do navegador deixa. */
  protected readonly medidas = computed(() => {
    const janela = this.janela();
    if (this.maximizada()) return janela;
    const caber = (medida: "largura" | "altura", ocupado: number) =>
      Math.max(MINIMO[medida], Math.min(this.escolhido()[medida], janela[medida] - ocupado));
    return {
      largura: caber("largura", POSICAO.x + MARGEM), altura: caber("altura", POSICAO.y + MARGEM),
    };
  });

  private antes = POSICAO;
  private puxada: { readonly x: number; readonly y: number; readonly de: typeof TAMANHO } | null =
    null;

  protected readonly medirJanela = medirJanela;

  /** Traz a janela de volta, se estava minimizada ou atrás de outra. */
  mostrar(): void {
    this.painel().restaurar();
  }

  protected alternarMaximizada(): void {
    const painel = this.painel();
    if (this.maximizada()) {
      painel.moverPara(this.antes);
    } else {
      this.antes = painel.obterPosicaoAtual();
      painel.moverPara({ x: 0, y: 0 }, { persistir: false });
    }
    this.maximizada.update((maximizada) => !maximizada);
  }

  protected puxar(evento: PointerEvent): void {
    if (evento.button !== 0) return;
    evento.preventDefault();
    this.puxada = { x: evento.clientX, y: evento.clientY, de: this.medidas() };
  }

  protected arrastar({ clientX, clientY }: PointerEvent): void {
    if (!this.puxada) return;
    const { x, y, de } = this.puxada;
    this.escolhido.set({
      largura: Math.max(MINIMO.largura, de.largura + clientX - x),
      altura: Math.max(MINIMO.altura, de.altura + clientY - y),
    });
  }

  protected soltar(): void {
    this.puxada = null;
  }
}

function medirJanela(): typeof TAMANHO {
  return { largura: window.innerWidth, altura: window.innerHeight };
}
