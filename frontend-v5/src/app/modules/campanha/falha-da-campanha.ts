import { HttpErrorResponse } from "@angular/common/http";

/** Por que a campanha não abriu. O 409 é a resposta da API a quem é membro de uma campanha 4.1.4. */
export type FalhaDaCampanha = "SEM_ACESSO" | "OUTRA_VERSAO" | "SEM_CONEXAO";

const POR_STATUS: Readonly<Record<number, FalhaDaCampanha>> = {
  403: "SEM_ACESSO", 404: "SEM_ACESSO", 409: "OUTRA_VERSAO",
};

export function lerFalhaDaCampanha(erro: unknown): FalhaDaCampanha {
  return (erro instanceof HttpErrorResponse && POR_STATUS[erro.status]) || "SEM_CONEXAO";
}
