import { Component, computed, input, output, signal } from '@angular/core';

import type { DocumentoLeitura } from '../../../documento/componentes/leitor-documento/leitor-documento.component';
import { LeitorDocumento } from '../../../documento/componentes/leitor-documento/leitor-documento.component';
import { Botao } from '../../../../shared/ui/botao/botao.component';
import { Icone } from '../../../../shared/icone/icone.component';
import { BotaoIcone } from '../../../../shared/ui/botao-icone/botao-icone.component';
import { Chip } from '../../../../shared/ui/chip/chip.component';
import { Esqueleto } from '../../../../shared/ui/esqueleto/esqueleto.component';

/**
 * O palco da cena de Investigação (`quadro-07`): o cartão "● No palco" que flutua sobre o canto do
 * quadro e mostra o documento que o mestre apresentou. Só apresenta — quem busca o documento e
 * decide o que fazer ao "Tirar" é o host. Sem documento, o mestre vê o palco livre (com a dica de
 * apresentar) e os demais não veem cartão nenhum: o palco aparece sozinho quando algo é apresentado.
 */
@Component({
  selector: 'app-cena-palco',
  imports: [Botao, BotaoIcone, Chip, Esqueleto, Icone, LeitorDocumento],
  templateUrl: './cena-palco.component.html',
  styleUrl: './cena-palco.component.scss',
  host: { '[class.cena-palco--vazio]': '!ocupado()' },
})
export class CenaPalco {
  /** O documento completo (texto ou foto); `null` enquanto carrega ou com o palco livre. */
  readonly documento = input<DocumentoLeitura | null>(null);
  /** Há algo no palco, mesmo que o conteúdo ainda esteja carregando. */
  readonly ocupado = input(false);
  readonly carregando = input(false);
  readonly erro = input(false);
  /** O mestre vê "Tirar" e o palco livre; os demais, "Mestre apresentou". */
  readonly podeTirar = input(false);
  /** Cena encerrada: o mestre só lê. */
  readonly somenteLeitura = input(false);
  /** Mostra o botão de minimizar o cartão (tela do mestre). */
  readonly minimizavel = input(false);

  readonly tirar = output<void>();
  readonly minimizar = output<void>();
  readonly tentarNovamente = output<void>();

  /** No celular o palco é uma aba: livre, ele diz que está livre em vez de ficar em branco. */
  protected readonly celular = signal(globalThis.matchMedia?.('(max-width: 560px)').matches ?? false);

  /** O mestre vê o palco mesmo livre; quem só olha, só quando há algo (ou na aba do celular). */
  protected readonly visivel = computed(() => this.ocupado() || this.podeTirar() || this.celular());
  protected readonly titulo = computed(() => this.documento()?.titulo ?? null);
}
