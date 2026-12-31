import {
  Component, computed, DestroyRef, effect, ElementRef, inject, input, numberAttribute, signal,
  viewChild,
} from "@angular/core";
import { Router, RouterLink } from "@angular/router";

import { TopbarContextoService } from "../../../../core/services/topbar-contexto.service";
import { Icone } from "../../../../shared/icone/icone.component";
import { Tooltip } from "../../../../shared/tooltip/tooltip.directive";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";
import { ColunaAcoes } from "../../../../shared/ui/coluna-acoes/coluna-acoes.component";
import { ColunaAcoesItem } from "../../../../shared/ui/coluna-acoes/coluna-acoes-item.component";
import { ColunaAcoesRegiao } from "../../../../shared/ui/coluna-acoes/coluna-acoes-regiao.component";
import { Esqueleto } from "../../../../shared/ui/esqueleto/esqueleto.component";
import { EstadoVazio } from "../../../../shared/ui/estado-vazio/estado-vazio.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { AcoesFichaService } from "../../acoes-ficha.service";
import { FaixaCopia } from "../../componentes/faixa-copia/faixa-copia.component";
import { FichaOriginal } from "../../componentes/ficha-original/ficha-original.component";
import { HistoricoFicha } from "../../componentes/historico-ficha/historico-ficha.component";
import { PartesFicha } from "../../componentes/partes-ficha/partes-ficha.component";
import {
  SituacaoFicha,
} from "../../componentes/situacao-ficha/situacao-ficha.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { OriginalAgente } from "../../original-agente";
import { PROVEDORES_FICHA } from "../../provedores-ficha";
import { criarTelaEstreita, TELA_DE_NOTEBOOK } from "../../tela-estreita";

/** A ficha de um agente 5.0.0. A página só arruma as partes: cada uma lê e muda a ficha sozinha. */
@Component({
  selector: "app-agente-page",
  imports: [
    Botao, BotaoIcone, ColunaAcoes, ColunaAcoesItem, ColunaAcoesRegiao, Esqueleto, EstadoVazio,
    FaixaCopia, FichaOriginal, HistoricoFicha, Icone, Modal, PartesFicha, RouterLink, SituacaoFicha,
    Tooltip,
  ],
  providers: [...PROVEDORES_FICHA, OriginalAgente],
  templateUrl: "./agente.page.html",
  styleUrl: "./agente.page.scss",
})
export class AgentePage {
  private readonly store = inject(FichaAgenteStore);
  private readonly acoes = inject(AcoesFichaService);
  private readonly router = inject(Router);

  readonly id = input.required({ transform: numberAttribute });
  /** A campanha de onde a ficha foi aberta (`?campanha=`). */
  readonly campanha = input<string>();
  protected readonly voltar = computed(() => (Number(this.campanha())
    ? { rota: ["/campanhas", Number(this.campanha())], rotulo: "Voltar à campanha" }
    : { rota: ["/fichas"], rotulo: "Voltar às fichas" }));

  protected readonly ficha = this.store.ficha;
  protected readonly podeEditar = this.store.podeEditar;
  protected readonly falha = this.store.falha;
  protected readonly historicoAberto = signal(false);

  /** Uma cópia tem a ficha da 4.1.4 à mão: ao lado quando cabe, numa folha quando não. */
  protected readonly copia = computed(() => Boolean(this.store.aberta()?.copiaDe));
  protected readonly semLateral = criarTelaEstreita();
  private readonly notebook = criarTelaEstreita(TELA_DE_NOTEBOOK);
  private readonly lateralAberta = signal(true);
  protected readonly folhaAberta = signal(false);
  protected readonly comLateral = computed(() =>
    this.copia() && this.podeEditar() && !this.semLateral() && this.lateralAberta());
  protected readonly originalAberta = computed(() =>
    (this.semLateral() ? this.folhaAberta() : this.lateralAberta()));
  private readonly botaoOriginal = viewChild("botaoOriginal", {
    read: ElementRef<HTMLElement>,
  });

  /** Sem lugar para duas colunas, a da esquerda vira a primeira aba. */
  protected readonly estreita = computed(() =>
    this.semLateral() || (this.comLateral() && this.notebook()));
  protected readonly partes = viewChild(PartesFicha);

  constructor() {
    const topbar = inject(TopbarContextoService);
    effect(() => void this.store.abrir(this.id()));
    effect(() => topbar.definirFicha(this.ficha()?.nome ?? null));
    inject(DestroyRef).onDestroy(() => topbar.limpar());
  }

  /** A aba fica onde está, mesmo quando o painel muda quantas colunas cabem. */
  protected alternarOriginal(): void {
    if (this.semLateral()) {
      this.folhaAberta.set(true);
      return;
    }
    this.partes()?.fixarAba();
    this.lateralAberta.update((aberta) => !aberta);
  }

  protected fecharLateral(): void {
    this.alternarOriginal();
    this.botaoOriginal()?.nativeElement.focus();
  }

  protected tentarDeNovo(): void {
    void this.store.abrir(this.id());
  }

  protected async duplicar(): Promise<void> {
    const nova = await this.acoes.duplicar(this.id(), this.ficha()?.nome ?? "");
    if (nova !== null) void this.router.navigate(["/fichas", nova]);
  }

  protected async excluir(): Promise<void> {
    if (await this.acoes.excluir(this.id(), this.ficha()?.nome ?? "")) {
      void this.router.navigate(this.voltar().rota);
    }
  }
}
