import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import type {
  CalendarioAnexoCriadoDto,
  CalendarioAnexoCriarDto,
  CalendarioEventoAlteradoDto,
  CalendarioEventoAlterarDto,
  CalendarioEventoCriadoDto,
  CalendarioEventoCriarDto,
  CalendarioEventoOcultoAlteradoDto,
  CalendarioHojeAlteradoDto,
  CalendarioRecuperadoDto,
} from '@contratados-rpg/shared/dtos/calendario';
import type { StandardResponse } from '@contratados-rpg/shared/interfaces';

import { environment } from '../../../environments/environment';

/**
 * Cliente HTTP do calendário do mundo do jogo — um método por endpoint do `CalendarioController`.
 * Só transporte: extrai o `dados` do `StandardResponse`. A autoridade é o backend: quem não é mestre
 * nunca recebe um acontecimento oculto nem o título de um anexo que não pode abrir. As datas
 * trafegam como texto `AAAA-MM-DD` (nunca `Date`).
 */
@Injectable({ providedIn: 'root' })
export class CalendarioService {
  private readonly httpClient = inject(HttpClient);

  private baseCampanha(campanhaId: number): string {
    return `${environment.apiBase}/campanha/${campanhaId}/calendario`;
  }

  private readonly baseEvento = `${environment.apiBase}/calendario/evento`;
  private readonly baseAnexo = `${environment.apiBase}/calendario/anexo`;

  /** O calendário na janela `[inicioData, fimData]` (inclusiva), no recorte de quem pede. */
  recuperar(
    campanhaId: number,
    inicioData: string,
    fimData: string,
  ): Observable<CalendarioRecuperadoDto> {
    const parametros = new HttpParams().set('inicio', inicioData).set('fim', fimData);
    return this.httpClient
      .get<StandardResponse<CalendarioRecuperadoDto>>(this.baseCampanha(campanhaId), {
        params: parametros,
      })
      .pipe(map((resposta) => resposta.dados as CalendarioRecuperadoDto));
  }

  alterarHoje(campanhaId: number, hojeData: string | null): Observable<CalendarioHojeAlteradoDto> {
    return this.httpClient
      .put<StandardResponse<CalendarioHojeAlteradoDto>>(`${this.baseCampanha(campanhaId)}/hoje`, {
        hojeData,
      })
      .pipe(map((resposta) => resposta.dados as CalendarioHojeAlteradoDto));
  }

  criarEvento(
    campanhaId: number,
    corpo: Omit<CalendarioEventoCriarDto, 'campanhaId'>,
  ): Observable<CalendarioEventoCriadoDto> {
    return this.httpClient
      .post<StandardResponse<CalendarioEventoCriadoDto>>(
        `${this.baseCampanha(campanhaId)}/evento`,
        corpo,
      )
      .pipe(map((resposta) => resposta.dados as CalendarioEventoCriadoDto));
  }

  alterarEvento(
    id: number,
    corpo: Omit<CalendarioEventoAlterarDto, 'id'>,
  ): Observable<CalendarioEventoAlteradoDto> {
    return this.httpClient
      .put<StandardResponse<CalendarioEventoAlteradoDto>>(`${this.baseEvento}/${id}`, corpo)
      .pipe(map((resposta) => resposta.dados as CalendarioEventoAlteradoDto));
  }

  alterarOcultoEvento(id: number, oculto: boolean): Observable<CalendarioEventoOcultoAlteradoDto> {
    return this.httpClient
      .put<StandardResponse<CalendarioEventoOcultoAlteradoDto>>(`${this.baseEvento}/${id}/oculto`, {
        oculto,
      })
      .pipe(map((resposta) => resposta.dados as CalendarioEventoOcultoAlteradoDto));
  }

  excluirEvento(id: number): Observable<void> {
    return this.httpClient.delete<StandardResponse<void>>(`${this.baseEvento}/${id}`).pipe(map(() => undefined));
  }

  criarAnexo(
    campanhaId: number,
    corpo: Omit<CalendarioAnexoCriarDto, 'campanhaId'>,
  ): Observable<CalendarioAnexoCriadoDto> {
    return this.httpClient
      .post<StandardResponse<CalendarioAnexoCriadoDto>>(
        `${this.baseCampanha(campanhaId)}/anexo`,
        corpo,
      )
      .pipe(map((resposta) => resposta.dados as CalendarioAnexoCriadoDto));
  }

  excluirAnexo(id: number): Observable<void> {
    return this.httpClient.delete<StandardResponse<void>>(`${this.baseAnexo}/${id}`).pipe(map(() => undefined));
  }
}
