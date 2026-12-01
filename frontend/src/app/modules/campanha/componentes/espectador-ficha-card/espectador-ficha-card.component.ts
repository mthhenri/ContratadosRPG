import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, input, output } from '@angular/core';
import type { ArquetipoEnum, ClasseEnum } from '@contratados-rpg/shared/enums';
import type { RolagemResumoDto } from '@contratados-rpg/shared/dtos/rolagem';

import { BarraRecurso } from '../../../../shared/ui/barra-recurso/barra-recurso.component';
import { BotaoIcone } from '../../../../shared/ui/botao-icone/botao-icone.component';
import { Icone } from '../../../../shared/icone/icone.component';
import { Tooltip } from '../../../../shared/tooltip/tooltip.directive';
import { PreviewAvatar } from '../../../../shared/preview-avatar/preview-avatar.directive';
import type { ItemFicha } from '../../campanha-equipe.util';
import { IdentidadeClasse } from '../../../ficha/componentes/identidade-classe/identidade-classe.component';

/**
 * Recorte de ficha que o cartão realmente lê — um subconjunto de `ItemFicha` (todo `ItemFicha` serve),
 * para o NPC da campanha do mestre (m4-15) usar o mesmo cartão sem fabricar condições/patente.
 * `donoNome` é a linha superior do cartão: o dono no Esquadrão (`fichasEsquadrao` de
 * `CampanhaDetalhe`), a categoria no NPC (que pertence ao mestre, não a um jogador).
 */
export type EspectadorFichaCardDados = Pick<
  ItemFicha,
  | 'id'
  | 'usuarioId'
  | 'imagemUrl'
  | 'cor'
  | 'nome'
  | 'classeTexto'
  | 'vidaAtual'
  | 'vidaMaxima'
  | 'energiaAtual'
  | 'energiaMaxima'
  | 'critico'
  | 'defesa'
  | 'esquiva'
  | 'bloqueio'
  | 'contraAtaque'
> & {
  readonly donoNome: string;
  /** Só agentes têm classe: o NPC leva o nível em `classeTexto` e fica sem ícone de identidade. */
  readonly classe?: ClasseEnum;
  readonly arquetipo?: ArquetipoEnum | null;
};

/**
 * Cartão de ficha do Painel do espectador (m8-07) — análogo aprovado `.detalhe__ficha-card`
 * (Esquadrão da visão de mestre): avatar quadrado à esquerda, identidade/recursos/reações à
 * direita, faixa "Última rolagem" full-width no rodapé. Sem nenhum controle de escrita por padrão:
 * sem steppers de vitalidade, sem condições/patente/identidade (v2, fora de escopo — ver spec da
 * task). `app-barra-recurso` (`ui-16`) nasce sem `[editavel]`, que já é `false` por padrão.
 *
 * "Última rolagem" (entregável 7) é derivada no cliente pela página-mãe (primeira ocorrência do
 * `fichaId` no feed paginado já carregado) — este componente só formata o que recebe, nunca busca
 * nada sozinho. `ultimaRolagemTempo` chega já formatado (`rotuloRelativo`, mesmo relógio do feed)
 * para não duplicar o `agora` que recomputa o tempo relativo.
 *
 * `[mostrarAcoes]` (`campanha-detalhe-mestre-coluna-acoes.spec.md`, entregável 3) — `false` por
 * padrão, comportamento original do espectador inalterado. O mestre liga para reusar este cartão
 * no Esquadrão em vez de duplicar a receita visual: ganha o ícone "Abrir ficha" sobre o avatar e o
 * gatilho do menu "⋯". O dropdown do menu em si (duplicar/remover/excluir) fica por conta do
 * consumidor — mesmo motivo do antigo `menuFichaAberto` de `CampanhaDetalhe`: o grid do Esquadrão
 * tem `overflow`+`mask-image` (`appOverflowFade`), que recortaria um dropdown filho na pintura
 * mesmo sendo `position: fixed`; ele precisa morar na raiz do template do consumidor.
 */
@Component({
  selector: 'app-espectador-ficha-card',
  imports: [NgTemplateOutlet, IdentidadeClasse, BarraRecurso, BotaoIcone, Icone, Tooltip, PreviewAvatar],
  templateUrl: './espectador-ficha-card.component.html',
  styleUrl: './espectador-ficha-card.component.scss',
})
export class EspectadorFichaCard {
  readonly ficha = input.required<EspectadorFichaCardDados>();
  /** `null` sem rolagem daquela ficha na página do feed já carregada (nunca "nunca rolou"). */
  readonly ultimaRolagem = input<RolagemResumoDto | null>(null);
  /** Tempo relativo já formatado (ex.: "há 8s") — `null` junto com `ultimaRolagem` nula. */
  readonly ultimaRolagemTempo = input<string | null>(null);

  /** Mesmo realce de ResultadoRolagem: apresenta as marcas recebidas, sem recalcular a regra. */
  protected readonly ultimaRolagemCritica = computed(() => {
    const resultado = this.ultimaRolagem()?.resultado;
    return (
      resultado?.critico === true ||
      (resultado?.dados.some((dado) => (dado.criticos ?? 0) > 0) ?? false)
    );
  });

  /** Modo interativo — `false` por padrão (espectador, só leitura). */
  readonly mostrarAcoes = input(false);
  /**
   * Com `mostrarAcoes`, liga o gatilho do menu "⋯" — `true` por padrão (Esquadrão). O painel da
   * cena sem iniciativa (m7-24) só abre a ficha e não tem menu: desliga para não deixar um "⋯" mudo.
   */
  readonly mostrarMenu = input(true);
  /** Barra de Energia — `false` no NPC Civil, que não tem Energia (m4-15); nada é exibido no lugar. */
  readonly mostrarEnergia = input(true);
  /** Se o menu "⋯" DESTE cartão está aberto — controlado pelo pai, como o antigo `menuFichaAberto`. */
  readonly menuAberto = input(false);
  /** Ampliação por mouse, inclusive para espectadores (decisão do autor na UI-40). */
  readonly mostrarPreviewAvatar = input(true);
  /**
   * Faixa "Última rolagem" no rodapé (ui-45). O mestre a desliga na campanha — lá a rolagem vive só
   * no histórico ao lado; espectador e cena continuam com ela.
   */
  readonly mostrarUltimaRolagem = input(true);
  /** Retrato menor (72px) para a grade densa da campanha do mestre (ui-45). */
  readonly compacto = input(false);
  /**
   * Retrato em destaque (Investigação do mestre): foto na largura do cartão, nome e recursos; sem
   * dono, classe, menu nem última rolagem. As defesas só com `mostrarDefesas`.
   */
  readonly retrato = input(false);
  readonly mostrarDefesas = input(false);

  readonly abrirFicha = output<void>();
  readonly alternarMenu = output<MouseEvent>();
}
