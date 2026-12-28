import { Route } from "@angular/router";

import { type IconeNome } from "../../shared/icone/icone.component";

interface AreaDesligada {
  readonly titulo: string;
  readonly icone: IconeNome;
  readonly mensagem: string;
  readonly apoio: string;
}

const AREAS = {
  fichas: {
    titulo: "Fichas",
    icone: "agente",
    mensagem: "As fichas da 5.0.0 ainda não chegaram.",
    apoio: "As suas fichas da 4.1.4 continuam no site de sempre.",
  },
  campanhas: {
    titulo: "Campanhas",
    icone: "campanhas",
    mensagem: "As campanhas da 5.0.0 ainda não chegaram.",
    apoio: "As suas campanhas da 4.1.4 continuam no site de sempre.",
  },
  simulacao: {
    titulo: "Simulação",
    icone: "simulacao",
    mensagem: "A simulação da 5.0.0 ainda não chegou.",
    apoio: "A da 4.1.4 continua no site de sempre.",
  },
  regras: {
    titulo: "Regras",
    icone: "documentos",
    mensagem: "As regras da 5.0.0 ainda não chegaram.",
    apoio: "As da 4.1.4 continuam no site de sempre.",
  },
} as const satisfies Record<string, AreaDesligada>;

/**
 * Rota de uma área desligada: o endereço e tudo abaixo dele (um link antigo para uma ficha, por
 * exemplo) abrem a mesma página. Quando a área chegar, a tarefa dela troca esta rota pela de
 * verdade.
 */
export function rotaAreaDesligada(area: keyof typeof AREAS): Route {
  return {
    path: area,
    children: [
      {
        path: "**",
        data: AREAS[area],
        loadComponent: () => import("./area-desligada.page").then((modulo) => modulo.AreaDesligadaPage),
      },
    ],
  };
}
