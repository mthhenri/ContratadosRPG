import {
  Component, computed, DestroyRef, effect, inject, input, numberAttribute, signal,
} from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import { firstValueFrom } from "rxjs";

import { TopbarContextoService } from "../../../../core/services/topbar-contexto.service";
import { Icone } from "../../../../shared/icone/icone.component";
import { Tooltip } from "../../../../shared/tooltip/tooltip.directive";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";
import { ColunaAcoes } from "../../../../shared/ui/coluna-acoes/coluna-acoes.component";
import { ColunaAcoesItem } from "../../../../shared/ui/coluna-acoes/coluna-acoes-item.component";
import { ColunaAcoesRegiao } from "../../../../shared/ui/coluna-acoes/coluna-acoes-regiao.component";
import { ConfirmacaoService } from "../../../../shared/ui/confirmacao/confirmacao.service";
import { Esqueleto } from "../../../../shared/ui/esqueleto/esqueleto.component";
import { EstadoVazio } from "../../../../shared/ui/estado-vazio/estado-vazio.component";
import { AcervoService } from "../../acervo.service";
import { Atributos } from "../../componentes/atributos/atributos.component";
import { Condicoes } from "../../componentes/condicoes/condicoes.component";
import { ContaAberta } from "../../componentes/conta-aberta/conta-aberta.component";
import { ContasAbertasService } from "../../componentes/conta-aberta/contas-abertas.service";
import { Defesas } from "../../componentes/defesas/defesas.component";
import { HistoricoFicha } from "../../componentes/historico-ficha/historico-ficha.component";
import { Identidade } from "../../componentes/identidade/identidade.component";
import { Lesoes } from "../../componentes/lesoes/lesoes.component";
import { NumerosJogo } from "../../componentes/numeros-jogo/numeros-jogo.component";
import { Sanidade } from "../../componentes/sanidade/sanidade.component";
import { Saude } from "../../componentes/saude/saude.component";
import { FichaAgenteStore } from "../../ficha-agente.store";

const GRAVACAO = {
  SALVA: { texto: "Salvo", classe: "agente__gravacao--salva" },
  SALVANDO: { texto: "Salvando…", classe: "" },
  SEM_CONEXAO: { texto: "Sem conexão. Guardado aqui", classe: "agente__gravacao--erro" },
} as const;

/** A ficha de um agente 5.0.0. A página só arruma as partes: cada uma lê e muda a ficha sozinha. */
@Component({
  selector: "app-agente-page",
  imports: [
    Atributos, Botao, BotaoIcone, ColunaAcoes, ColunaAcoesItem, ColunaAcoesRegiao, Condicoes,
    ContaAberta, Defesas, Esqueleto, EstadoVazio, HistoricoFicha, Icone, Identidade, Lesoes,
    NumerosJogo, RouterLink, Sanidade, Saude, Tooltip,
  ],
  providers: [ContasAbertasService, FichaAgenteStore],
  templateUrl: "./agente.page.html",
  styleUrl: "./agente.page.scss",
})
export class AgentePage {
  private readonly store = inject(FichaAgenteStore);
  private readonly acervo = inject(AcervoService);
  private readonly confirmacao = inject(ConfirmacaoService);
  private readonly router = inject(Router);

  readonly id = input.required({ transform: numberAttribute });

  protected readonly ficha = this.store.ficha;
  protected readonly podeEditar = this.store.podeEditar;
  protected readonly falha = this.store.falha;
  protected readonly gravacao = computed(() => GRAVACAO[this.store.situacao()]);
  protected readonly historicoAberto = signal(false);

  constructor() {
    const topbar = inject(TopbarContextoService);
    effect(() => void this.store.abrir(this.id()));
    effect(() => topbar.definir(this.ficha()?.nome ?? null));
    inject(DestroyRef).onDestroy(() => topbar.limpar());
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
    if (excluiu) void this.router.navigate(["/fichas"]);
  }
}
