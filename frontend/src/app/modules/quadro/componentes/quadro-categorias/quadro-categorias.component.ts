import { Component, computed, input, linkedSignal, output, signal } from '@angular/core';

import type { QuadroCategoriaDto, QuadroDto } from '@contratados-rpg/shared/dtos/quadro';
import type { TipoQuadroCategoriaCorEnum } from '@contratados-rpg/shared/enums';
import {
  QUADRO_CATEGORIA_NOME_MAXIMO,
  QUADRO_CATEGORIAS_MAXIMO,
} from '@contratados-rpg/shared/validators';

import { Icone } from '../../../../shared/icone/icone.component';
import { Tooltip } from '../../../../shared/tooltip/tooltip.directive';
import { Botao } from '../../../../shared/ui/botao/botao.component';
import { BotaoIcone } from '../../../../shared/ui/botao-icone/botao-icone.component';
import { Campo } from '../../../../shared/ui/campo/campo.component';
import { Cartao } from '../../../../shared/ui/cartao/cartao.component';
import { SegmentadoItem } from '../../../../shared/ui/segmentado/segmentado-item.component';
import { Segmentado } from '../../../../shared/ui/segmentado/segmentado.component';
import {
  CORES_DE_CATEGORIA,
  ROTULO_COR,
  corLivre,
  proximaCor,
} from '../../quadro-apresentacao';

/**
 * Painel "Categorias" (`quadro-02`): quem edita o quadro cria, renomeia, troca a cor (da paleta
 * fixa) e exclui; em só leitura, a lista com a contagem.
 */
@Component({
  selector: 'app-quadro-categorias',
  imports: [Botao, BotaoIcone, Campo, Cartao, Icone, Segmentado, SegmentadoItem, Tooltip],
  templateUrl: './quadro-categorias.component.html',
  styleUrl: './quadro-categorias.component.scss',
})
export class QuadroCategorias {
  readonly quadro = input.required<QuadroDto>();
  readonly editavel = input(false);

  readonly fechar = output<void>();
  readonly criar = output<{ readonly nome: string; readonly cor: TipoQuadroCategoriaCorEnum }>();
  readonly alterar = output<{
    readonly id: number;
    readonly nome: string;
    readonly cor: TipoQuadroCategoriaCorEnum;
  }>();
  readonly excluir = output<QuadroCategoriaDto>();

  protected readonly nomeMaximo = QUADRO_CATEGORIA_NOME_MAXIMO;
  protected readonly cores = CORES_DE_CATEGORIA;
  protected readonly rotulos = ROTULO_COR;

  protected readonly linhas = computed(() => {
    const quadro = this.quadro();
    return quadro.categorias.map((categoria) => ({
      categoria,
      quantidade: quadro.lugares.filter((lugar) => lugar.categoriaId === categoria.id).length,
    }));
  });

  protected readonly nome = signal('');
  protected readonly erro = signal<string | null>(null);
  /** Começa na primeira cor sem uso e acompanha as categorias criadas. */
  protected readonly cor = linkedSignal(() => corLivre(this.quadro().categorias));
  protected readonly cheio = computed(
    () => this.quadro().categorias.length >= QUADRO_CATEGORIAS_MAXIMO,
  );

  protected digitar(evento: Event): void {
    this.nome.set((evento.target as HTMLInputElement).value);
    this.erro.set(null);
  }

  protected confirmarNova(): void {
    const nome = this.nome().trim();
    if (!nome) {
      this.erro.set('Dê um nome à categoria.');
      return;
    }
    if (this.repetida(nome)) {
      this.erro.set('Já existe uma categoria com esse nome.');
      return;
    }
    this.criar.emit({ nome, cor: this.cor() });
    this.nome.set('');
  }

  /** Renomear grava ao sair do campo ou com Enter; nome vazio ou repetido volta ao anterior. */
  protected renomear(categoria: QuadroCategoriaDto, evento: Event): void {
    const campo = evento.target as HTMLInputElement;
    const nome = campo.value.trim();
    if (!nome || (nome !== categoria.nome && this.repetida(nome, categoria.id))) {
      campo.value = categoria.nome;
      return;
    }
    if (nome !== categoria.nome) {
      this.alterar.emit({ id: categoria.id, nome, cor: categoria.cor });
    }
  }

  protected trocarCor(categoria: QuadroCategoriaDto): void {
    this.alterar.emit({
      id: categoria.id,
      nome: categoria.nome,
      cor: proximaCor(categoria.cor),
    });
  }

  private repetida(nome: string, ignorar?: number): boolean {
    const alvo = nome.toLocaleLowerCase('pt-BR');
    return this.quadro().categorias.some(
      (categoria) =>
        categoria.id !== ignorar && categoria.nome.toLocaleLowerCase('pt-BR') === alvo,
    );
  }
}
