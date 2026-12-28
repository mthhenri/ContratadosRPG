import { TestBed } from "@angular/core/testing";
import { CondicaoEnum, ItemEnum } from "@contratados-rpg/shared/motores/v5/enums";
import type { TesteRoladoDto } from "@contratados-rpg/shared/motores/v5/rolagem";

import { JogoAgente, type PedidoTeste, type TesteFeito } from "../../jogo-agente";
import { montarParte, type FichaDeTeste } from "../../testing/ficha-de-teste";
import { Testes } from "./testes.component";

function montar(dados: FichaDeTeste = {}) {
  const parte = montarParte(Testes, dados);
  const jogo = TestBed.inject(JogoAgente);
  return {
    ...parte, jogo,
    /** Abre o teste pelo botão e o resolve com este total. */
    resolver: (nome: string, total: number, passou: boolean | null) => {
      parte.clicar(nome);
      const pedido = jogo.pedido() as PedidoTeste;
      const feito: TesteFeito = {
        dt: pedido.dt ?? null, passou,
        teste: { dado: total, total, critico: false } as TesteRoladoDto,
      };
      return { pedido, desfecho: pedido.desfecho!(feito) };
    },
  };
}

describe("Testes", () => {
  it("cada atributo abre o teste dele, e diz quanto ajudaria um aliado", () => {
    const { resolver } = montar();
    const { desfecho, pedido } = resolver("Vigor", 14, null);
    expect(pedido).toMatchObject({ titulo: "Teste de Vigor", atributo: "VIGOR" });
    expect(desfecho.texto).toContain("ele soma +2 no teste dele");
  });

  it("cada Corrida além do que o Vigor aguenta sobe a DT, e a falha grave cansa", () => {
    const { ficha, resolver } = montar({ escolhas: { nivel: 4 } });
    const primeira = resolver("Corrida", 30, true);
    expect(primeira.pedido.dt).toBe(17);
    primeira.desfecho.acoes![0].fazer();
    const segunda = resolver("Corrida", 5, false);
    expect(segunda.pedido.dt).toBe(22);
    expect(segunda.desfecho.texto).toContain("fica Cansado por");
    segunda.desfecho.acoes![0].fazer();
    expect(ficha().estado.condicoes).toMatchObject([{ condicao: CondicaoEnum.CANSADO }]);
    expect(ficha().estado.usos).toMatchObject([{ id: "CORRIDA", cena: 2 }]);
  });

  it("encontrar Sucata põe no inventário sem cobrar e conta a tentativa da cena", () => {
    const { ficha, resolver } = montar({ estado: { dinheiro: 100 } });
    resolver("Encontrar Sucata", 20, true).desfecho.acoes![0].fazer();
    expect(ficha().escolhas.itens).toMatchObject([{ item: ItemEnum.SUCATA_DE_EXPLOSIVOS }]);
    expect(ficha().estado.dinheiro).toBe(100);
    expect(resolver("Encontrar Sucata", 1, false).pedido.nota).toContain("já tentou nesta cena");
  });

  it("extrair não pede o Nível da criatura: manda dizer o total ao Mestre", () => {
    const { desfecho, pedido } = montar().resolver("Extrair fragmento", 27, true);
    expect(pedido.dt).toBeUndefined();
    expect(desfecho.texto).toContain("Diga 27 ao Mestre");
  });

  it("entrar em furtivo põe a condição, e o Medo só aparece para quem tem marca", () => {
    const { achar, ficha, resolver, tela } = montar();
    expect(achar("Medo")).toBeUndefined();
    resolver("Entrar em furtivo", 20, true).desfecho.acoes![0].fazer();
    tela.detectChanges();
    expect(ficha().estado.condicoes).toMatchObject([{ condicao: CondicaoEnum.FURTIVO }]);
    expect(achar("Entrar em furtivo")).toBeUndefined();
  });
});
