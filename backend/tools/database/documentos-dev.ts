import { TipoDocumentoEnum, TipoDocumentoOrganizacaoEnum } from '@contratados-rpg/shared/enums';
import type { ChaveCampanhaDev } from './cenario-dev';

/**
 * Biblioteca de teste das campanhas dev: documentos de texto e de imagem, revelados e ocultos,
 * em pastas das duas organizações (a do mestre e a da mesa), com uma subpasta e um título longo.
 * Serve para ver a Biblioteca, a busca, as pastas e o palco da Investigação sem montar nada à mão.
 *
 * Pastas são identificadas pelo nome dentro da campanha e da organização (`pastaMestre`,
 * `pastaJogadores` apontam para `nome`); documentos, pelo título dentro da campanha. Só documento
 * **revelado** entra numa pasta da mesa — a mesa não vê os ocultos.
 */
export interface DefinicaoPastaDev {
  readonly campanha: ChaveCampanhaDev;
  readonly organizacao: TipoDocumentoOrganizacaoEnum;
  readonly nome: string;
  /** Nome da pasta mãe na mesma organização; ausente = raiz. */
  readonly mae?: string;
  readonly ordem: number;
}

export interface DefinicaoDocumentoDev {
  readonly campanha: ChaveCampanhaDev;
  readonly titulo: string;
  readonly tipo: TipoDocumentoEnum;
  /** Texto do documento `TEXTO`. */
  readonly conteudoMarkdown?: string;
  /** Arquivo de `assets/documentos/` do documento `IMAGEM`, copiado para `uploads/documentos/dev/`. */
  readonly imagem?: string;
  readonly revelado: boolean;
  readonly pastaMestre?: string;
  readonly pastaJogadores?: string;
}

const MESTRE = TipoDocumentoOrganizacaoEnum.MESTRE;
const JOGADOR = TipoDocumentoOrganizacaoEnum.JOGADOR;

export const PASTAS_DEV: readonly DefinicaoPastaDev[] = [
  { campanha: 'campanha-codex', organizacao: MESTRE, nome: 'Trem 03:17', ordem: 1 },
  { campanha: 'campanha-codex', organizacao: MESTRE, nome: 'Vagão de arquivo', mae: 'Trem 03:17', ordem: 1 },
  { campanha: 'campanha-codex', organizacao: MESTRE, nome: 'Bastidores', ordem: 2 },
  { campanha: 'campanha-codex', organizacao: JOGADOR, nome: 'Pistas da estação', ordem: 1 },
  { campanha: 'campanha-matheus', organizacao: MESTRE, nome: 'Pedreira de Santa Aurora', ordem: 1 },
  { campanha: 'campanha-matheus', organizacao: MESTRE, nome: 'Transmissões', mae: 'Pedreira de Santa Aurora', ordem: 1 },
  { campanha: 'campanha-matheus', organizacao: MESTRE, nome: 'Bastidores', ordem: 2 },
  { campanha: 'campanha-matheus', organizacao: JOGADOR, nome: 'Investigação', ordem: 1 },
];

export const DOCUMENTOS_DEV: readonly DefinicaoDocumentoDev[] = [
  // ── Campanha do Codex: Arquivo morto, estação viva ─────────────────────────
  {
    campanha: 'campanha-codex',
    titulo: 'Escala de plantão do depósito Norte',
    tipo: TipoDocumentoEnum.TEXTO,
    revelado: true,
    pastaMestre: 'Trem 03:17',
    pastaJogadores: 'Pistas da estação',
    conteudoMarkdown: `# Escala de plantão — Depósito Norte

| Noite | Vigia | Observação |
|---|---|---|
| Segunda | A. Pereira | sem ocorrências |
| Terça | A. Pereira | **trem às 03:17**, sem maquinista visível |
| Quarta | L. Andrade | "o apito veio de dentro do galpão" |
| Quinta | — | *plantão não assumido* |

> Assinatura do supervisor ausente desde quarta-feira.`,
  },
  {
    campanha: 'campanha-codex',
    titulo: 'Planta do pátio de manobras',
    tipo: TipoDocumentoEnum.IMAGEM,
    imagem: 'planta-patio-manobras.jpg',
    revelado: true,
    pastaMestre: 'Trem 03:17',
    pastaJogadores: 'Pistas da estação',
  },
  {
    campanha: 'campanha-codex',
    titulo: 'Lista de passageiros que ainda não morreram',
    tipo: TipoDocumentoEnum.TEXTO,
    revelado: false,
    pastaMestre: 'Vagão de arquivo',
    conteudoMarkdown: `Datilografada em papel timbrado da Rede, com data de **amanhã**.

1. Helena Duarte — *atropelamento, passagem de nível do km 12*
2. Rui Sampaio — *queda, plataforma 2*
3. Agente designado "Codex" — *causa ilegível*

Os nomes 1 e 2 batem com moradores da vila operária.`,
  },
  {
    campanha: 'campanha-codex',
    titulo: 'Ficha de conferência da caixa 12-B',
    tipo: TipoDocumentoEnum.TEXTO,
    revelado: false,
    pastaMestre: 'Vagão de arquivo',
    conteudoMarkdown: `- Lacre: intacto, cera vermelha
- Peso declarado: 14 kg · peso medido: **0 kg**
- Conteúdo: 212 pastas de arquivo, todas com o mesmo número de processo

Quem abrir a caixa ouve o apito do trem pelo resto da noite.`,
  },
  {
    campanha: 'campanha-codex',
    titulo: 'Bastidor: o que a estação quer',
    tipo: TipoDocumentoEnum.TEXTO,
    revelado: false,
    pastaMestre: 'Bastidores',
    conteudoMarkdown: `A estação **cobra uma passagem**. Cada composição leva um nome da lista; se a equipe
riscar um nome, outro precisa ocupar o lugar.

- Saída limpa: devolver as caixas ao vagão antes das 03:17.
- Saída suja: alguém embarca no lugar de quem foi riscado.`,
  },
  {
    campanha: 'campanha-codex',
    titulo:
      'Comunicado interno da Rede Ferroviária sobre composições não registradas no horário das 03:17 em toda a linha norte',
    tipo: TipoDocumentoEnum.TEXTO,
    revelado: true,
    conteudoMarkdown: `**Circular nº 44/1998 — reservada.**

Fica proibido o registro em livro de composições que cheguem ao Depósito Norte entre 03:00 e
03:30. Ocorrências devem ser comunicadas apenas por telefone ao ramal 317.`,
  },
  {
    campanha: 'campanha-codex',
    titulo: 'Bilhete encontrado no bolso do maquinista',
    tipo: TipoDocumentoEnum.TEXTO,
    revelado: true,
    conteudoMarkdown: `*"Não olhe para o vagão 4 quando ele parar. Ele olha de volta."*

No verso, a lápis: **03:17**.`,
  },

  // ── Campanha do Matheus: O silêncio sob a pedreira ─────────────────────────
  {
    campanha: 'campanha-matheus',
    titulo: 'Transcrição do rádio — noite 1',
    tipo: TipoDocumentoEnum.TEXTO,
    revelado: true,
    pastaMestre: 'Transmissões',
    pastaJogadores: 'Investigação',
    conteudoMarkdown: `**02:41** — *"Tem alguém aí? A gente está na galeria de baixo."*
**02:43** — *(respiração, pedras caindo)*
**02:47** — *"Mãe, não deixa eles fecharem a parede."*

Voz identificada pela família como de **Júlia Moraes**, desaparecida em 2019.`,
  },
  {
    campanha: 'campanha-matheus',
    titulo: 'Transcrição do rádio — noite 2',
    tipo: TipoDocumentoEnum.TEXTO,
    revelado: false,
    pastaMestre: 'Transmissões',
    conteudoMarkdown: `**03:02** — *"Vocês vieram. Agora entrem."*

A frequência é a do rádio de emergência da guarita, desligado da tomada desde 2020.`,
  },
  {
    campanha: 'campanha-matheus',
    titulo: 'Croqui da pedreira',
    tipo: TipoDocumentoEnum.IMAGEM,
    imagem: 'croqui-pedreira.jpg',
    revelado: true,
    pastaMestre: 'Pedreira de Santa Aurora',
    pastaJogadores: 'Investigação',
  },
  {
    campanha: 'campanha-matheus',
    titulo: 'Depoimento do vigia Osvaldo',
    tipo: TipoDocumentoEnum.TEXTO,
    revelado: true,
    conteudoMarkdown: `> "Segui as marcas de arrasto com a lanterna. Elas iam até a parede da cava e paravam.
> A pedra não tinha rachadura nenhuma. Mas estava quente."

O vigia pediu demissão no dia seguinte.`,
  },
  {
    campanha: 'campanha-matheus',
    titulo: 'Recorte de jornal: desaparecidos de 2019',
    tipo: TipoDocumentoEnum.TEXTO,
    revelado: true,
    conteudoMarkdown: `## Santa Aurora ainda procura os quatro jovens

Os amigos foram vistos pela última vez na estrada da pedreira. A polícia encerrou as buscas após
**seis semanas**, sem pistas.`,
  },
  {
    campanha: 'campanha-matheus',
    titulo: 'Bastidor: a voz na rocha',
    tipo: TipoDocumentoEnum.TEXTO,
    revelado: false,
    pastaMestre: 'Bastidores',
    conteudoMarkdown: `A entidade **imita quem já levou** e só alcança quem responde ao rádio.

- Desligar o rádio da guarita corta o alcance dela.
- Os desaparecidos estão vivos atrás da parede, mas cada noite um deles some de vez.`,
  },
];
