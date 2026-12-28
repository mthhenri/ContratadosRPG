import { DatePipe } from "@angular/common";
import { Component, effect, inject, input, output, signal, untracked } from "@angular/core";
import type { FichaAgenteRevisaoDto } from "@contratados-rpg/shared/motores/v5/gravacao";
import { firstValueFrom } from "rxjs";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { ConfirmacaoService } from "../../../../shared/ui/confirmacao/confirmacao.service";
import { Esqueleto } from "../../../../shared/ui/esqueleto/esqueleto.component";
import { EstadoVazio } from "../../../../shared/ui/estado-vazio/estado-vazio.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { FichaAgenteService } from "../../ficha-agente.service";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { nomearPartes } from "../../sincronia/nomes-das-partes";

/** Quem mudou a ficha, quando e o quê, com a volta a qualquer ponto. */
@Component({
  selector: "app-historico-ficha",
  imports: [Botao, DatePipe, Esqueleto, EstadoVazio, Modal],
  templateUrl: "./historico-ficha.component.html",
  styleUrl: "./historico-ficha.component.scss",
})
export class HistoricoFicha {
  private readonly servico = inject(FichaAgenteService);
  private readonly store = inject(FichaAgenteStore);
  private readonly confirmacao = inject(ConfirmacaoService);

  readonly aberto = input.required<boolean>();
  readonly fechou = output<void>();

  protected readonly revisoes = signal<readonly FichaAgenteRevisaoDto[]>([]);
  protected readonly situacao = signal<"CARREGANDO" | "PRONTO" | "FALHOU">("CARREGANDO");
  protected readonly temMais = signal(false);

  constructor() {
    effect(() => {
      if (this.aberto()) untracked(() => void this.recarregar());
    });
  }

  protected async recarregar(): Promise<void> {
    this.revisoes.set([]);
    await this.carregarMais();
  }

  protected async carregarMais(): Promise<void> {
    const id = this.store.aberta()?.id;
    if (id === undefined) return;
    this.situacao.set("CARREGANDO");
    try {
      const antesDe = this.revisoes().at(-1)?.revisao;
      const novas = await firstValueFrom(this.servico.listarHistorico({ id, antesDe }));
      this.revisoes.update((atuais) => [...atuais, ...novas]);
      this.temMais.set(novas.length > 0 && (novas.at(-1)?.revisao ?? 1) > 1);
      this.situacao.set("PRONTO");
    } catch {
      this.situacao.set("FALHOU");
    }
  }

  protected descrever({ mudancas, revisaoRestaurada }: FichaAgenteRevisaoDto): string {
    if (revisaoRestaurada != null) return `Voltou a ficha ao ponto ${revisaoRestaurada}`;
    const partes = nomearPartes(mudancas.map(({ parte }) => parte));
    return partes ? `Mudou ${partes}` : "Criou a ficha";
  }

  protected async voltarA({ revisao, data }: FichaAgenteRevisaoDto): Promise<void> {
    const quando = new Date(data).toLocaleString("pt-BR", {
      day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit",
    });
    const voltou = await this.confirmacao.confirmar({
      titulo: "Voltar a ficha",
      mensagem: `A ficha volta a ficar como estava em ${quando}. A volta entra no histórico, e dá `
        + "para desfazer do mesmo jeito.",
      entidade: quando,
      severidade: "padrao",
      rotuloConfirmar: "Voltar a este ponto",
      aoConfirmar: () => this.store.restaurar(revisao),
    });
    if (voltou) this.fechou.emit();
  }
}
