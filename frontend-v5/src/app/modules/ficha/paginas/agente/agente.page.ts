import { NgTemplateOutlet } from "@angular/common";
import {
  Component, computed, DestroyRef, effect, ElementRef, inject, input, linkedSignal,
  numberAttribute, signal, viewChild,
} from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import { firstValueFrom } from "rxjs";

import { TopbarContextoService } from "../../../../core/services/topbar-contexto.service";
import { Icone, type IconeNome } from "../../../../shared/icone/icone.component";
import { Tooltip } from "../../../../shared/tooltip/tooltip.directive";
import { AbaPainel } from "../../../../shared/ui/abas/aba-painel.directive";
import { Aba } from "../../../../shared/ui/abas/aba.component";
import { Abas } from "../../../../shared/ui/abas/abas.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";
import { ColunaAcoes } from "../../../../shared/ui/coluna-acoes/coluna-acoes.component";
import { ColunaAcoesItem } from "../../../../shared/ui/coluna-acoes/coluna-acoes-item.component";
import { ColunaAcoesRegiao } from "../../../../shared/ui/coluna-acoes/coluna-acoes-regiao.component";
import { ConfirmacaoService } from "../../../../shared/ui/confirmacao/confirmacao.service";
import { Esqueleto } from "../../../../shared/ui/esqueleto/esqueleto.component";
import { EstadoVazio } from "../../../../shared/ui/estado-vazio/estado-vazio.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { AcervoService } from "../../acervo.service";
import { Amplificadores } from "../../componentes/amplificadores/amplificadores.component";
import { Ataques } from "../../componentes/ataques/ataques.component";
import { Atributos } from "../../componentes/atributos/atributos.component";
import { Condicoes } from "../../componentes/condicoes/condicoes.component";
import { ContaAberta } from "../../componentes/conta-aberta/conta-aberta.component";
import { ContasAbertasService } from "../../componentes/conta-aberta/contas-abertas.service";
import { Defesas } from "../../componentes/defesas/defesas.component";
import { FaixaCopia } from "../../componentes/faixa-copia/faixa-copia.component";
import { FichaOriginal } from "../../componentes/ficha-original/ficha-original.component";
import { Fragmentos } from "../../componentes/fragmentos/fragmentos.component";
import { Habilidades } from "../../componentes/habilidades/habilidades.component";
import { Historia } from "../../componentes/historia/historia.component";
import { HistoricoFicha } from "../../componentes/historico-ficha/historico-ficha.component";
import { Identidade } from "../../componentes/identidade/identidade.component";
import { Inventario } from "../../componentes/inventario/inventario.component";
import { JanelasJogo } from "../../componentes/janelas-jogo/janelas-jogo.component";
import { Lesoes } from "../../componentes/lesoes/lesoes.component";
import {
  NiveisHabilidades,
} from "../../componentes/niveis-habilidades/niveis-habilidades.component";
import { NumerosJogo } from "../../componentes/numeros-jogo/numeros-jogo.component";
import { Origem } from "../../componentes/origem/origem.component";
import { Sanidade } from "../../componentes/sanidade/sanidade.component";
import { Saude } from "../../componentes/saude/saude.component";
import { Testes } from "../../componentes/testes/testes.component";
import { Turno } from "../../componentes/turno/turno.component";
import {
  UltimasRolagens,
} from "../../componentes/ultimas-rolagens/ultimas-rolagens.component";
import { AmplificadoresAgente } from "../../amplificadores-agente";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { FragmentosAgente } from "../../fragmentos-agente";
import { HabilidadesAgente } from "../../habilidades-agente";
import { InventarioAgente } from "../../inventario-agente";
import { JogoAgente } from "../../jogo-agente";
import { OriginalAgente } from "../../original-agente";
import { RegistroRolagens } from "../../registro-rolagens";
import { criarTelaEstreita, TELA_DE_NOTEBOOK } from "../../tela-estreita";

const GRAVACAO = {
  SALVA: { texto: "Salvo", classe: "agente__gravacao--salva" },
  SALVANDO: { texto: "Salvando…", classe: "" },
  SEM_CONEXAO: { texto: "Sem conexão. Guardado aqui", classe: "agente__gravacao--erro" },
} as const;

type AbaFicha = "AGENTE" | "EM_JOGO" | "ROLAGENS" | "INVENTARIO" | "HABILIDADES" | "HISTORIA";

interface OpcaoAba {
  readonly valor: AbaFicha;
  readonly rotulo: string;
  readonly icone: IconeNome;
}

const ABAS: readonly OpcaoAba[] = [
  { valor: "AGENTE", rotulo: "Agente", icone: "agente" },
  { valor: "EM_JOGO", rotulo: "Em jogo", icone: "visao-geral" },
  { valor: "ROLAGENS", rotulo: "Rolagens", icone: "dados" },
  { valor: "INVENTARIO", rotulo: "Inventário", icone: "inventario" },
  { valor: "HABILIDADES", rotulo: "Habilidades", icone: "habilidades" },
  { valor: "HISTORIA", rotulo: "História", icone: "anotacoes" },
];

/** A ficha de um agente 5.0.0. A página só arruma as partes: cada uma lê e muda a ficha sozinha. */
@Component({
  selector: "app-agente-page",
  imports: [
    Aba, AbaPainel, Abas, Amplificadores, Ataques, Atributos, Botao, BotaoIcone, ColunaAcoes,
    ColunaAcoesItem, ColunaAcoesRegiao, Condicoes, ContaAberta, Defesas, Esqueleto, EstadoVazio,
    FaixaCopia, FichaOriginal, Fragmentos, Habilidades, Historia, HistoricoFicha, Icone, Identidade,
    Inventario, JanelasJogo, Lesoes, Modal, NgTemplateOutlet, NiveisHabilidades, NumerosJogo, Origem, RouterLink, Sanidade, Saude,
    Testes, Tooltip, Turno, UltimasRolagens,
  ],
  providers: [
    AmplificadoresAgente, ContasAbertasService, FichaAgenteStore, FragmentosAgente,
    HabilidadesAgente, InventarioAgente, JogoAgente, OriginalAgente, RegistroRolagens,
  ],
  templateUrl: "./agente.page.html",
  styleUrl: "./agente.page.scss",
})
export class AgentePage {
  private readonly store = inject(FichaAgenteStore);
  private readonly acervo = inject(AcervoService);
  private readonly confirmacao = inject(ConfirmacaoService);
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
  protected readonly gravacao = computed(() => GRAVACAO[this.store.situacao()]);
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
  protected readonly abas = computed(
    () => ABAS.filter(({ valor }) => valor !== "AGENTE" || this.estreita()),
  );
  private readonly escolhida = signal<AbaFicha | null>(null);
  protected readonly aba = computed(() => {
    const escolhida = this.escolhida();
    return this.abas().find(({ valor }) => valor === escolhida)?.valor ?? this.abas()[0].valor;
  });
  /** Uma aba já aberta continua montada: trocar de aba não perde o que estava sendo escrito. */
  protected readonly visitadas = linkedSignal<AbaFicha, ReadonlySet<AbaFicha>>({
    source: this.aba,
    computation: (aba, antes) => new Set([...(antes?.value ?? []), aba]),
  });

  constructor() {
    inject(RegistroRolagens);
    const topbar = inject(TopbarContextoService);
    effect(() => void this.store.abrir(this.id()));
    effect(() => topbar.definir(this.ficha()?.nome ?? null));
    inject(DestroyRef).onDestroy(() => topbar.limpar());
  }

  protected abrirAba(valor: string): void {
    this.escolhida.set(valor as AbaFicha);
  }

  /** A aba fica onde está, mesmo quando o painel muda quantas colunas cabem. */
  protected alternarOriginal(): void {
    if (this.semLateral()) {
      this.folhaAberta.set(true);
      return;
    }
    this.escolhida.set(this.aba());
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
    const nome = this.ficha()?.nome ?? "";
    let nova: number | null = null;
    await this.confirmacao.confirmar({
      titulo: "Duplicar ficha",
      mensagem: `Criar outra ficha igual à de ${nome}? A imagem e o histórico não vão junto.`,
      entidade: nome,
      severidade: "padrao",
      rotuloConfirmar: "Duplicar",
      aoConfirmar: async () => {
        nova = (await firstValueFrom(this.acervo.duplicar(this.id()))).id;
      },
    });
    if (nova !== null) void this.router.navigate(["/fichas", nova]);
  }

  protected async excluir(): Promise<void> {
    const nome = this.ficha()?.nome ?? "";
    const excluiu = await this.confirmacao.confirmar({
      titulo: "Excluir ficha",
      mensagem: `Excluir ${nome}? Esta ação não pode ser desfeita.`,
      entidade: nome,
      rotuloConfirmar: "Excluir",
      aoConfirmar: () => firstValueFrom(this.acervo.excluir(this.id())),
    });
    if (excluiu) void this.router.navigate(this.voltar().rota);
  }
}
