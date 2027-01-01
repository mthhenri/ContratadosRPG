// As gavetas da navegação, sem desenho nenhum. A barra do computador e a do celular leem daqui,
// para as duas nunca discordarem.

import { TipoUsuarioEnum } from "@contratados-rpg/shared/enums";

import type { AcaoFicha, CampanhaNavegacao } from "../../../core/services/topbar-contexto.service";
import type { IconeNome } from "../../icone/icone.component";

export interface ItemNavegacao {
  readonly rotulo: string;
  readonly icone: IconeNome;
  /** Para onde leva. Sem rota, o item é uma ação. */
  readonly rota?: (string | number)[];
  readonly acao?: "tema" | "sair";
  /** O que o item faz, quando é uma ação da página. */
  readonly fazer?: () => void;
  readonly perigo?: boolean;
  /** Só marca o item como atual no endereço exato, sem os de baixo dele. */
  readonly exato?: boolean;
  /** Letra miúda ao lado: a versão, em Novidades. */
  readonly nota?: string;
  /** Linha embaixo do rótulo: a ficha aberta, em Fichas. */
  readonly detalhe?: string;
  /** Há algo novo para ver. */
  readonly ponto?: boolean;
  /** Existe na campanha, mas não nesta prévia. */
  readonly indisponivel?: boolean;
}

export interface GavetaNavegacao {
  readonly id: "contratados" | "campanha" | "ficha" | "pessoa";
  readonly titulo: string;
  readonly icone: IconeNome;
  readonly ponto?: boolean;
  /** O tipo da conta, na gaveta da pessoa. */
  readonly tipoConta?: TipoUsuarioEnum;
  readonly itens: readonly ItemNavegacao[];
}

export interface ContextoNavegacao {
  readonly usuario: { readonly nome: string; readonly tipo: TipoUsuarioEnum } | null;
  readonly campanha: CampanhaNavegacao | null;
  readonly ficha: string | null;
  readonly acoesFicha?: readonly AcaoFicha[];
  readonly versao: string;
  readonly versaoNova: boolean;
}

const ICONES_CONTA: Record<TipoUsuarioEnum, IconeNome> = {
  [TipoUsuarioEnum.ADMIN]: "conta-admin",
  [TipoUsuarioEnum.TESTER]: "conta-teste",
  [TipoUsuarioEnum.NORMAL]: "agente",
};

export function montarGavetas(contexto: ContextoNavegacao): GavetaNavegacao[] {
  const { usuario, campanha } = contexto;
  if (!usuario) return [montarPessoa(contexto)];

  return [
    montarContratados(contexto),
    ...(campanha ? [montarCampanha(campanha)] : []),
    ...(contexto.acoesFicha?.length ? [montarFicha(contexto.acoesFicha)] : []),
    montarPessoa(contexto),
  ];
}

/** Os atalhos da barra de baixo do celular: no máximo quatro. O "Mais" não entra aqui. */
export function montarAtalhos(contexto: ContextoNavegacao): ItemNavegacao[] {
  const gavetas = montarGavetas(contexto);
  const campanha = gavetas.find((gaveta) => gaveta.id === "campanha");
  if (campanha) {
    return campanha.itens.filter((item) => item.rotulo !== "Calendário").slice(0, 4);
  }

  if (!contexto.usuario) return [{ rotulo: "Entrar", icone: "entrar", rota: ["/login"] }];

  return gavetas[0].itens.slice(0, 4).map((item) => ({ ...item, detalhe: undefined }));
}

function montarContratados(contexto: ContextoNavegacao): GavetaNavegacao {
  const admin = contexto.usuario?.tipo === TipoUsuarioEnum.ADMIN;

  return {
    id: "contratados",
    titulo: "Contratados",
    icone: "documentos",
    itens: [
      // Dentro de uma campanha, o endereço dela começa igual: só a lista marca "Campanhas".
      {
        rotulo: "Campanhas",
        icone: "campanhas",
        rota: ["/campanhas"],
        exato: contexto.campanha !== null,
      },
      { rotulo: "Fichas", icone: "ficha", rota: ["/fichas"], detalhe: contexto.ficha ?? undefined },
      ...(admin
        ? [{ rotulo: "Área Admin", icone: "conta-admin", rota: ["/admin/usuarios"] } as ItemNavegacao]
        : []),
    ],
  };
}

function montarFicha(itens: readonly AcaoFicha[]): GavetaNavegacao {
  return { id: "ficha", titulo: "Esta ficha", icone: "ficha", itens };
}

// Segue o "Ir para" da coluna de ações: só o Mestre tem Cenas, o espectador passa por
// `/espectador`, e numa prévia parte dos itens fica indisponível.
function montarCampanha(campanha: CampanhaNavegacao): GavetaNavegacao {
  const { id, papel } = campanha;
  const previa = campanha.previa ?? null;
  const espectador = papel === "ESPECTADOR" || previa?.tipo === "espectador";
  const raiz = ["/campanhas", id, ...(espectador ? ["espectador"] : [])];
  const pagina =
    previa?.tipo === "jogador"
      ? ["/campanhas", id, "previa", previa.usuarioAlvoId ?? ""]
      : raiz;

  return {
    id: "campanha",
    titulo: campanha.nome,
    icone: "campanhas",
    itens: [
      { rotulo: "Campanha", icone: "visao-geral", rota: pagina, exato: true },
      ...(papel === "MESTRE" && !previa
        ? [{ rotulo: "Cenas", icone: "cenas", rota: ["/campanhas", id, "cenas"] } as ItemNavegacao]
        : []),
      {
        rotulo: "Quadro",
        icone: "quadro",
        rota: [...raiz, "quadro"],
        indisponivel: previa?.tipo === "jogador",
      },
      {
        rotulo: "Biblioteca",
        icone: "biblioteca",
        rota: [...raiz, "documentos"],
        indisponivel: previa !== null,
      },
      {
        rotulo: "Calendário",
        icone: "calendario",
        rota: [...raiz, "calendario"],
        indisponivel: previa !== null,
      },
    ],
  };
}

function montarPessoa(contexto: ContextoNavegacao): GavetaNavegacao {
  const { usuario, versao, versaoNova } = contexto;
  const novidades: ItemNavegacao = {
    rotulo: "Novidades",
    icone: "anotacoes",
    rota: ["/patchnotes"],
    nota: `v${versao}`,
    ponto: versaoNova,
  };
  const tema: ItemNavegacao = { rotulo: "Tema", icone: "tema", acao: "tema" };

  if (!usuario) {
    return {
      id: "pessoa",
      titulo: "Conta",
      icone: "entrar",
      ponto: versaoNova,
      itens: [{ rotulo: "Entrar", icone: "entrar", rota: ["/login"] }, novidades, tema],
    };
  }

  return {
    id: "pessoa",
    titulo: usuario.nome,
    icone: ICONES_CONTA[usuario.tipo],
    tipoConta: usuario.tipo,
    ponto: versaoNova,
    itens: [
      { rotulo: "Perfil", icone: "agente", rota: ["/perfil"] },
      novidades,
      tema,
      { rotulo: "Encerrar sessão", icone: "sair", acao: "sair" },
    ],
  };
}
