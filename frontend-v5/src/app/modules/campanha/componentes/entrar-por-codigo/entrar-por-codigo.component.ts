import { Component, inject, output, signal } from "@angular/core";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import type { CampanhaEntradaDto } from "@contratados-rpg/shared/dtos/campanha";
import { finalize } from "rxjs";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Campo } from "../../../../shared/ui/campo/campo.component";
import { NotificacaoService } from "../../../../shared/ui/notificacao/notificacao.service";
import { CampanhaService } from "../../campanha.service";
import { PAPEIS } from "../../papel-membro";

/** O campo do código de convite, à vista na lista. O código diz se é de jogador ou de espectador. */
@Component({
  selector: "app-entrar-por-codigo",
  imports: [Botao, Campo, ReactiveFormsModule],
  templateUrl: "./entrar-por-codigo.component.html",
  styleUrl: "./entrar-por-codigo.component.scss",
})
export class EntrarPorCodigo {
  private readonly servico = inject(CampanhaService);
  private readonly notificacoes = inject(NotificacaoService);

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
