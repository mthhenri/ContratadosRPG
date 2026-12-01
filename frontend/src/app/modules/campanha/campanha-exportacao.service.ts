import { Injectable, inject } from '@angular/core';
import { strToU8, zipSync } from 'fflate';
import {
  type Observable,
  catchError,
  from,
  map,
  mergeMap,
  of,
  switchMap,
  tap,
  throwError,
  toArray,
} from 'rxjs';

import type { FichaResumoDto } from '@contratados-rpg/shared/dtos/ficha';
import { TipoFichaEnum } from '@contratados-rpg/shared/enums';

import { NotificacaoService } from '../../shared/ui/notificacao/notificacao.service';
import {
  type FichaArquivo,
  montarAgenteExportado,
  normalizarNomeArquivo,
  serializarFichaExportada,
} from '../ficha/ficha-arquivo-json';
import { FichaArquivoJsonService } from '../ficha/ficha-arquivo-json.service';
import { FichaService } from '../ficha/ficha.service';
import { montarEntradasZipFichas, nomeArquivoCampanhaZip } from './campanha-exportacao.util';

/** Leituras simultâneas: a campanha inteira sem disparar dezenas de requisições de uma vez. */
const LEITURAS_SIMULTANEAS = 4;

/**
 * ZIP com todas as fichas da campanha (`campanha-exportar-fichas-zip`), montado no navegador pelas
 * rotas de leitura de sempre — a permissão continua sendo a delas. Tudo ou nada: se uma ficha falha,
 * nada é baixado, para o mestre não analisar uma campanha incompleta sem saber.
 */
@Injectable({ providedIn: 'root' })
export class CampanhaExportacaoService {
  private readonly fichaService = inject(FichaService);
  private readonly arquivoJson = inject(FichaArquivoJsonService);
  private readonly notificacao = inject(NotificacaoService);

  exportar(campanhaId: number, nomeCampanha: string, agora: Date = new Date()): Observable<void> {
    return this.fichaService.listarFichas(campanhaId).pipe(
      switchMap((resumos) => this.lerTodas(resumos, agora)),
      tap((fichas) => this.entregar(fichas, nomeCampanha, agora)),
      map(() => undefined),
    );
  }

  private lerTodas(
    resumos: readonly FichaResumoDto[],
    agora: Date,
  ): Observable<FichaArquivo[]> {
    if (resumos.length === 0) {
      return of([]);
    }
    return from(resumos).pipe(
      mergeMap(
        (resumo, ordem) =>
          this.ler(resumo, agora).pipe(
            map((ficha) => ({ ordem, ficha })),
            catchError((erro: unknown) => {
              this.notificacao.notificar({
                severidade: 'erro',
                resumo: 'Exportação cancelada',
                detalhe: `Não foi possível ler "${resumo.nome}". Nenhum arquivo foi baixado.`,
              });
              return throwError(() => erro);
            }),
          ),
        LEITURAS_SIMULTANEAS,
      ),
      toArray(),
      // A ordem da listagem decide quem fica sem sufixo, não a ordem em que as respostas chegaram.
      map((lidas) => lidas.sort((a, b) => a.ordem - b.ordem).map((lida) => lida.ficha)),
    );
  }

  private ler(resumo: FichaResumoDto, agora: Date): Observable<FichaArquivo> {
    if (resumo.tipo === TipoFichaEnum.CRIATURA || resumo.tipo === TipoFichaEnum.NPC) {
      return this.arquivoJson.recuperar(resumo.id, resumo.tipo, agora);
    }
    return this.fichaService
      .recuperarFicha(resumo.id)
      .pipe(map((ficha) => montarAgenteExportado(ficha, agora)));
  }

  private entregar(fichas: readonly FichaArquivo[], nomeCampanha: string, agora: Date): void {
    if (fichas.length === 0) {
      this.notificacao.notificar({
        severidade: 'aviso',
        resumo: 'Nada para exportar',
        detalhe: 'A campanha ainda não tem fichas.',
      });
      return;
    }
    const entradas = Object.entries(montarEntradasZipFichas(fichas)).map(
      ([caminho, ficha]) => [caminho, strToU8(serializarFichaExportada(ficha))] as const,
    );
    const zip = zipSync(Object.fromEntries(entradas));
    this.arquivoJson.baixarArquivo(
      new Blob([new Uint8Array(zip)], { type: 'application/zip' }),
      nomeArquivoCampanhaZip(normalizarNomeArquivo(nomeCampanha), agora),
    );
    this.notificacao.notificar({
      severidade: 'sucesso',
      resumo: 'Campanha exportada',
      detalhe: `${fichas.length} ${fichas.length === 1 ? 'ficha' : 'fichas'} no arquivo.`,
    });
  }
}
