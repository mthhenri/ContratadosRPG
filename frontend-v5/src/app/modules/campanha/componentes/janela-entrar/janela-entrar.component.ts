import { Component, inject, output, signal } from "@angular/core";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import type { CampanhaEntradaDto } from "@contratados-rpg/shared/dtos/campanha";
import { finalize } from "rxjs";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Campo } from "../../../../shared/ui/campo/campo.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { NotificacaoService } from "../../../../shared/ui/notificacao/notificacao.service";
import { CampanhaService } from "../../campanha.service";
import { PAPEIS } from "../../papel-membro";

/** Entra numa campanha pelo código de convite. O código já diz se é de jogador ou de espectador. */
@Component({
  selector: "app-janela-entrar",
  imports: [Botao, Campo, Modal, ReactiveFormsModule],
  templateUrl: "./janela-entrar.component.html",
  styleUrl: "../formulario-campanha.scss",
})
export class JanelaEntrar {
  private readonly servico = inject(CampanhaService);
  private readonly notificacoes = inject(NotificacaoService);

  readonly fechou = output<void>();
  readonly entrou = output<CampanhaEntradaDto>();

  protected readonly enviando = signal(false);
  protected readonly formulario = inject(FormBuilder).nonNullable.group({
    codigoConvite: ["", [Validators.required, Validators.pattern(/\S/)]],
  });

  protected entrar(): void {
    if (this.formulario.invalid || this.enviando()) {
      this.formulario.markAllAsTouched();
      return;
    }
    this.enviando.set(true);
    const codigoConvite = this.formulario.getRawValue().codigoConvite.trim();
    this.servico.entrar({ codigoConvite }).pipe(
      finalize(() => this.enviando.set(false)),
    ).subscribe({
      next: (campanha) => {
        this.notificacoes.notificar({
          severidade: "sucesso",
          resumo: `Você entrou como ${PAPEIS[campanha.papel].nome}`,
          detalhe: campanha.nome,
        });
        this.entrou.emit(campanha);
      },
      error: () => undefined,
    });
  }
}
