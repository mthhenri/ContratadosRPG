import { Component, DestroyRef, inject, signal, viewChild } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { RouterLink } from "@angular/router";
import { firstValueFrom } from "rxjs";

import { SessaoService } from "../../../../core/services/sessao.service";
import { Icone } from "../../../../shared/icone/icone.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { ConfirmacaoService } from "../../../../shared/ui/confirmacao/confirmacao.service";
import { Esqueleto } from "../../../../shared/ui/esqueleto/esqueleto.component";
import { EstadoVazio } from "../../../../shared/ui/estado-vazio/estado-vazio.component";
import { MenuAcoes } from "../../../../shared/ui/menu-acoes/menu-acoes.component";
import { AcervoService, type AgenteListado } from "../../acervo.service";
import { CartaoAgente } from "../../componentes/cartao-agente/cartao-agente.component";
import { lerRascunho } from "../../rascunho-agente";

/** As fichas 5.0.0 de quem entrou: abrir, criar, duplicar e excluir. */
@Component({
  selector: "app-acervo-page",
  imports: [Botao, Cartao, CartaoAgente, Esqueleto, EstadoVazio, Icone, MenuAcoes, RouterLink],
  templateUrl: "./acervo.page.html",
  styleUrl: "./acervo.page.scss",
})
export class AcervoPage {
  private readonly acervo = inject(AcervoService);
  private readonly confirmacao = inject(ConfirmacaoService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly agentes = signal<readonly AgenteListado[]>([]);
  protected readonly situacao = signal<"CARREGANDO" | "PRONTO" | "FALHOU">("CARREGANDO");
  /** Uma criação que ficou pela metade neste aparelho. */
  protected readonly temRascunho = lerRascunho(inject(SessaoService).usuario()?.id ?? 0) !== null;

  private readonly menu = viewChild.required(MenuAcoes);
  private readonly alvoDoMenu = signal<AgenteListado | null>(null);
  protected readonly acoes = [
    { id: "duplicar", rotulo: "Duplicar ficha" },
    { id: "excluir", rotulo: "Excluir ficha", perigo: true },
  ];

  constructor() {
    this.carregar();
  }

  protected carregar(): void {
    this.situacao.set("CARREGANDO");
    this.acervo.listar().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (agentes) => {
        this.agentes.set(agentes);
        this.situacao.set("PRONTO");
      },
      error: () => this.situacao.set("FALHOU"),
    });
  }

  protected abrirMenu(agente: AgenteListado, { right, bottom }: DOMRect): void {
    this.alvoDoMenu.set(agente);
    this.menu().abrirContextual(right, bottom);
  }

  protected executar(acao: string): void {
    const agente = this.alvoDoMenu();
    if (!agente) return;
    if (acao === "duplicar") void this.duplicar(agente);
    else void this.excluir(agente);
  }

  private async duplicar({ id, nome }: AgenteListado): Promise<void> {
    const duplicou = await this.confirmacao.confirmar({
      titulo: "Duplicar ficha",
      mensagem: `Criar outra ficha igual à de ${nome}? A imagem e o histórico não vão junto.`,
      entidade: nome,
      severidade: "padrao",
      rotuloConfirmar: "Duplicar",
      aoConfirmar: async () => {
        await firstValueFrom(this.acervo.duplicar(id));
      },
    });
    if (duplicou) this.carregar();
  }

  private async excluir({ id, nome }: AgenteListado): Promise<void> {
    const excluiu = await this.confirmacao.confirmar({
      titulo: "Excluir ficha",
      mensagem: `Excluir ${nome}? Esta ação não pode ser desfeita.`,
      entidade: nome,
      rotuloConfirmar: "Excluir",
      aoConfirmar: () => firstValueFrom(this.acervo.excluir(id)),
    });
    if (excluiu) this.agentes.update((atuais) => atuais.filter((agente) => agente.id !== id));
  }
}
