import { Subject } from "rxjs";

export const EU = 1;
export const ESPERA = 160;

export const ficha = (id: number, nome: string, mudanca: object = {}) => ({
  id, nome, updatedDate: "2026-12-28T12:00:00.000Z", classe: "COMBATENTE", arquetipo: "GUERREIRO",
  imagemUrl: null, cor: null, acessoCompleto: true, morrendo: false, machucado: false,
  inconsciente: false, ...mudanca,
});

export const resumo = (id: number, nome: string, usuarioId: number) => ({
  ...ficha(id, nome), usuarioId, campanhaId: 7, nivel: 3,
  vidaAtual: 10, vidaMaxima: 40, energiaAtual: 5, energiaMaxima: 20,
});

export const membro = (usuarioId: number, nome: string, papel: string, fichas: object[] = []) =>
  ({ usuarioId, nome, papel, fichas });

export const CAMPANHA = {
  id: 7, nome: "Mesa de prova", descricao: "Uma descrição.", naBase: true,
  codigoConvite: "JOGADOR1", codigoConviteEspectador: "ESPECTA1", motor: "V5",
};

export const rolagem = (id: number, fichaId: number | null, mudanca: object = {}) => ({
  id, fichaId, encontroCombatenteId: null, campanhaId: 7, usuarioId: 1, nomeAutor: "Eu",
  nomeFicha: "Zeca", rotulo: `Teste ${id}`, formula: "2d20", visibilidade: "PUBLICA",
  resultado: { dados: [], atributos: [], constante: 0, total: 10 + id },
  createdDate: new Date(Date.now() - id * 60_000).toISOString(), corFicha: null, ...mudanca,
});

/** O tempo real sem servidor: cada aviso é um `Subject` que o teste dispara. */
export function criarTempoReal() {
  return {
    conectar: () => undefined,
    entrarSalaCampanha: () => undefined,
    sairSalaCampanha: () => undefined,
    membroEntrou$: new Subject(),
    campanhaAcessoAlterado$: new Subject(),
    campanhaIngressada$: new Subject(),
    documentoAlterado$: new Subject(),
    cenaAlterada$: new Subject(),
    cenaDocumentoAlterado$: new Subject(),
    encontroAlterado$: new Subject(),
    encontroIniciativaPedido$: new Subject(),
    fichaCriada$: new Subject(),
    fichaRemovidaDaCampanha$: new Subject(),
    fichaVisibilidadeAlterada$: new Subject(),
    fichaRecortesAlterados$: new Subject(),
    rolagemRegistrada$: new Subject(),
    rolagemExcluida$: new Subject(),
    rolagemRecortesAlterados$: new Subject(),
    paginaEsquadraoCriada$: new Subject(),
    paginaEsquadraoAlterada$: new Subject(),
    paginaEsquadraoExcluida$: new Subject(),
    presencaEsquadraoCaderno$: new Subject(),
    reconexao$: new Subject(),
  };
}
