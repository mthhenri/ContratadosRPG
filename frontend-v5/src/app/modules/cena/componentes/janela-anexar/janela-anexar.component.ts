import {
  Component, computed, effect, inject, input, output, signal, untracked,
} from "@angular/core";
import type { DocumentoResumoDto } from "@contratados-rpg/shared/dtos/documento";

import { Esqueleto } from "../../../../shared/ui/esqueleto/esqueleto.component";
import { EstadoVazio } from "../../../../shared/ui/estado-vazio/estado-vazio.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import {
  DocumentoCartao,
} from "../../../documento/componentes/documento-cartao/documento-cartao.component";
import { DocumentoService } from "../../../documento/documento.service";
import { DocumentosDaCena } from "../../documentos-da-cena";

/** Traz documentos da Biblioteca para a cena. Fica aberta para anexar mais de um. */
@Component({
  selector: "app-janela-anexar",
  imports: [DocumentoCartao, Esqueleto, EstadoVazio, Modal],
  template: `
    <app-modal
      titulo="Anexar documento"
      largura="min(92vw, 560px)"
      posicao="inferior"
      [aberto]="true"
      (fechou)="fechou.emit()"
    >
      @if (falhou()) {
        <app-estado-vazio
          icone="alerta"
          titulo="A Biblioteca não abriu."
          linhaApoio="Confira a sua internet, feche esta janela e tente de novo."
        />
      } @else if (soltos(); as documentos) {
        <ul class="anexar">
          @for (documento of documentos; track documento.id) {
            <li>
              <!-- eslint-disable-next-line @angular-eslint/template/elements-content -->
              <button
                app-documento-cartao
                type="button"
                [titulo]="documento.titulo"
                [tipo]="documento.tipo"
                [revelado]="documento.revelado"
                [disabled]="estado.emOperacao()"
                (click)="estado.anexar(documento.id)"
              ></button>
            </li>
          } @empty {
            <li>
              <app-estado-vazio
                tamanho="compacto"
                titulo="Nenhum documento para anexar."
                linhaApoio="Crie um na Biblioteca. Os que já estão nesta cena não aparecem aqui."
              />
            </li>
          }
        </ul>
      } @else {
        <app-esqueleto class="anexar__esqueleto" role="status" aria-label="Carregando documentos" />
      }
    </app-modal>
  `,
  styles: `
    .anexar {
      display: flex;
      flex-direction: column;
      gap: var(--space-8);
      margin: 0;
      padding: 0;
      list-style: none;

      &__esqueleto {
        height: 68px;
      }
    }
  `,
})
export class JanelaAnexar {
  private readonly biblioteca = inject(DocumentoService);
  protected readonly estado = inject(DocumentosDaCena);

  readonly campanhaId = input.required<number>();
  readonly fechou = output<void>();

  private readonly documentos = signal<readonly DocumentoResumoDto[] | null>(null);
  protected readonly falhou = signal(false);
  protected readonly soltos = computed(() => {
    const naCena = new Set(this.estado.documentos()?.map(({ documentoId }) => documentoId));
    return this.documentos()?.filter(({ id }) => !naCena.has(id)) ?? null;
  });

  constructor() {
    effect(() => {
      const campanhaId = this.campanhaId();
      untracked(() => this.biblioteca.listar(campanhaId).subscribe({
        next: (documentos) => this.documentos.set(documentos),
        error: () => this.falhou.set(true),
      }));
    });
  }
}
