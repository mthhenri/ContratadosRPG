import { Component, inject, input, output, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { RouterLink } from "@angular/router";
import { finalize } from "rxjs";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { EstadoVazio } from "../../../../shared/ui/estado-vazio/estado-vazio.component";
import { Esqueleto } from "../../../../shared/ui/esqueleto/esqueleto.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { AcervoService, type AgenteListado } from "../../../ficha/acervo.service";
import { nomearFormacao } from "../../../ficha/formacao";
import { Retrato } from "../../../ficha/componentes/retrato/retrato.component";
import { CampanhaService } from "../../campanha.service";

/** Escolhe uma ficha solta de quem entrou para jogar nesta campanha. */
@Component({
  selector: "app-janela-ligar-ficha",
  imports: [Botao, EstadoVazio, Esqueleto, Modal, Retrato, RouterLink],
  templateUrl: "./janela-ligar-ficha.component.html",
  styleUrl: "./janela-ligar-ficha.component.scss",
})
export class JanelaLigarFicha {
  private readonly servico = inject(CampanhaService);

  readonly campanhaId = input.required<number>();
  readonly fechou = output<void>();
  readonly ligou = output<void>();

  /** `null` enquanto a lista não chega. */
  protected readonly soltas = signal<readonly AgenteListado[] | null>(null);
  protected readonly falhou = signal(false);
  protected readonly ligando = signal<number | null>(null);

  constructor() {
    inject(AcervoService).listar().pipe(takeUntilDestroyed()).subscribe({
      next: (fichas) => this.soltas.set(fichas.filter(({ campanhaId }) => campanhaId === null)),
      error: () => this.falhou.set(true),
    });
  }

  protected descrever({ formacao, nivel }: AgenteListado): string {
    return `${nomearFormacao(formacao)} · Nível ${nivel}`;
  }

  protected ligar({ id }: AgenteListado): void {
    if (this.ligando() !== null) return;
    this.ligando.set(id);
    this.servico.ligarFicha(id, this.campanhaId()).pipe(
      finalize(() => this.ligando.set(null)),
    ).subscribe({ next: () => this.ligou.emit(), error: () => undefined });
  }
}
