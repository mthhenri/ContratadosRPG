import { Component, computed, inject, input, output, signal, type OnInit } from "@angular/core";
import type { CampanhaMembroResumoDto } from "@contratados-rpg/shared/dtos/campanha";
import { TipoCampanhaMembroPapelEnum } from "@contratados-rpg/shared/enums";
import { finalize } from "rxjs";

import { Icone } from "../../../../shared/icone/icone.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Esqueleto } from "../../../../shared/ui/esqueleto/esqueleto.component";
import { EstadoVazio } from "../../../../shared/ui/estado-vazio/estado-vazio.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import type { AgenteDaCampanha } from "../../agentes-da-campanha";
import { CampanhaService } from "../../campanha.service";

/** Quais jogadores podem abrir a ficha de um agente. O dono e o Mestre sempre podem. */
@Component({
  selector: "app-janela-acesso",
  imports: [Botao, Esqueleto, EstadoVazio, Icone, Modal],
  templateUrl: "./janela-acesso.component.html",
  styleUrl: "./janela-acesso.component.scss",
})
export class JanelaAcesso implements OnInit {
  private readonly servico = inject(CampanhaService);

  readonly agente = input.required<AgenteDaCampanha>();
  readonly membros = input.required<readonly CampanhaMembroResumoDto[]>();
  readonly fechou = output<void>();

  /** `null` enquanto a lista não chega. */
  private readonly liberados = signal<ReadonlySet<number> | null>(null);
  protected readonly falhou = signal(false);
  protected readonly mudando = signal<number | null>(null);

  protected readonly linhas = computed(() => {
    const liberados = this.liberados();
    return liberados && this.membros()
      .filter(({ papel, usuarioId }) => papel === TipoCampanhaMembroPapelEnum.JOGADOR
        && usuarioId !== this.agente().membro.usuarioId)
      .map(({ usuarioId, nome }) => ({ usuarioId, nome, ve: liberados.has(usuarioId) }))
      .sort((uma, outra) => uma.nome.localeCompare(outra.nome, "pt-BR"));
  });

  ngOnInit(): void {
    this.servico.listarAcessos(this.agente().resumo.id).subscribe({
      next: (acessos) => this.liberados.set(new Set(acessos.map(({ usuarioId }) => usuarioId))),
      error: () => this.falhou.set(true),
    });
  }

  protected alternar({ usuarioId, ve }: { usuarioId: number; ve: boolean }): void {
    if (this.mudando() !== null) return;
    const fichaId = this.agente().resumo.id;
    this.mudando.set(usuarioId);
    (ve
      ? this.servico.fecharFicha(fichaId, usuarioId)
      : this.servico.liberarFicha(fichaId, usuarioId)
    ).pipe(finalize(() => this.mudando.set(null))).subscribe({
      next: () => this.liberados.update((antes) => {
        const depois = new Set(antes);
        if (ve) depois.delete(usuarioId);
        else depois.add(usuarioId);
        return depois;
      }),
      error: () => undefined,
    });
  }
}
