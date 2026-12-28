import { HttpErrorResponse } from "@angular/common/http";
import { inject, Injectable, signal } from "@angular/core";
import type { FichaLeituraDto } from "@contratados-rpg/shared/dtos/ficha";
import { FichaLeituraParteEnum } from "@contratados-rpg/shared/enums";
import { firstValueFrom } from "rxjs";

import { CopiaFichaService } from "./copia-ficha.service";
import { FichaAgenteStore } from "./ficha-agente.store";

/**
 * A ficha da 4.1.4 aberta ao lado da cópia dela (m14-03). Vive na página, e não no painel, para
 * fechar e abrir de novo voltar ao mesmo ponto.
 */
@Injectable()
export class OriginalAgente {
  private readonly servico = inject(CopiaFichaService);
  private readonly store = inject(FichaAgenteStore);

  readonly leitura = signal<FichaLeituraDto | null>(null);
  readonly situacao = signal<"CARREGANDO" | "PRONTA" | "FALHOU" | "APAGADA">("CARREGANDO");
  readonly parte = signal(FichaLeituraParteEnum.AGENTE);
  /** Até onde cada parte foi rolada. */
  readonly rolagens = new Map<FichaLeituraParteEnum, number>();
  private pedida: number | null = null;

  /** Busca uma vez por ficha. Depois de uma falha, busca de novo. */
  async carregar(): Promise<void> {
    const id = this.store.aberta()?.id;
    if (id === undefined || this.pedida === id) return;
    if (this.leitura()) this.rolagens.clear();
    this.pedida = id;
    this.leitura.set(null);
    this.situacao.set("CARREGANDO");
    try {
      const leitura = await firstValueFrom(this.servico.lerOriginal(id));
      if (this.pedida !== id) return;
      this.leitura.set(leitura);
      this.situacao.set("PRONTA");
    } catch (erro) {
      if (this.pedida !== id) return;
      this.pedida = null;
      const apagada = erro instanceof HttpErrorResponse && erro.status === 404;
      this.situacao.set(apagada ? "APAGADA" : "FALHOU");
    }
  }
}
