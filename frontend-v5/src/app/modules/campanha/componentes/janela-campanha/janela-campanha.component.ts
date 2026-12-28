import { Component, effect, inject, input, output, signal } from "@angular/core";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import { finalize, map, type Observable } from "rxjs";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Campo } from "../../../../shared/ui/campo/campo.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { CampanhaService } from "../../campanha.service";

interface CampanhaEmEdicao {
  readonly id: number;
  readonly nome: string;
  readonly descricao: string | null;
}

/** Cria uma campanha ou muda o nome e a descrição de uma que já existe. */
@Component({
  selector: "app-janela-campanha",
  imports: [Botao, Campo, Modal, ReactiveFormsModule],
  templateUrl: "./janela-campanha.component.html",
  styleUrl: "../formulario-campanha.scss",
})
export class JanelaCampanha {
  private readonly servico = inject(CampanhaService);

  /** `null` cria uma nova. */
  readonly campanha = input<CampanhaEmEdicao | null>(null);
  readonly fechou = output<void>();
  /** O número da campanha criada ou alterada. */
  readonly salvou = output<number>();

  protected readonly enviando = signal(false);
  protected readonly formulario = inject(FormBuilder).nonNullable.group({
    nome: ["", [Validators.required, Validators.pattern(/\S/)]],
    descricao: [""],
  });

  constructor() {
    effect(() => {
      const atual = this.campanha();
      if (atual) this.formulario.setValue({ nome: atual.nome, descricao: atual.descricao ?? "" });
    });
  }

  protected salvar(): void {
    if (this.formulario.invalid || this.enviando()) {
      this.formulario.markAllAsTouched();
      return;
    }
    this.enviando.set(true);
    const { nome, descricao } = this.formulario.getRawValue();
    const dto = { nome: nome.trim(), descricao: descricao.trim() };
    const atual = this.campanha();
    const pedido: Observable<number> = atual
      ? this.servico.alterar(atual.id, dto).pipe(map(() => atual.id))
      : this.servico.criar({ ...dto, descricao: dto.descricao || undefined })
        .pipe(map(({ id }) => id));
    pedido.pipe(finalize(() => this.enviando.set(false))).subscribe({
      next: (id) => this.salvou.emit(id),
      // O aviso geral já diz o que houve; a janela fica aberta com o que foi escrito.
      error: () => undefined,
    });
  }
}
