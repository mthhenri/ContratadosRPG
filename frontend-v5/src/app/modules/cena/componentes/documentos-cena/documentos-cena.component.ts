import { Component, computed, inject, input, output, signal, viewChild } from "@angular/core";
import type { CenaDocumentoResumoDto } from "@contratados-rpg/shared/dtos/cena";
import { TipoDocumentoEnum } from "@contratados-rpg/shared/enums";

import { Icone } from "../../../../shared/icone/icone.component";
import { Tooltip } from "../../../../shared/tooltip/tooltip.directive";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";
import { Chip } from "../../../../shared/ui/chip/chip.component";
import { Esqueleto } from "../../../../shared/ui/esqueleto/esqueleto.component";
import { EstadoVazio } from "../../../../shared/ui/estado-vazio/estado-vazio.component";
import { MenuAcoes } from "../../../../shared/ui/menu-acoes/menu-acoes.component";
import { DocumentosDaCena } from "../../documentos-da-cena";

const NENHUM: ReadonlySet<number> = new Set();
/** O lugar que as quatro ações pedem no celular, onde cada uma é mais alta. */
const ALTURA_DO_MENU = 200;

/**
 * Os documentos da cena. O Mestre vê todos, com o estado de cada um, e escolhe o que mostrar; quem
 * joga vê só os revelados.
 */
@Component({
  selector: "app-documentos-cena",
  imports: [Botao, BotaoIcone, Chip, Esqueleto, EstadoVazio, Icone, MenuAcoes, Tooltip],
  templateUrl: "./documentos-cena.component.html",
  styleUrl: "./documentos-cena.component.scss",
})
export class DocumentosCena {
  protected readonly estado = inject(DocumentosDaCena);

  readonly titulo = input.required<string>();
  readonly ehMestre = input(false);
  readonly podeMudar = input(false);
  /** Quem só assiste não prende nada no quadro. */
  readonly podePrender = input(true);
  readonly recolhivel = input(false);
  /** Os que já estão no quadro dos jogadores. */
  readonly noQuadro = input(NENHUM);

  readonly recolheu = output<void>();
  readonly anexou = output<void>();
  readonly prendeu = output<number>();
  readonly revelouNoQuadro = output<CenaDocumentoResumoDto>();
  readonly mostrouNoQuadro = output<number>();

  protected readonly IMAGEM = TipoDocumentoEnum.IMAGEM;
  private readonly menu = viewChild.required(MenuAcoes);
  private readonly alvo = signal<CenaDocumentoResumoDto | null>(null);

  protected readonly acoes = computed(() => {
    const documentos = this.estado.documentos() ?? [];
    const id = this.alvo()?.documentoId ?? 0;
    const lugar = documentos.findIndex(({ documentoId }) => documentoId === id);
    const esperando = this.estado.emOperacao();
    return [
      { id: "subir", rotulo: "Subir na ordem", desabilitado: lugar <= 0 || esperando },
      {
        id: "descer", rotulo: "Descer na ordem",
        desabilitado: lugar === documentos.length - 1 || esperando,
      },
      this.noQuadro().has(id)
        ? { id: "mostrar", rotulo: "Mostrar no quadro dos jogadores" }
        : { id: "revelar", rotulo: "Revelar no quadro", desabilitado: esperando },
      { id: "remover", rotulo: "Tirar da cena", perigo: true, desabilitado: esperando },
    ];
  });

  protected abrirMenu(documento: CenaDocumentoResumoDto, { currentTarget }: Event): void {
    this.alvo.set(documento);
    const { right, bottom } = (currentTarget as HTMLElement).getBoundingClientRect();
    this.menu().abrirContextual(right, Math.min(bottom, window.innerHeight - ALTURA_DO_MENU));
  }

  protected agir(acao: string): void {
    const documento = this.alvo();
    if (!documento) return;
    const { documentoId } = documento;
    switch (acao) {
      case "subir":
        this.estado.mover(documentoId, -1);
        break;
      case "descer":
        this.estado.mover(documentoId, 1);
        break;
      case "mostrar":
        this.mostrouNoQuadro.emit(documentoId);
        break;
      case "revelar":
        this.revelouNoQuadro.emit(documento);
        break;
      default:
        this.estado.remover(documentoId);
    }
  }
}
