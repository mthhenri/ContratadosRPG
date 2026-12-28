import { inject, Injectable } from "@angular/core";
import { firstValueFrom } from "rxjs";

import { ConfirmacaoService } from "../../shared/ui/confirmacao/confirmacao.service";
import { AcervoService } from "./acervo.service";

/** Duplicar e excluir uma ficha, com a pergunta antes. */
@Injectable({ providedIn: "root" })
export class AcoesFichaService {
  private readonly acervo = inject(AcervoService);
  private readonly confirmacao = inject(ConfirmacaoService);

  /** O número da ficha nova; `null` se quem perguntou desistiu. */
  async duplicar(id: number, nome: string): Promise<number | null> {
    let nova: number | null = null;
    await this.confirmacao.confirmar({
      titulo: "Duplicar ficha",
      mensagem: `Criar outra ficha igual à de ${nome}? A imagem e o histórico não vão junto.`,
      entidade: nome,
      severidade: "padrao",
      rotuloConfirmar: "Duplicar",
      aoConfirmar: async () => {
        nova = (await firstValueFrom(this.acervo.duplicar(id))).id;
      },
    });
    return nova;
  }

  excluir(id: number, nome: string): Promise<boolean> {
    return this.confirmacao.confirmar({
      titulo: "Excluir ficha",
      mensagem: `Excluir ${nome}? Esta ação não pode ser desfeita.`,
      entidade: nome,
      rotuloConfirmar: "Excluir",
      aoConfirmar: () => firstValueFrom(this.acervo.excluir(id)),
    });
  }
}
