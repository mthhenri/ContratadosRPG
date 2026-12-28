import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import type {
  QuadroCategoriaAlteradaDto,
  QuadroCategoriaAlterarDto,
  QuadroCategoriaCriadaDto,
  QuadroCategoriaCriarDto,
  QuadroDocumentoReveladoDto,
  QuadroDocumentoRevelarDto,
  QuadroDto,
  QuadroFioAlteradoDto,
  QuadroFioAlterarDto,
  QuadroFioCriadoDto,
  QuadroFioCriarDto,
  QuadroLugarCategoriaAlteradaDto,
  QuadroLugarCategoriaAlterarDto,
  QuadroLugarCriadoDto,
  QuadroLugarCriarDto,
  QuadroLugarMestreCriadoDto,
  QuadroLugarMestreCriarDto,
  QuadroLugarPosicaoAlteradaDto,
  QuadroLugarPosicaoAlterarDto,
  QuadroLugarQuandoAlteradoDto,
  QuadroLugarQuandoAlterarDto,
  QuadroNotaAlteradaDto,
  QuadroNotaAlterarDto,
  QuadroNotaCriadaDto,
  QuadroNotaCriarDto,
  QuadroPaginaCriadaDto,
  QuadroPaginaCriarDto,
  QuadroZonaAlteradaDto,
  QuadroZonaAlterarDto,
  QuadroZonaCriadaDto,
  QuadroZonaCriarDto,
} from '@contratados-rpg/shared/dtos/quadro';
import type { StandardResponse } from '@contratados-rpg/shared/interfaces';

import { environment } from '../../../environments/environment';

/**
 * Cliente HTTP do quadro de investigação (`quadro-02`), um método por rota da `quadro-01`. Só
 * transporte: nenhuma rota escolhe o quadro — o backend decide pelo papel de quem pede (§14).
 */
@Injectable({ providedIn: 'root' })
export class QuadroService {
  private readonly httpClient = inject(HttpClient);

  private baseCampanha(campanhaId: number): string {
    return `${environment.apiBase}/campanha/${campanhaId}`;
  }

  private rota(recurso: 'nota' | 'lugar' | 'fio' | 'zona' | 'categoria', id: number): string {
    return `${environment.apiBase}/quadro-${recurso}/${id}`;
  }

  /** O quadro do cargo de quem pede. */
  recuperarQuadro(campanhaId: number): Observable<QuadroDto> {
    return this.obter(`${this.baseCampanha(campanhaId)}/quadro`);
  }

  /** O quadro dos jogadores — o caminho do mestre até ele, em só leitura. */
  recuperarQuadroJogadores(campanhaId: number): Observable<QuadroDto> {
    return this.obter(`${this.baseCampanha(campanhaId)}/quadro-jogadores`);
  }

  /** O quadro dos jogadores como um jogador o vê, com os privados dele — só para o mestre. */
  recuperarQuadroJogadoresPrevia(campanhaId: number, usuarioAlvoId: number): Observable<QuadroDto> {
    return this.obter(`${this.baseCampanha(campanhaId)}/quadro-jogadores/previa/${usuarioAlvoId}`);
  }

  criarNota(dto: QuadroNotaCriarDto): Observable<QuadroNotaCriadaDto> {
    return this.criar(`${this.baseCampanha(dto.campanhaId)}/quadro-nota`, dto);
  }

  alterarNota(dto: QuadroNotaAlterarDto): Observable<QuadroNotaAlteradaDto> {
    return this.alterar(this.rota('nota', dto.id), dto);
  }

  /** "+ Página": compartilhada no quadro dos jogadores, privada no do mestre. */
  criarPagina(dto: QuadroPaginaCriarDto): Observable<QuadroPaginaCriadaDto> {
    return this.criar(`${this.baseCampanha(dto.campanhaId)}/quadro-pagina`, dto);
  }

  criarLugar(dto: QuadroLugarCriarDto): Observable<QuadroLugarCriadoDto> {
    return this.criar(`${this.baseCampanha(dto.campanhaId)}/quadro-lugar`, dto);
  }

  /** "Revelar no quadro" (`quadro-08`): só o mestre; revela e prende no quadro dos jogadores. */
  revelarDocumento(dto: QuadroDocumentoRevelarDto): Observable<QuadroDocumentoReveladoDto> {
    return this.criar(`${environment.apiBase}/quadro-documento/${dto.documentoId}/revelar`, {});
  }

  criarLugarMestre(dto: QuadroLugarMestreCriarDto): Observable<QuadroLugarMestreCriadoDto> {
    return this.criar(`${this.rota('lugar', dto.id)}/mestre`, dto);
  }

  alterarPosicaoLugar(
    dto: QuadroLugarPosicaoAlterarDto,
  ): Observable<QuadroLugarPosicaoAlteradaDto> {
    return this.alterar(`${this.rota('lugar', dto.id)}/posicao`, dto);
  }

  /** "Quando" e linha do tempo (`quadro-09`). */
  alterarQuandoLugar(dto: QuadroLugarQuandoAlterarDto): Observable<QuadroLugarQuandoAlteradoDto> {
    return this.alterar(`${this.rota('lugar', dto.id)}/quando`, dto);
  }

  alterarCategoriaLugar(
    dto: QuadroLugarCategoriaAlterarDto,
  ): Observable<QuadroLugarCategoriaAlteradaDto> {
    return this.alterar(`${this.rota('lugar', dto.id)}/categoria`, dto);
  }

  removerLugar(id: number): Observable<void> {
    return this.remover(this.rota('lugar', id));
  }

  criarFio(dto: QuadroFioCriarDto): Observable<QuadroFioCriadoDto> {
    return this.criar(`${this.baseCampanha(dto.campanhaId)}/quadro-fio`, dto);
  }

  alterarFio(dto: QuadroFioAlterarDto): Observable<QuadroFioAlteradoDto> {
    return this.alterar(this.rota('fio', dto.id), dto);
  }

  excluirFio(id: number): Observable<void> {
    return this.remover(this.rota('fio', id));
  }

  criarZona(dto: QuadroZonaCriarDto): Observable<QuadroZonaCriadaDto> {
    return this.criar(`${this.baseCampanha(dto.campanhaId)}/quadro-zona`, dto);
  }

  alterarZona(dto: QuadroZonaAlterarDto): Observable<QuadroZonaAlteradaDto> {
    return this.alterar(this.rota('zona', dto.id), dto);
  }

  excluirZona(id: number): Observable<void> {
    return this.remover(this.rota('zona', id));
  }

  criarCategoria(dto: QuadroCategoriaCriarDto): Observable<QuadroCategoriaCriadaDto> {
    return this.criar(`${this.baseCampanha(dto.campanhaId)}/quadro-categoria`, dto);
  }

  alterarCategoria(dto: QuadroCategoriaAlterarDto): Observable<QuadroCategoriaAlteradaDto> {
    return this.alterar(this.rota('categoria', dto.id), dto);
  }

  excluirCategoria(id: number): Observable<void> {
    return this.remover(this.rota('categoria', id));
  }

  private obter<T>(url: string): Observable<T> {
    return this.httpClient
      .get<StandardResponse<T>>(url)
      .pipe(map((resposta) => resposta.dados as T));
  }

  private criar<T>(url: string, corpo: object): Observable<T> {
    return this.httpClient
      .post<StandardResponse<T>>(url, corpo)
      .pipe(map((resposta) => resposta.dados as T));
  }

  private alterar<T>(url: string, corpo: object): Observable<T> {
    return this.httpClient
      .put<StandardResponse<T>>(url, corpo)
      .pipe(map((resposta) => resposta.dados as T));
  }

  private remover(url: string): Observable<void> {
    return this.httpClient.delete<StandardResponse<null>>(url).pipe(map(() => undefined));
  }
}
