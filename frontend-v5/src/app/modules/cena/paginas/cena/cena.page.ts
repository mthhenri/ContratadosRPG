import {
  Component, computed, DestroyRef, effect, inject, input, numberAttribute, signal, untracked,
  viewChild,
} from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import {
  CenaStatusEnum, CenaTipoEnum, type TipoCampanhaMembroPapelEnum,
} from "@contratados-rpg/shared/enums";

import { SessaoService } from "../../../../core/services/sessao.service";
import { TopbarContextoService } from "../../../../core/services/topbar-contexto.service";
import { Icone } from "../../../../shared/icone/icone.component";
import { Tooltip } from "../../../../shared/tooltip/tooltip.directive";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { Chip } from "../../../../shared/ui/chip/chip.component";
import { ColunaAcoes } from "../../../../shared/ui/coluna-acoes/coluna-acoes.component";
import { ColunaAcoesItem } from "../../../../shared/ui/coluna-acoes/coluna-acoes-item.component";
import {
  ColunaAcoesRegiao,
} from "../../../../shared/ui/coluna-acoes/coluna-acoes-regiao.component";
import { Esqueleto } from "../../../../shared/ui/esqueleto/esqueleto.component";
import { EstadoVazio } from "../../../../shared/ui/estado-vazio/estado-vazio.component";
import { avisarIniciativaPedida } from "../../../campanha/avisar-iniciativa";
import { CampanhaAberta } from "../../../campanha/campanha-aberta";
import { CombateDaCampanha } from "../../../campanha/combate-da-campanha";
import {
  CampanhaFechada,
} from "../../../campanha/componentes/campanha-fechada/campanha-fechada.component";
import {
  CampanhaIrPara,
} from "../../../campanha/componentes/campanha-ir-para/campanha-ir-para.component";
import {
  CombateJogador,
} from "../../../campanha/componentes/combate-jogador/combate-jogador.component";
import {
  CombateMestre,
} from "../../../campanha/componentes/combate-mestre/combate-mestre.component";
import {
  JanelaRolar,
} from "../../../campanha/componentes/janela-rolar/janela-rolar.component";
import {
  JanelasMesa,
} from "../../../campanha/componentes/janelas-mesa/janelas-mesa.component";
import {
  MesaCampanha,
} from "../../../campanha/componentes/mesa-campanha/mesa-campanha.component";
import {
  TrilhaTurnos,
} from "../../../campanha/componentes/trilha-turnos/trilha-turnos.component";
import { RolagensDaCampanha } from "../../../campanha/rolagens-da-campanha";
import { COMBATE_DA_FICHA, type PedidoAFicha } from "../../../ficha/combate-da-ficha";
import { CenasDaCampanha } from "../../cenas-da-campanha";
import { Investigacao } from "../../componentes/investigacao/investigacao.component";
import { JanelaTipoCena } from "../../componentes/janela-tipo-cena/janela-tipo-cena.component";
import {
  acharIconeCena, nomearEncontro, rotularStatusCena, rotularTipoCena,
} from "../../rotulos-cena";

/**
 * Uma cena da campanha. A Investigação é o quadro com os documentos; as outras quatro correm em
 * rodadas, com a mesa em volta. O Mestre abre qualquer uma; quem joga, só a que está em andamento.
 */
@Component({
  selector: "app-cena-page",
  imports: [
    Botao, BotaoIcone, CampanhaFechada, CampanhaIrPara, Cartao, Chip, ColunaAcoes, ColunaAcoesItem,
    ColunaAcoesRegiao, CombateJogador, CombateMestre, Esqueleto, EstadoVazio, Icone, Investigacao,
    JanelaRolar, JanelasMesa, JanelaTipoCena, MesaCampanha, RouterLink, Tooltip, TrilhaTurnos,
  ],
  providers: [
    CampanhaAberta, CenasDaCampanha, CombateDaCampanha, RolagensDaCampanha,
    { provide: COMBATE_DA_FICHA, useExisting: CombateDaCampanha },
  ],
  templateUrl: "./cena.page.html",
  styleUrl: "./cena.page.scss",
})
export class CenaPage {
  private readonly aberta = inject(CampanhaAberta);
  private readonly cenas = inject(CenasDaCampanha);
  private readonly estado = inject(CombateDaCampanha);
  private readonly rolagens = inject(RolagensDaCampanha);
  private readonly router = inject(Router);
  protected readonly usuarioId = inject(SessaoService).usuario()?.id ?? 0;

  readonly campanhaId = input.required({ transform: numberAttribute });
  readonly cenaId = input.required({ transform: numberAttribute });

  protected readonly campanha = this.aberta.campanha;
  protected readonly membros = this.aberta.membros;
  protected readonly agentes = this.aberta.agentes;
  protected readonly ehMestre = this.aberta.ehMestre;
  protected readonly minhasFichas = this.aberta.minhasFichas;
  /** Só se lê com a campanha na tela, quando ele já se sabe. */
  protected readonly papel = computed(() => this.aberta.papel() as TipoCampanhaMembroPapelEnum);
  protected readonly falha = this.aberta.falha;

  protected readonly cena = this.estado.cena;
  protected readonly falhaDaCena = this.estado.falha;
  protected readonly combate = this.estado.combate;
  protected readonly esperando = computed(() =>
    this.estado.emOperacao() || this.cenas.emOperacao());
  protected readonly planejada = computed(() => this.cena()?.status === CenaStatusEnum.PLANEJADA);
  protected readonly encerrada = computed(() => this.cena()?.status === CenaStatusEnum.ENCERRADA);
  protected readonly ehInvestigacao = computed(() =>
    this.cena()?.tipo === CenaTipoEnum.INVESTIGACAO);

  protected readonly historico = this.rolagens.itens;
  protected readonly historicoCarregando = this.rolagens.carregando;
  protected readonly historicoCarregandoMais = this.rolagens.carregandoMais;
  protected readonly historicoTemMais = this.rolagens.temMais;
  private readonly mesa = viewChild(MesaCampanha);
  protected readonly historicoAVista = computed(() => this.mesa()?.rolagensAVista() ?? false);
  protected readonly janelas = viewChild(JanelasMesa);
  protected readonly janela = signal<"ROLAR" | "TIPO" | null>(null);

  protected readonly acharIcone = acharIconeCena;
  protected readonly rotularTipo = rotularTipoCena;
  protected readonly rotularStatus = rotularStatusCena;
  protected readonly nomearEncontro = nomearEncontro;

  constructor() {
    const topbar = inject(TopbarContextoService);
    effect(() => {
      const id = this.campanhaId();
      untracked(() => {
        this.aberta.abrir(id);
        this.cenas.abrir(id);
        this.rolagens.abrir(id);
      });
    });
    effect(() => {
      const [campanhaId, cenaId] = [this.campanhaId(), this.cenaId()];
      untracked(() => this.estado.abrir(campanhaId, cenaId));
    });
    effect(() => {
      if (!this.aberta.soAssiste()) return;
      void this.router.navigate(
        ["/campanhas", this.campanhaId(), "espectador"], { replaceUrl: true },
      );
    });
    // Para quem joga, a cena acabou ou ainda não abriu: a lista leva à que está em andamento.
    effect(() => {
      if (this.falhaDaCena() !== "SEM_ACESSO" || !this.campanha()) return;
      void this.router.navigate(["/campanhas", this.campanhaId(), "cenas"], { replaceUrl: true });
    });
    effect(() => {
      const campanha = this.campanha();
      topbar.definirCampanha(
        campanha ? { id: this.campanhaId(), nome: campanha.nome, papel: this.papel() } : null,
      );
    });
    avisarIniciativaPedida("Role a do seu agente aqui na cena.");
    inject(DestroyRef).onDestroy(() => topbar.limpar());
  }

  protected carregarMaisRolagens(): void {
    this.rolagens.carregarMais();
  }

  protected tentarDeNovo(): void {
    this.aberta.abrir(this.campanhaId());
    this.cenas.abrir(this.campanhaId());
    this.estado.abrir(this.campanhaId(), this.cenaId());
  }

  protected async abrir(): Promise<void> {
    if (await this.cenas.abrirCena(this.cena()!)) this.estado.reler();
  }

  protected async encerrar(): Promise<void> {
    if (await this.cenas.encerrarCena(this.cena()!)) this.estado.reler();
  }

  protected async trocarTipo(tipo: CenaTipoEnum): Promise<void> {
    this.janela.set(null);
    if (await this.cenas.trocarTipo(this.cenaId(), tipo)) this.estado.reler();
  }

  protected passarVez(): void {
    this.estado.passarVez();
  }

  protected alternarHistorico(): void {
    this.mesa()?.alternarRolagens();
  }

  protected irParaCampanha(): void {
    void this.router.navigate(["/campanhas", this.campanhaId()]);
  }

  protected abrirFicha(fichaId: number): void {
    this.janelas()?.abrirFicha(fichaId);
  }

  /** Mostra a ficha do agente, que abre a janela pedida assim que estiver pronta. */
  protected pedirAFicha(pedido: PedidoAFicha): void {
    this.estado.pedir(pedido);
    if (this.ehMestre()) this.abrirFicha(pedido.fichaId);
    else this.mesa()?.mostrarFicha(pedido.fichaId);
  }
}
