import { Component, computed, inject, input, output } from "@angular/core";
import type { CampanhaRecuperadaDto } from "@contratados-rpg/shared/dtos/campanha";
import { firstValueFrom } from "rxjs";

import { Icone } from "../../../../shared/icone/icone.component";
import { Tooltip } from "../../../../shared/tooltip/tooltip.directive";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";
import { ConfirmacaoService } from "../../../../shared/ui/confirmacao/confirmacao.service";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { CampanhaService } from "../../campanha.service";
import { CopiadorDeCodigo } from "../../copiar-codigo";

type TipoDeConvite = "jogador" | "espectador";

/** Os dois códigos de convite: copiar e trocar. */
@Component({
  selector: "app-janela-convites",
  imports: [BotaoIcone, Icone, Modal, Tooltip],
  templateUrl: "./janela-convites.component.html",
  styleUrl: "./janela-convites.component.scss",
  providers: [CopiadorDeCodigo],
})
export class JanelaConvites {
  private readonly servico = inject(CampanhaService);
  private readonly confirmacao = inject(ConfirmacaoService);

  readonly campanha = input.required<CampanhaRecuperadaDto>();
  readonly fechou = output<void>();
  readonly trocou = output<void>();

  protected readonly copiador = inject(CopiadorDeCodigo);
  protected readonly convites = computed(() => [
    { tipo: "jogador" as const, codigo: this.campanha().codigoConvite },
    { tipo: "espectador" as const, codigo: this.campanha().codigoConviteEspectador },
  ]);

  protected async trocar(tipo: TipoDeConvite): Promise<void> {
    const { id } = this.campanha();
    const trocou = await this.confirmacao.confirmar({
      titulo: `Trocar o convite de ${tipo}`,
      mensagem: "O código atual deixa de funcionar. Quem ainda não entrou vai precisar do novo.",
      severidade: "padrao",
      rotuloConfirmar: "Trocar",
      aoConfirmar: async () => {
        if (tipo === "jogador") await firstValueFrom(this.servico.trocarConvite(id));
        else await firstValueFrom(this.servico.trocarConviteEspectador(id));
      },
    });
    if (trocou) this.trocou.emit();
  }
}
