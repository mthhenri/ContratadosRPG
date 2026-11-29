import { Injectable, inject } from '@angular/core';
import { Observable, catchError, filter, map, merge, of, startWith, switchMap } from 'rxjs';

import type { CenaResumoDto } from '@contratados-rpg/shared/dtos/cena';
import { CenaStatusEnum } from '@contratados-rpg/shared/enums';

import { TempoRealService } from '../../../../core/services/tempo-real.service';
import { CenaService } from '../../../cena/cena.service';
import { CampanhaProjecaoService } from '../../campanha-projecao.service';

/**
 * A cena ao vivo da campanha, para o andar "Ir para" (ui-46) das telas que não a carregam por
 * conta própria (ficha, Biblioteca, cenas, Iniciativa). Mesma receita de
 * `CampanhaDetalheDados.observarCenaAtiva`: o evento de cena, a reconexão e o ingresso na sala só
 * invalidam a leitura; quem decide o que o usuário vê é a leitura autorizada.
 *
 * Serviço próprio (e não código dentro do componente) para os testes das telas trocarem a leitura
 * por um `of(null)` sem montar os streams de tempo real.
 */
@Injectable({ providedIn: 'root' })
export class CampanhaCenaAtivaService {
  private readonly cenaService = inject(CenaService);
  private readonly projecaoService = inject(CampanhaProjecaoService);
  private readonly tempoReal = inject(TempoRealService);

  /** O espectador lê pela projeção dele; mestre e jogador, pela lista de cenas (já recortada). */
  observar(campanhaId: number, espectador: boolean): Observable<CenaResumoDto | null> {
    const buscar = (): Observable<CenaResumoDto | null> =>
      espectador
        ? this.projecaoService.recuperarCenaAtivaPainelEspectador(campanhaId).pipe(
            map((cena) =>
              cena
                ? { id: cena.id, nome: cena.nome, tipo: cena.tipo, status: cena.status, temEncontro: cena.encontro !== null }
                : null,
            ),
          )
        : this.cenaService
            .listarPorCampanha(campanhaId)
            .pipe(map((cenas) => cenas.find((cena) => cena.status === CenaStatusEnum.ATIVA) ?? null));
    return merge(
      this.tempoReal.cenaAlterada$.pipe(filter((evento) => evento.campanhaId === campanhaId)),
      this.tempoReal.reconexao$,
      this.tempoReal.campanhaIngressada$.pipe(filter((id) => id === campanhaId)),
    ).pipe(
      startWith(undefined),
      switchMap(() => buscar().pipe(catchError(() => of(null)))),
    );
  }
}
