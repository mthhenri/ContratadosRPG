import { Component, computed, inject, input, output } from "@angular/core";
import { RouterLink } from "@angular/router";
import type { CampanhaMembroResumoDto } from "@contratados-rpg/shared/dtos/campanha";
import { TipoCampanhaMembroPapelEnum } from "@contratados-rpg/shared/enums";
import { firstValueFrom, type Observable } from "rxjs";

import { Icone } from "../../../../shared/icone/icone.component";
import { Tooltip } from "../../../../shared/tooltip/tooltip.directive";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";
import { ConfirmacaoService } from "../../../../shared/ui/confirmacao/confirmacao.service";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { CampanhaService } from "../../campanha.service";
import { PAPEIS } from "../../papel-membro";
import { Carteirinha } from "../carteirinha/carteirinha.component";

const ORDEM = [
  TipoCampanhaMembroPapelEnum.MESTRE,
  TipoCampanhaMembroPapelEnum.JOGADOR,
  TipoCampanhaMembroPapelEnum.ESPECTADOR,
];

/** Quem está na campanha. O Mestre também muda o papel, remove, passa a campanha
 * adiante e olha a campanha como cada um a vê. */
@Component({
  selector: "app-janela-membros",
  imports: [Botao, BotaoIcone, Carteirinha, Icone, Modal, RouterLink, Tooltip],
  templateUrl: "./janela-membros.component.html",
  styleUrl: "./janela-membros.component.scss",
})
export class JanelaMembros {
  private readonly servico = inject(CampanhaService);
  private readonly confirmacao = inject(ConfirmacaoService);

  readonly campanhaId = input.required<number>();
  readonly membros = input.required<readonly CampanhaMembroResumoDto[]>();
  readonly podeGerir = input.required<boolean>();
  readonly fechou = output<void>();
  readonly mudou = output<void>();

  protected readonly linhas = computed(() =>
    [...this.membros()]
      .sort((um, outro) => ORDEM.indexOf(um.papel) - ORDEM.indexOf(outro.papel)
        || um.nome.localeCompare(outro.nome, "pt-BR"))
      .map((membro) => ({
        membro,
        papel: PAPEIS[membro.papel],
        ehJogador: membro.papel === TipoCampanhaMembroPapelEnum.JOGADOR,
        comoVe: ["/campanhas", this.campanhaId(), ...(
          membro.papel === TipoCampanhaMembroPapelEnum.JOGADOR
            ? ["previa", membro.usuarioId] : ["espectador"])],
        gerivel: this.podeGerir() && membro.papel !== TipoCampanhaMembroPapelEnum.MESTRE,
      })));

  protected passarMestre({ usuarioId, nome }: CampanhaMembroResumoDto): Promise<void> {
    return this.pedir(
      "Passar a campanha",
      `${nome} vira o Mestre desta campanha, e você passa a jogador. Só ${nome} pode devolver.`,
      nome, "Passar", () => this.servico.passarMestre(this.campanhaId(), usuarioId),
    );
  }

  protected trocarPapel({ usuarioId, nome, papel }: CampanhaMembroResumoDto): Promise<void> {
    const novo = papel === TipoCampanhaMembroPapelEnum.JOGADOR
      ? TipoCampanhaMembroPapelEnum.ESPECTADOR
      : TipoCampanhaMembroPapelEnum.JOGADOR;
    const nomeDoPapel = PAPEIS[novo].nome.toLowerCase();
    return this.pedir(
      "Mudar o papel", `${nome} passa a ser ${nomeDoPapel} nesta campanha?`,
      nome, "Mudar", () => this.servico.alterarPapel(this.campanhaId(), usuarioId, novo),
    );
  }

  protected remover({ usuarioId, nome }: CampanhaMembroResumoDto): Promise<void> {
    return this.pedir(
      "Remover da campanha", `Remover ${nome} da campanha?`, nome, "Remover",
      () => this.servico.removerMembro(this.campanhaId(), usuarioId), "perigo",
    );
  }

  private async pedir(
    titulo: string, mensagem: string, entidade: string, rotuloConfirmar: string,
    acao: () => Observable<void>, severidade: "padrao" | "perigo" = "padrao",
  ): Promise<void> {
    const confirmou = await this.confirmacao.confirmar({
      titulo, mensagem, entidade, rotuloConfirmar, severidade,
      aoConfirmar: () => firstValueFrom(acao()),
    });
    if (confirmou) this.mudou.emit();
  }
}
