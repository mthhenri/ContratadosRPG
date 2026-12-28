import { HttpClient, HttpContext, HttpErrorResponse } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import type { StandardResponse } from "@contratados-rpg/shared/interfaces";
import type {
  AgenteFichaDto,
  FichaAgenteAlterarDto,
  FichaAgenteHistoricoListarDto,
  FichaAgenteRecuperadaDto,
  FichaAgenteRestaurarDto,
  FichaAgenteRevisaoDto,
  FichaAgenteRevisoesDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";
import { firstValueFrom, map, type Observable } from "rxjs";

import { environment } from "../../../environments/environment";
import { ERROS_TRATADOS_NA_TELA } from "../../core/interceptors/error-handler.interceptor";
import { SEM_INDICADOR } from "../../core/interceptors/loading.interceptor";
import {
  FalhaSincronia,
  type MotivoFalha,
  type TransporteFicha,
} from "./sincronia/sincronia-ficha";

/** Falhas que a própria ficha mostra: a mudança segue na tela, e um toast por tentativa atrapalha. */
const FALHAS_DA_SINCRONIA = [0, 400, 401, 403, 404, 409, 500, 502, 503, 504];

function descobrirMotivo(status: number): MotivoFalha {
  if (status === 401 || status === 403 || status === 404) return "SEM_ACESSO";
  if (status === 409) return "DESATUALIZADA";
  return status >= 400 && status < 500 ? "RECUSADA" : "SEM_CONEXAO";
}

/** Pedidos da ficha de agente 5.0.0 (`ficha/agente`, m13-05). */
@Injectable({ providedIn: "root" })
export class FichaAgenteService implements TransporteFicha {
  private readonly http = inject(HttpClient);
  private readonly rota = `${environment.apiBase}/ficha/agente`;
  private readonly calado = {
    context: new HttpContext()
      .set(ERROS_TRATADOS_NA_TELA, FALHAS_DA_SINCRONIA).set(SEM_INDICADOR, true),
  };

  criar(ficha: AgenteFichaDto): Observable<FichaAgenteRecuperadaDto> {
    return this.http
      .post<StandardResponse<FichaAgenteRecuperadaDto>>(this.rota, { ficha })
      .pipe(map((resposta) => resposta.dados as FichaAgenteRecuperadaDto));
  }

  listarHistorico(
    { id, antesDe }: FichaAgenteHistoricoListarDto,
  ): Observable<FichaAgenteRevisaoDto[]> {
    return this.http
      .get<StandardResponse<FichaAgenteRevisaoDto[]>>(`${this.rota}/${id}/historico`, {
        params: antesDe === undefined ? {} : { antesDe },
      })
      .pipe(map((resposta) => resposta.dados as FichaAgenteRevisaoDto[]));
  }

  restaurar({ id, ...dto }: FichaAgenteRestaurarDto): Observable<FichaAgenteRevisoesDto> {
    return this.http
      .post<StandardResponse<FichaAgenteRevisoesDto>>(`${this.rota}/${id}/restaurar`, dto)
      .pipe(map((resposta) => resposta.dados as FichaAgenteRevisoesDto));
  }

  readonly abrir: TransporteFicha["abrir"] = (id) =>
    this.pedir(this.http.get<StandardResponse<FichaAgenteRecuperadaDto>>(
      `${this.rota}/${id}`, this.calado,
    ));

  readonly enviar: TransporteFicha["enviar"] = ({ id, ...dto }: FichaAgenteAlterarDto) =>
    this.pedir(this.http.post<StandardResponse<FichaAgenteRevisoesDto>>(
      `${this.rota}/${id}/mudancas`, dto, this.calado,
    ));

  readonly buscar: TransporteFicha["buscar"] = ({ id, depoisDe }) =>
    this.pedir(this.http.get<StandardResponse<FichaAgenteRevisoesDto>>(
      `${this.rota}/${id}/mudancas`, { ...this.calado, params: { depoisDe } },
    ));

  private async pedir<TDados>(pedido: Observable<StandardResponse<TDados>>): Promise<TDados> {
    try {
      return (await firstValueFrom(pedido)).dados as TDados;
    } catch (erro: unknown) {
      if (!(erro instanceof HttpErrorResponse)) throw erro;
      const { mensagem } = (erro.error ?? {}) as Partial<StandardResponse<unknown>>;
      throw new FalhaSincronia(descobrirMotivo(erro.status), mensagem ?? "");
    }
  }
}
