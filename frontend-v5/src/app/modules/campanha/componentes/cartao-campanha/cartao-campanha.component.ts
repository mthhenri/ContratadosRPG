import { Component, computed, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import type { CampanhaResumoDto } from "@contratados-rpg/shared/dtos/campanha";
import { TipoCampanhaMembroPapelEnum } from "@contratados-rpg/shared/enums";

import { Icone } from "../../../../shared/icone/icone.component";
import { BarraRecurso } from "../../../../shared/ui/barra-recurso/barra-recurso.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import type { AgenteListado } from "../../../ficha/acervo.service";
import { Retrato } from "../../../ficha/componentes/retrato/retrato.component";
import { nomearFormacao } from "../../../ficha/formacao";
import { CopiadorDeCodigo } from "../../copiar-codigo";
import { dizerHaQuantoTempo } from "../../ha-quanto-tempo";

/** Quantos rostos cabem lado a lado no cartão. */
const ROSTOS_A_VISTA = 4;

const ETIQUETA: Readonly<Record<TipoCampanhaMembroPapelEnum, string>> = {
  [TipoCampanhaMembroPapelEnum.MESTRE]: "Você é o Mestre",
  [TipoCampanhaMembroPapelEnum.JOGADOR]: "Você joga",
  [TipoCampanhaMembroPapelEnum.ESPECTADOR]: "Você assiste",
};

/** Uma campanha na lista. */
@Component({
  selector: "app-cartao-campanha",
  imports: [BarraRecurso, Botao, Cartao, Icone, Retrato, RouterLink],
  templateUrl: "./cartao-campanha.component.html",
  styleUrl: "./cartao-campanha.component.scss",
})
export class CartaoCampanha {
  readonly campanha = input.required<CampanhaResumoDto>();
  /** O relógio da lista, para o "há 3 min" andar sem nova leitura. */
  readonly agora = input.required<number>();
  /** As fichas a mostrar: o esquadrão, para o Mestre; as próprias, para quem joga. */
  readonly agentes = input<readonly AgenteListado[]>([]);

  protected readonly copiador = inject(CopiadorDeCodigo);
  protected readonly etiqueta = computed(() => ETIQUETA[this.campanha().papel]);
  protected readonly mestre = computed(
    () => this.campanha().papel === TipoCampanhaMembroPapelEnum.MESTRE);
  protected readonly rota = computed(() => {
    const { id, papel } = this.campanha();
    return ["/campanhas", id, ...(papel === TipoCampanhaMembroPapelEnum.ESPECTADOR ? ["espectador"] : [])];
  });
  protected readonly alterada = computed(() =>
    dizerHaQuantoTempo(Date.parse(this.campanha().alteradoEm), this.agora()));
  protected readonly contagem = computed(() => {
    const { totalMembros, totalFichas } = this.campanha();
    return `${totalMembros} ${totalMembros === 1 ? "membro" : "membros"}, `
      + `${totalFichas} ${totalFichas === 1 ? "ficha" : "fichas"}`;
  });
  protected readonly rostos = computed(() =>
    this.mestre() ? this.agentes().slice(0, ROSTOS_A_VISTA) : []);
  protected readonly demais = computed(() =>
    this.mestre() ? Math.max(0, this.agentes().length - ROSTOS_A_VISTA) : 0);
  protected readonly minha = computed(() => (this.mestre() ? null : this.agentes()[0] ?? null));
  protected readonly formacao = computed(() => {
    const minha = this.minha();
    return minha && `${nomearFormacao(minha.formacao)}, nível ${minha.nivel}`;
  });
  /** Sem a ficha carregada, o que a própria lista sabe dela. */
  protected readonly minhaEmTexto = computed(() => {
    const resumo = this.campanha().minhaFichaResumo;
    return this.minha() === null && resumo
      ? `${resumo.nome} · Vida ${resumo.vidaAtual}/${resumo.vidaMaxima ?? "—"}`
      : null;
  });
}
