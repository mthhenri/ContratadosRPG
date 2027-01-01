import { Component, input, output, type Type } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import type { CenaDocumentoResumoDto, CenaResumoDto } from "@contratados-rpg/shared/dtos/cena";
import {
  CenaStatusEnum, CenaTipoEnum, TipoDocumentoEnum,
} from "@contratados-rpg/shared/enums";

import { Investigacao } from "../componentes/investigacao/investigacao.component";

export const cena = (
  id: number, nome: string, mudanca: Partial<CenaResumoDto> = {},
): CenaResumoDto => ({
  id, campanhaId: 7, nome, tipo: CenaTipoEnum.COMBATE, status: CenaStatusEnum.PLANEJADA,
  ...mudanca,
} as CenaResumoDto);

export const documento = (
  documentoId: number, titulo: string, mudanca: Partial<CenaDocumentoResumoDto> = {},
): CenaDocumentoResumoDto => ({
  documentoId, titulo, tipo: TipoDocumentoEnum.TEXTO, imagemUrl: null, revelado: false,
  noPalco: false, ...mudanca,
} as CenaDocumentoResumoDto);

/** No lugar da Investigação inteira, que tem os testes dela: só diz como foi aberta. */
@Component({
  selector: "app-investigacao",
  template: "investigação {{ cenaId() }} {{ papel() }}",
})
class InvestigacaoFalsa {
  readonly campanhaId = input<number>();
  readonly cenaId = input<number>();
  readonly papel = input<string>();
  readonly usuarioAlvoId = input<number | null>();
  readonly encerrada = input<boolean>();
  readonly membros = input<unknown>();
  readonly agentes = input<unknown>();
  readonly rolagens = input<unknown>();
  readonly carregandoRolagens = input<boolean>();
  readonly temMais = input<boolean>();
  readonly carregandoMais = input<boolean>();
  readonly fichaAberta = input<number | null>();
  readonly carregarMais = output<void>();
}

export function usarInvestigacaoFalsa(pagina: Type<unknown>): void {
  TestBed.overrideComponent(pagina, {
    remove: { imports: [Investigacao] }, add: { imports: [InvestigacaoFalsa] },
  });
}
