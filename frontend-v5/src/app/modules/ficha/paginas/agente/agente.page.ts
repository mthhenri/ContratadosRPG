import {
  Component, computed, DestroyRef, effect, inject, input, numberAttribute, signal, viewChild,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { Router, RouterLink } from "@angular/router";

import { type AcaoFicha, TopbarContextoService } from "../../../../core/services/topbar-contexto.service";
import { Icone } from "../../../../shared/icone/icone.component";
import { Tooltip } from "../../../../shared/tooltip/tooltip.directive";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";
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
    Botao, BotaoIcone, Esqueleto, EstadoVazio,
    FaixaCopia, FichaOriginal, HistoricoFicha, Icone, Modal, NgTemplateOutlet, PartesFicha,
    RouterLink, SituacaoFicha, Tooltip,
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
  /** A aba aberta (`?aba=`), para o F5 voltar ao mesmo lugar. */
  readonly aba = input<string>();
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
  /** No celular o voltar e o "Salvo" ficam no alto; no computador, na linha das abas. */
  protected readonly celular = criarTelaEstreita("(max-width: 640px)");
  private readonly notebook = criarTelaEstreita(TELA_DE_NOTEBOOK);
  private readonly lateralAberta = signal(true);
  protected readonly folhaAberta = signal(false);
  protected readonly comLateral = computed(() =>
    this.copia() && this.podeEditar() && !this.semLateral() && this.lateralAberta());
  /** Ao lado da ficha da 4.1.4 no notebook, a ficha fica em uma coluna. */
  protected readonly estreita = computed(() =>
    this.semLateral() || (this.comLateral() && this.notebook()));
  protected readonly partes = viewChild(PartesFicha);

  constructor() {
    const topbar = inject(TopbarContextoService);
    effect(() => void this.store.abrir(this.id()));
    effect(() => topbar.definirFicha(this.ficha()?.nome ?? null));
    effect(() => topbar.definirAcoesFicha(this.listarAcoes()));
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

  /** Abre a ficha da 4.1.4; se já estiver ao lado, fica como está. */
  protected verOriginal(): void {
    if (this.semLateral() || !this.lateralAberta()) this.alternarOriginal();
  }

  /** Troca o endereço sem criar um passo novo no histórico do navegador. */
  protected guardarAba(aba: string | null): void {
    void this.router.navigate([], {
      queryParams: { aba }, queryParamsHandling: "merge", replaceUrl: true,
    });
  }

  protected fecharLateral(): void {
    this.alternarOriginal();
  }

  /** O que se faz com esta ficha, na barra. Quem só lê não tem nada aqui. */
  private listarAcoes(): readonly AcaoFicha[] {
    if (!this.ficha() || !this.podeEditar()) return [];
    return [
      ...(this.copia() ? [{
        rotulo: "Ficha da 4.1.4", icone: "ficha" as const, fazer: () => this.alternarOriginal(),
      }] : []),
      { rotulo: "Histórico", icone: "desfazer", fazer: () => this.historicoAberto.set(true) },
      { rotulo: "Duplicar ficha", icone: "duplicar", fazer: () => void this.duplicar() },
      {
        rotulo: "Excluir ficha", icone: "excluir", perigo: true, fazer: () => void this.excluir(),
      },
    ];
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
