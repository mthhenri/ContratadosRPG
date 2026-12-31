import {
  ArquetipoEnum,
  AtributoEnum,
  ClasseEnum,
  ComecoAgenteEnum,
} from '@contratados-rpg/shared/motores/v5/enums';
import {
  aplicarCriacao,
  concluirCriacao,
  criarCriacaoVazia,
  type AgenteCriacaoDto,
} from '@contratados-rpg/shared/motores/v5/criacao';
import {
  criarFichaVazia,
  separarDados,
  type AgenteDadosDto,
} from '@contratados-rpg/shared/motores/v5/gravacao';
import { TipoCampanhaMembroPapelEnum, TipoFichaEnum } from '@contratados-rpg/shared/enums';

// As campanhas e os agentes do seed são da 5.0.0. Cada agente nasce pela mesma criação do site.

export const SENHA_CONTAS_DEV = 'contratados.dev';

export type ChaveUsuarioDev = 'matheus' | 'codex' | 'stub1' | 'stub2' | 'espectador';
export type ChaveCampanhaDev = 'campanha-matheus' | 'campanha-codex';

export interface DefinicaoUsuarioDev {
  readonly chave: ChaveUsuarioDev;
  readonly login: string;
  readonly nome: string;
  readonly alterarSenha: boolean;
}

export interface DefinicaoCampanhaDev {
  readonly chave: ChaveCampanhaDev;
  readonly nome: string;
  readonly descricao: string;
  readonly codigoConvite: string;
  /** Convite de `ESPECTADOR` (m8-01) — independente de `codigoConvite`, de `JOGADOR`. */
  readonly codigoConviteEspectador: string;
}

export interface DefinicaoMembroDev {
  readonly campanha: ChaveCampanhaDev;
  readonly usuario: ChaveUsuarioDev;
  readonly papel: TipoCampanhaMembroPapelEnum;
}

export interface DefinicaoFichaDev {
  readonly campanha: ChaveCampanhaDev;
  readonly usuario: ChaveUsuarioDev;
  readonly tipo: TipoFichaEnum.JOGADOR;
  readonly nome: string;
  readonly cor: string;
  readonly imagemUrl: string;
  readonly classe: ClasseEnum;
  readonly arquetipo: ArquetipoEnum | null;
  readonly nivel: number;
  readonly prestigio: number;
  /** Os 4 pontos livres da criação. */
  readonly pontosLivres: Partial<Record<AtributoEnum, number>>;
  /** Os pontos que os Níveis deram. */
  readonly pontosNiveis: Partial<Record<AtributoEnum, number>>;
  readonly dinheiro: number;
}

export const CENARIO_DEV = {
  usuarios: [
    { chave: 'matheus', login: 'senhor.contratados', nome: 'Matheus', alterarSenha: false },
    { chave: 'codex', login: 'codex.dev', nome: 'Codex', alterarSenha: true },
    { chave: 'stub1', login: 'jogador.stub.1', nome: 'Jogador Stub 1', alterarSenha: true },
    { chave: 'stub2', login: 'jogador.stub.2', nome: 'Jogador Stub 2', alterarSenha: true },
    { chave: 'espectador', login: 'espectador.stub', nome: 'Espectador Stub', alterarSenha: true },
  ],
  campanhas: [
    {
      chave: 'campanha-matheus',
      nome: 'Campanha do Matheus',
      descricao:
        'MISSÃO: O silêncio sob a pedreira. Nas últimas três noites, a antiga pedreira de Santa Aurora transmitiu pedidos de socorro pelo rádio de emergência, todos na voz de pessoas desaparecidas há anos. A Fundação isolou o acesso depois que dois vigias encontraram marcas de arrasto que terminavam em uma parede de rocha intacta. Objetivo: entrar no complexo, localizar a fonte do sinal, evacuar sobreviventes e conter ou eliminar a entidade antes que os moradores curiosos cheguem ao local.',
      codigoConvite: 'DEVMT001',
      codigoConviteEspectador: 'DEVMTESP',
    },
    {
      chave: 'campanha-codex',
      nome: 'Campanha do Codex',
      descricao:
        'MISSÃO: Arquivo morto, estação viva. Um depósito ferroviário desativado começou a receber composições sem origem registrada, sempre às 03:17, trazendo caixas lacradas com documentos que descrevem mortes ainda não ocorridas. A última equipe enviada desapareceu após abrir o vagão de arquivo. Objetivo: investigar a estação, recuperar os relatórios da equipe, interromper a chegada das composições e impedir que a anomalia alcance a linha urbana antes do amanhecer.',
      codigoConvite: 'DEVCD001',
      codigoConviteEspectador: 'DEVCDESP',
    },
  ],
  membros: [
    { campanha: 'campanha-matheus', usuario: 'matheus', papel: TipoCampanhaMembroPapelEnum.MESTRE },
    { campanha: 'campanha-matheus', usuario: 'codex', papel: TipoCampanhaMembroPapelEnum.JOGADOR },
    { campanha: 'campanha-matheus', usuario: 'stub1', papel: TipoCampanhaMembroPapelEnum.JOGADOR },
    { campanha: 'campanha-matheus', usuario: 'stub2', papel: TipoCampanhaMembroPapelEnum.JOGADOR },
    {
      campanha: 'campanha-matheus',
      usuario: 'espectador',
      papel: TipoCampanhaMembroPapelEnum.ESPECTADOR,
    },
    { campanha: 'campanha-codex', usuario: 'codex', papel: TipoCampanhaMembroPapelEnum.MESTRE },
    { campanha: 'campanha-codex', usuario: 'matheus', papel: TipoCampanhaMembroPapelEnum.JOGADOR },
    { campanha: 'campanha-codex', usuario: 'stub1', papel: TipoCampanhaMembroPapelEnum.JOGADOR },
    { campanha: 'campanha-codex', usuario: 'stub2', papel: TipoCampanhaMembroPapelEnum.JOGADOR },
    {
      campanha: 'campanha-codex',
      usuario: 'espectador',
      papel: TipoCampanhaMembroPapelEnum.ESPECTADOR,
    },
  ],
  fichas: [
    {
      campanha: 'campanha-matheus',
      usuario: 'matheus',
      tipo: TipoFichaEnum.JOGADOR,
      nome: 'Sentinela Matheus',
      cor: '#D97706',
      imagemUrl: '/uploads/agentes/dev/sentinela-matheus.png',
      classe: ClasseEnum.COMBATENTE,
      arquetipo: ArquetipoEnum.ARTILHEIRO,
      nivel: 3,
      prestigio: 2,
      pontosLivres: { [AtributoEnum.PONTARIA]: 1, [AtributoEnum.VIGOR]: 1, [AtributoEnum.FORCA]: 1, [AtributoEnum.DESTREZA]: 1 },
      pontosNiveis: { [AtributoEnum.PONTARIA]: 1, [AtributoEnum.VIGOR]: 1 },
      dinheiro: 2500,
    },
    {
      campanha: 'campanha-matheus',
      usuario: 'codex',
      tipo: TipoFichaEnum.JOGADOR,
      nome: 'Operador Codex',
      cor: '#2563EB',
      imagemUrl: '/uploads/agentes/dev/operador-codex.png',
      classe: ClasseEnum.ESPECIALISTA,
      arquetipo: ArquetipoEnum.ENGENHEIRO,
      nivel: 2,
      prestigio: 1,
      pontosLivres: { [AtributoEnum.INTELECTO]: 2, [AtributoEnum.DESTREZA]: 1, [AtributoEnum.SENTIDOS]: 1 },
      pontosNiveis: { [AtributoEnum.INTELECTO]: 1 },
      dinheiro: 2250,
    },
    {
      campanha: 'campanha-matheus',
      usuario: 'stub1',
      tipo: TipoFichaEnum.JOGADOR,
      nome: 'Vanguarda Stub 1',
      cor: '#0891B2',
      imagemUrl: '/uploads/agentes/dev/vanguarda-stub-1.png',
      classe: ClasseEnum.COMBATENTE,
      arquetipo: ArquetipoEnum.VANGUARDA,
      nivel: 2,
      prestigio: 1,
      pontosLivres: { [AtributoEnum.VIGOR]: 2, [AtributoEnum.FORCA]: 1, [AtributoEnum.LUTA]: 1 },
      pontosNiveis: { [AtributoEnum.VIGOR]: 1 },
      dinheiro: 2100,
    },
    {
      campanha: 'campanha-matheus',
      usuario: 'stub2',
      tipo: TipoFichaEnum.JOGADOR,
      nome: 'Diplomata Stub 2',
      cor: '#DB2777',
      imagemUrl: '/uploads/agentes/dev/diplomata-stub-2.png',
      classe: ClasseEnum.SUPORTE,
      arquetipo: ArquetipoEnum.DIPLOMATA,
      nivel: 1,
      prestigio: 0,
      pontosLivres: { [AtributoEnum.SOCIAL]: 2, [AtributoEnum.MEDICINA]: 1, [AtributoEnum.VONTADE]: 1 },
      pontosNiveis: {},
      dinheiro: 1900,
    },
    {
      campanha: 'campanha-codex',
      usuario: 'matheus',
      tipo: TipoFichaEnum.JOGADOR,
      nome: 'Paramédico Matheus',
      cor: '#16A34A',
      imagemUrl: '/uploads/agentes/dev/paramedico-matheus.png',
      classe: ClasseEnum.SUPORTE,
      arquetipo: ArquetipoEnum.PARAMEDICO,
      nivel: 2,
      prestigio: 1,
      pontosLivres: { [AtributoEnum.MEDICINA]: 2, [AtributoEnum.INTELECTO]: 1, [AtributoEnum.SOCIAL]: 1 },
      pontosNiveis: { [AtributoEnum.MEDICINA]: 1 },
      dinheiro: 2000,
    },
    {
      campanha: 'campanha-codex',
      usuario: 'codex',
      tipo: TipoFichaEnum.JOGADOR,
      nome: 'Quimera Codex',
      cor: '#9333EA',
      imagemUrl: '/uploads/agentes/dev/quimera-codex.png',
      classe: ClasseEnum.EXPERIMENTO_BESTIAL,
      arquetipo: null,
      nivel: 1,
      prestigio: -1,
      pontosLivres: { [AtributoEnum.FORCA]: 1, [AtributoEnum.LUTA]: 1, [AtributoEnum.VIGOR]: 1, [AtributoEnum.SENTIDOS]: 1 },
      pontosNiveis: {},
      dinheiro: 1750,
    },
    {
      campanha: 'campanha-codex',
      usuario: 'stub1',
      tipo: TipoFichaEnum.JOGADOR,
      nome: 'Analista Stub 1',
      cor: '#0D9488',
      imagemUrl: '/uploads/agentes/dev/academico-stub-1.png',
      classe: ClasseEnum.ESPECIALISTA,
      arquetipo: ArquetipoEnum.ANALISTA,
      nivel: 3,
      prestigio: 2,
      pontosLivres: { [AtributoEnum.INTELECTO]: 2, [AtributoEnum.SENTIDOS]: 2 },
      pontosNiveis: { [AtributoEnum.INTELECTO]: 1, [AtributoEnum.SENTIDOS]: 1 },
      dinheiro: 2300,
    },
    {
      campanha: 'campanha-codex',
      usuario: 'stub2',
      tipo: TipoFichaEnum.JOGADOR,
      nome: 'Guerreiro Stub 2',
      cor: '#DC2626',
      imagemUrl: '/uploads/agentes/dev/lutador-stub-2.png',
      classe: ClasseEnum.COMBATENTE,
      arquetipo: ArquetipoEnum.GUERREIRO,
      nivel: 2,
      prestigio: 1,
      pontosLivres: { [AtributoEnum.LUTA]: 2, [AtributoEnum.FORCA]: 1, [AtributoEnum.VIGOR]: 1 },
      pontosNiveis: { [AtributoEnum.LUTA]: 1 },
      dinheiro: 2050,
    },
  ] satisfies DefinicaoFichaDev[],
} as const;

/** A ficha pronta para jogar, no formato em que a API guarda o agente da 5.0.0. */
export function montarDadosFichaDev(ficha: DefinicaoFichaDev): AgenteDadosDto {
  const antes = criarCriacaoVazia();
  const depois: AgenteCriacaoDto = {
    ...antes,
    formacao: { classe: ficha.classe, arquetipo: ficha.arquetipo },
    comeco: ComecoAgenteEnum.ESCOLHIDO,
    escolhido: { nivel: ficha.nivel, prestigio: ficha.prestigio },
    pontosLivres: { ...antes.pontosLivres, ...ficha.pontosLivres },
    pontosNiveis: { ...antes.pontosNiveis, ...ficha.pontosNiveis },
  };
  const criada = concluirCriacao(
    aplicarCriacao({ ficha: criarFichaVazia(ficha.nome), antes, depois }),
  );
  return separarDados({ ...criada, estado: { ...criada.estado, dinheiro: ficha.dinheiro } });
}
