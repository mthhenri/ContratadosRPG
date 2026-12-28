import { Component, computed, inject } from "@angular/core";
import { ATRIBUTOS, NOME_ATRIBUTO } from "@contratados-rpg/shared/motores/v5/atributos";
import {
  AtributoEnum, CondicaoEnum, ItemEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import type { AgenteCondicaoDto } from "@contratados-rpg/shared/motores/v5/gravacao";

import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { InventarioAgente } from "../../inventario-agente";
import {
  criarCodigo, JogoAgente, type DesfechoTeste, type PedidoTeste, type TesteFeito,
} from "../../jogo-agente";
import { AcoesJogo, type AcaoJogo } from "../acoes-jogo/acoes-jogo.component";

const CORRIDA = "CORRIDA";
const ENCONTRAR_SUCATA = "ENCONTRAR_SUCATA";
const DT_CORRIDA = 15;
const DT_SUCATA = 15;
const FALHA_GRAVE = 10;
const TURNOS_CANSADO = 2;

/** Quem ajuda um aliado conta só o dado. Fonte: livro, "Ajudar um Aliado". */
function contarAjuda({ passou, teste: { dado } }: TesteFeito): DesfechoTeste {
  const ajuda = Math.floor(dado / 5);
  return {
    texto: passou === null && ajuda > 0
      ? `Se foi para ajudar um aliado, ele soma +${ajuda} no teste dele.` : "",
  };
}

/** Os testes que o jogador pede: por atributo e os que o livro já tem prontos. */
@Component({
  selector: "app-testes",
  imports: [AcoesJogo, Cartao],
  template: `
    <app-cartao titulo="Testes">
      <span cartaoIndice>//</span>
      <div class="rolagens">
        <div class="formulario__grupo">
          <span class="formulario__rotulo" aria-hidden="true">Por atributo</span>
          <app-acoes-jogo rotulo="Testes por atributo" [acoes]="ATRIBUTOS" />
        </div>
        <div class="formulario__grupo">
          <span class="formulario__rotulo" aria-hidden="true">Do livro</span>
          <app-acoes-jogo rotulo="Testes do livro" [acoes]="doLivro()" />
        </div>
      </div>
    </app-cartao>
  `,
  styleUrls: ["../formulario-ficha.scss", "../rolagens.scss"],
})
export class Testes {
  private readonly store = inject(FichaAgenteStore);
  private readonly jogo = inject(JogoAgente);
  private readonly inventario = inject(InventarioAgente);

  protected readonly ATRIBUTOS = ATRIBUTOS.map((atributo): AcaoJogo => ({
    rotulo: NOME_ATRIBUTO[atributo],
    fazer: () => this.testar({
      titulo: `Teste de ${NOME_ATRIBUTO[atributo]}`, atributo, desfecho: contarAjuda,
    }),
  }));

  protected readonly doLivro = computed<readonly AcaoJogo[]>(() => {
    const temMarca = (this.jogo.estado()?.marcasSanidade.length ?? 0) > 0;
    const furtivo = this.jogo.estado()?.condicoes
      .some(({ condicao }) => condicao === CondicaoEnum.FURTIVO);
    return [
      ...(temMarca ? [{ rotulo: "Medo", fazer: () => this.testar({
        titulo: "Teste de Medo", atributo: AtributoEnum.VONTADE, medo: true, semArea: true,
        nota: "A DT é a da cena, e o Mestre diz qual.",
      }) }] : []),
      ...(furtivo ? [] : [{ rotulo: "Entrar em furtivo", fazer: () => this.entrarEmFurtivo() }]),
      { rotulo: "Corrida", fazer: () => this.correr() },
      { rotulo: "Encontrar Sucata", fazer: () => this.encontrarSucata() },
      { rotulo: "Extrair fragmento", fazer: () => this.extrair() },
      { rotulo: "Tirar de Morrendo", fazer: () => this.tirarDeMorrendo() },
    ];
  });

  private testar(pedido: Omit<PedidoTeste, "janela">): void {
    this.jogo.abrir({ janela: "TESTE", ...pedido });
  }

  private entrarEmFurtivo(): void {
    this.testar({
      titulo: "Entrar em furtivo", atributo: AtributoEnum.DESTREZA,
      nota: "Contra a percepção de quem pode ver. Logo depois de atacar, são −2 dados: some −2 "
        + "em Dados a mais.",
      desfecho: ({ passou }) => (passou === false ? { texto: "O agente continua à vista." } : {
        texto: "Se o Mestre disser que passou, o agente fica em furtivo.",
        acoes: [{
          rotulo: "Ficar em furtivo", fazer: () => this.porCondicao(CondicaoEnum.FURTIVO),
        }],
      }),
    });
  }

  /** Cada Corrida além de metade do Vigor na mesma cena sobe a DT em 5. */
  private correr(): void {
    const [agente, ficha] = [this.store.agente(), this.store.ficha()];
    if (!agente || !ficha) return;
    const feitas = this.jogo.estado()?.usos.find(({ id }) => id === CORRIDA)?.cena ?? 0;
    const livres = Math.max(1, Math.floor(agente.atributos.VIGOR / 2));
    const aMais = Math.max(0, feitas + 1 - livres);
    const metros = agente.deslocamento.total;
    this.testar({
      titulo: "Corrida", atributo: AtributoEnum.DESTREZA,
      dt: DT_CORRIDA + Math.floor(ficha.escolhas.nivel / 2) + 5 * aMais,
      nota: aMais > 0 ? `Já foram ${feitas} nesta cena, e o Vigor aguenta ${livres}.` : undefined,
      desfecho: ({ dt, passou, teste }) => {
        const contar = (rotulo: string, cansa = false) => ({
          acoes: [{ rotulo, fazer: () => {
            this.jogo.contar(CORRIDA, ...(cansa
              ? [this.montarCondicao(CondicaoEnum.CANSADO, TURNOS_CANSADO)] : []));
            this.jogo.fechar();
          } }],
        });
        const andar = (vezes: number) => `${Math.floor(metros * vezes)} m`;
        if (passou) {
          return { texto: `Corre ${andar(teste.critico ? 3.5 : 3)}.`, ...contar("Correr") };
        }
        return dt !== null && dt - teste.total >= FALHA_GRAVE ? {
          texto: `Corre ${andar(1.5)} e fica Cansado por ${TURNOS_CANSADO} turnos.`,
          ...contar("Correr e ficar Cansado", true),
        } : { texto: `Corre ${andar(2)}.`, ...contar("Correr") };
      },
    });
  }

  private encontrarSucata(): void {
    const jaTentou = this.jogo.estado()?.usos.some(({ id }) => id === ENCONTRAR_SUCATA);
    this.testar({
      titulo: "Encontrar Sucata", atributo: AtributoEnum.SENTIDOS, dt: DT_SUCATA,
      nota: `DT 15, 25 ou 35, pelo lugar: o Mestre decide. ${jaTentou
        ? "O agente já tentou nesta cena, e só vale uma vez." : "Uma tentativa por cena."}`,
      desfecho: ({ passou }) => ({
        texto: passou ? "Consegue 1 Sucata de Explosivos." : "Não encontra nada.",
        acoes: [{
          rotulo: passou ? "Pôr no inventário" : "Anotar a tentativa",
          fazer: () => {
            this.jogo.contar(ENCONTRAR_SUCATA);
            if (passou) this.inventario.adicionar(ItemEnum.SUCATA_DE_EXPLOSIVOS, "SEM_PAGAR");
            this.jogo.fechar();
          },
        }],
      }),
    });
  }

  /** O Nível da criatura não aparece: o Mestre compara e diz o Módulo que saiu. */
  private extrair(): void {
    const testes = this.store.agente()?.testes;
    const comIntelecto = (testes?.INTELECTO.dados.total ?? 0) > (testes?.MEDICINA.dados.total ?? 0);
    this.testar({
      titulo: "Extrair fragmento",
      atributo: comIntelecto ? AtributoEnum.INTELECTO : AtributoEnum.MEDICINA,
      nota: "Medicina ou Intelecto, o que tiver mais dados. A DT é 15 + o Nível da criatura, e o "
        + "Mestre é quem compara.",
      desfecho: ({ teste }): DesfechoTeste => ({
        texto: `Diga ${teste.total} ao Mestre${teste.critico ? ", com crítico" : ""}. Falhar baixa `
          + "um Módulo; falhar por 10 ou mais destrói o fragmento. Passar por 10 ou mais, ou com "
          + "crítico, sobe um Módulo.",
      }),
    });
  }

  private tirarDeMorrendo(): void {
    const legado = this.jogo.estado()?.legados.some(({ resultado }) => resultado === 7);
    this.testar({
      titulo: "Tirar de Morrendo", atributo: AtributoEnum.MEDICINA,
      nota: "A DT é a do teste de Morrendo de quem recebe. Com um Item Medicinal que ajude, use o "
        + "item no Inventário.",
      ...(legado && { dados: [{ origem: "Ninguém Mais Morre Hoje", valor: 1 }] }),
    });
  }

  private porCondicao(condicao: AgenteCondicaoDto["condicao"]): void {
    this.store.mudar(this.montarCondicao(condicao));
    this.jogo.fechar();
  }

  private montarCondicao(condicao: AgenteCondicaoDto["condicao"], turnos?: number) {
    const elemento: AgenteCondicaoDto = {
      id: criarCodigo(), condicao, ...(turnos !== undefined && { turnos }),
    };
    return { tipo: "POR", parte: "estado.condicoes", elemento } as const;
  }
}
