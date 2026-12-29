import { ARQUETIPOS, NOME_CLASSE } from "../classes";
import {
    GrupoHabilidadeEnum, HabilidadeEnum, MomentoHabilidadeEnum, type ArquetipoEnum, type ClasseEnum,
} from "../enums";

// O que o livro diz de uma habilidade em números.
export interface Habilidade {
    readonly nome: string;
    readonly grupo: GrupoHabilidadeEnum;

    // Energia; `null` quando o custo tem conta própria, em `CalculadorHabilidade`.
    readonly custo: number | null;

    // Tag da habilidade; `null` quando ela não tem.
    readonly momento: MomentoHabilidadeEnum | null;

    // Habilidade inicial do arquétipo ou da subclasse: ninguém de fora a escolhe.
    readonly inicial?: boolean;
}

const { PREPARACAO, INTENSIFICACAO, REFINAMENTO, REACAO, PASSIVA } = MomentoHabilidadeEnum;

export const NOME_MOMENTO: Readonly<Record<MomentoHabilidadeEnum, string>> = {
    [PREPARACAO]: "Preparação",
    [INTENSIFICACAO]: "Intensificação",
    [REFINAMENTO]: "Refinamento",
    [REACAO]: "Reação",
    [PASSIVA]: "Passiva",
};

/** Nome da lista a que uma habilidade pertence: "Geral", "Combatente", "Guerreiro". */
export function nomearGrupo(grupo: GrupoHabilidadeEnum): string {
    if (grupo === GrupoHabilidadeEnum.GERAL) return "Geral";

    // As outras listas têm o nome de uma classe ou de um arquétipo.
    const nome: string = grupo;

    return ARQUETIPOS[nome as ArquetipoEnum]?.nome ?? NOME_CLASSE[nome as ClasseEnum];
}

// Todas as habilidades do livro.
//
// Livro: "Classes e Arquétipos", "Subclasse: Experimentos" e "Habilidades Gerais".
export const HABILIDADES: Readonly<Record<HabilidadeEnum, Habilidade>> = {
    [HabilidadeEnum.ABRIR_CABECAS]: {
        nome: "Abrir Cabeças", grupo: GrupoHabilidadeEnum.COMBATENTE,
        custo: 2, momento: INTENSIFICACAO,
    },
    [HabilidadeEnum.COURO_GROSSO]: {
        nome: "Couro Grosso", grupo: GrupoHabilidadeEnum.COMBATENTE,
        custo: 2, momento: REACAO,
    },
    [HabilidadeEnum.ESCUDO_HUMANO]: {
        nome: "Escudo Humano", grupo: GrupoHabilidadeEnum.COMBATENTE,
        custo: 3, momento: REACAO,
    },
    [HabilidadeEnum.ESTILO_LIVRE]: {
        nome: "Estilo Livre", grupo: GrupoHabilidadeEnum.COMBATENTE,
        custo: 1, momento: PREPARACAO,
    },
    [HabilidadeEnum.GOLPE_ESMAGADOR]: {
        nome: "Golpe Esmagador", grupo: GrupoHabilidadeEnum.COMBATENTE,
        custo: 3, momento: INTENSIFICACAO,
    },
    [HabilidadeEnum.NA_BASE_DO_ODIO]: {
        nome: "Na Base do Ódio", grupo: GrupoHabilidadeEnum.COMBATENTE,
        custo: 2, momento: PREPARACAO,
    },
    [HabilidadeEnum.RUPTURA]: {
        nome: "Ruptura", grupo: GrupoHabilidadeEnum.COMBATENTE,
        custo: 3, momento: REFINAMENTO,
    },
    [HabilidadeEnum.SACUDIR]: {
        nome: "Sacudir", grupo: GrupoHabilidadeEnum.COMBATENTE,
        custo: 2, momento: null,
    },
    [HabilidadeEnum.VEM_PRA_CIMA]: {
        nome: "Vem pra Cima!", grupo: GrupoHabilidadeEnum.COMBATENTE,
        custo: 2, momento: null,
    },
    [HabilidadeEnum.FORCA_BRUTA]: {
        nome: "Força Bruta", grupo: GrupoHabilidadeEnum.GUERREIRO,
        custo: 2, momento: INTENSIFICACAO, inicial: true,
    },
    [HabilidadeEnum.COLADO]: {
        nome: "Colado", grupo: GrupoHabilidadeEnum.GUERREIRO,
        custo: 1, momento: REACAO,
    },
    [HabilidadeEnum.CONTRA_ATAQUE]: {
        nome: "Contra-ataque", grupo: GrupoHabilidadeEnum.GUERREIRO,
        custo: 2, momento: REACAO,
    },
    [HabilidadeEnum.EMENDAR]: {
        nome: "Emendar", grupo: GrupoHabilidadeEnum.GUERREIRO,
        custo: 1, momento: INTENSIFICACAO,
    },
    [HabilidadeEnum.GOLPE_CERTEIRO]: {
        nome: "Golpe Certeiro", grupo: GrupoHabilidadeEnum.GUERREIRO,
        custo: 2, momento: REFINAMENTO,
    },
    [HabilidadeEnum.MUNICAO_EFICIENTE]: {
        nome: "Munição Eficiente", grupo: GrupoHabilidadeEnum.ARTILHEIRO,
        custo: 0, momento: PASSIVA, inicial: true,
    },
    [HabilidadeEnum.PISTOLEIRO]: {
        nome: "Pistoleiro", grupo: GrupoHabilidadeEnum.ARTILHEIRO,
        custo: 2, momento: INTENSIFICACAO,
    },
    [HabilidadeEnum.RICOCHETE]: {
        nome: "Ricochete", grupo: GrupoHabilidadeEnum.ARTILHEIRO,
        custo: 3, momento: PREPARACAO,
    },
    [HabilidadeEnum.TREINAMENTO_AVANCADO]: {
        nome: "Treinamento Avançado", grupo: GrupoHabilidadeEnum.ARTILHEIRO,
        custo: 1, momento: PREPARACAO,
    },
    [HabilidadeEnum.VIGILIA]: {
        nome: "Vigília", grupo: GrupoHabilidadeEnum.ARTILHEIRO,
        custo: 2, momento: null,
    },
    [HabilidadeEnum.TANQUE]: {
        nome: "Tanque", grupo: GrupoHabilidadeEnum.VANGUARDA,
        custo: 0, momento: PASSIVA, inicial: true,
    },
    [HabilidadeEnum.JOGO_DE_CORPO]: {
        nome: "Jogo de Corpo", grupo: GrupoHabilidadeEnum.VANGUARDA,
        custo: 1, momento: PREPARACAO,
    },
    [HabilidadeEnum.MURALHA]: {
        nome: "Muralha", grupo: GrupoHabilidadeEnum.VANGUARDA,
        custo: 0, momento: PASSIVA,
    },
    [HabilidadeEnum.NAO_VOU_CAIR]: {
        nome: "Não Vou Cair", grupo: GrupoHabilidadeEnum.VANGUARDA,
        custo: 3, momento: REACAO,
    },
    [HabilidadeEnum.PELE_DE_FERRO]: {
        nome: "Pele de Ferro", grupo: GrupoHabilidadeEnum.VANGUARDA,
        custo: 2, momento: REACAO,
    },
    [HabilidadeEnum.ANALISE_DE_CAMPO]: {
        nome: "Análise de Campo", grupo: GrupoHabilidadeEnum.ESPECIALISTA,
        custo: 3, momento: null,
    },
    [HabilidadeEnum.CAMUFLAGEM_RAPIDA]: {
        nome: "Camuflagem Rápida", grupo: GrupoHabilidadeEnum.ESPECIALISTA,
        custo: 2, momento: PREPARACAO,
    },
    [HabilidadeEnum.DEDUCAO]: {
        nome: "Dedução", grupo: GrupoHabilidadeEnum.ESPECIALISTA,
        custo: 3, momento: null,
    },
    [HabilidadeEnum.ECLETICO]: {
        nome: "Eclético", grupo: GrupoHabilidadeEnum.ESPECIALISTA,
        custo: 2, momento: PREPARACAO,
    },
    [HabilidadeEnum.ENGENHOSIDADE]: {
        nome: "Engenhosidade", grupo: GrupoHabilidadeEnum.ESPECIALISTA,
        custo: 1, momento: PREPARACAO,
    },
    [HabilidadeEnum.FISICA_APLICADA]: {
        nome: "Física Aplicada", grupo: GrupoHabilidadeEnum.ESPECIALISTA,
        custo: 1, momento: PREPARACAO,
    },
    [HabilidadeEnum.INTERFERENCIA_CALCULADA]: {
        nome: "Interferência Calculada", grupo: GrupoHabilidadeEnum.ESPECIALISTA,
        custo: 2, momento: REACAO,
    },
    [HabilidadeEnum.INVESTIGADOR_NATO]: {
        nome: "Investigador Nato", grupo: GrupoHabilidadeEnum.ESPECIALISTA,
        custo: 2, momento: PREPARACAO,
    },
    [HabilidadeEnum.SEGUNDA_CHANCE]: {
        nome: "Segunda Chance", grupo: GrupoHabilidadeEnum.ESPECIALISTA,
        custo: 2, momento: REACAO,
    },
    [HabilidadeEnum.MODIFICACAO_IMPROVISADA]: {
        nome: "Modificação Improvisada", grupo: GrupoHabilidadeEnum.ENGENHEIRO,
        custo: 1, momento: null, inicial: true,
    },
    [HabilidadeEnum.EXPLOSIVO_CASEIRO]: {
        nome: "Explosivo Caseiro", grupo: GrupoHabilidadeEnum.ENGENHEIRO,
        custo: 0, momento: PASSIVA,
    },
    [HabilidadeEnum.PAIOL]: {
        nome: "Paiol", grupo: GrupoHabilidadeEnum.ENGENHEIRO,
        custo: 0, momento: PASSIVA,
    },
    [HabilidadeEnum.REFORCO]: {
        nome: "Reforço", grupo: GrupoHabilidadeEnum.ENGENHEIRO,
        custo: 3, momento: null,
    },
    [HabilidadeEnum.SOBRECARREGAR]: {
        nome: "Sobrecarregar", grupo: GrupoHabilidadeEnum.ENGENHEIRO,
        custo: 3, momento: null,
    },
    [HabilidadeEnum.INSTINTO_ASSASSINO]: {
        nome: "Instinto Assassino", grupo: GrupoHabilidadeEnum.ASSASSINO,
        custo: 0, momento: PASSIVA, inicial: true,
    },
    [HabilidadeEnum.GATUNO]: {
        nome: "Gatuno", grupo: GrupoHabilidadeEnum.ASSASSINO,
        custo: 1, momento: null,
    },
    [HabilidadeEnum.PREDADOR_INVISIVEL]: {
        nome: "Predador Invisível", grupo: GrupoHabilidadeEnum.ASSASSINO,
        custo: 3, momento: INTENSIFICACAO,
    },
    [HabilidadeEnum.PRESSENTIMENTO]: {
        nome: "Pressentimento", grupo: GrupoHabilidadeEnum.ASSASSINO,
        custo: 1, momento: null,
    },
    [HabilidadeEnum.SOMBRA]: {
        nome: "Sombra", grupo: GrupoHabilidadeEnum.ASSASSINO,
        custo: 1, momento: PREPARACAO,
    },
    [HabilidadeEnum.MENTE_AFIADA]: {
        nome: "Mente Afiada", grupo: GrupoHabilidadeEnum.ANALISTA,
        custo: 1, momento: PREPARACAO, inicial: true,
    },
    [HabilidadeEnum.CLASSIFICACAO_DE_CAMPO]: {
        nome: "Classificação de Campo", grupo: GrupoHabilidadeEnum.ANALISTA,
        custo: 2, momento: null,
    },
    [HabilidadeEnum.CONTROLE_DE_VARIAVEIS]: {
        nome: "Controle de Variáveis", grupo: GrupoHabilidadeEnum.ANALISTA,
        custo: 3, momento: REACAO,
    },
    [HabilidadeEnum.ENCICLOPEDIA_VIVA]: {
        nome: "Enciclopédia Viva", grupo: GrupoHabilidadeEnum.ANALISTA,
        custo: 2, momento: null,
    },
    [HabilidadeEnum.OLHO_CLINICO]: {
        nome: "Olho Clínico", grupo: GrupoHabilidadeEnum.ANALISTA,
        custo: 1, momento: null,
    },
    [HabilidadeEnum.COMPETENTE]: {
        nome: "Competente", grupo: GrupoHabilidadeEnum.SUPORTE,
        custo: 1, momento: null,
    },
    [HabilidadeEnum.ELOQUENCIA_PERSUASIVA]: {
        nome: "Eloquência Persuasiva", grupo: GrupoHabilidadeEnum.SUPORTE,
        custo: 3, momento: REACAO,
    },
    [HabilidadeEnum.INCENTIVO]: {
        nome: "Incentivo", grupo: GrupoHabilidadeEnum.SUPORTE,
        custo: 0, momento: null,
    },
    [HabilidadeEnum.INSPIRADOR_NATO]: {
        nome: "Inspirador Nato", grupo: GrupoHabilidadeEnum.SUPORTE,
        custo: 4, momento: null,
    },
    [HabilidadeEnum.MARCAR_ALVO]: {
        nome: "Marcar Alvo", grupo: GrupoHabilidadeEnum.SUPORTE,
        custo: 2, momento: null,
    },
    [HabilidadeEnum.MOTIVACAO]: {
        nome: "Motivação", grupo: GrupoHabilidadeEnum.SUPORTE,
        custo: 4, momento: REACAO,
    },
    [HabilidadeEnum.PLANEJAMENTO_TATICO]: {
        nome: "Planejamento Tático", grupo: GrupoHabilidadeEnum.SUPORTE,
        custo: 3, momento: null,
    },
    [HabilidadeEnum.SEMPRE_PREPARADO]: {
        nome: "Sempre Preparado", grupo: GrupoHabilidadeEnum.SUPORTE,
        custo: null, momento: null,
    },
    [HabilidadeEnum.SOCORRO_IMEDIATO]: {
        nome: "Socorro Imediato", grupo: GrupoHabilidadeEnum.SUPORTE,
        custo: 2, momento: null,
    },
    [HabilidadeEnum.CURANDEIRO]: {
        nome: "Curandeiro", grupo: GrupoHabilidadeEnum.PARAMEDICO,
        custo: 2, momento: null, inicial: true,
    },
    [HabilidadeEnum.AUTOPRESERVACAO]: {
        nome: "Autopreservação", grupo: GrupoHabilidadeEnum.PARAMEDICO,
        custo: 0, momento: PASSIVA,
    },
    [HabilidadeEnum.ESTANCAR]: {
        nome: "Estancar", grupo: GrupoHabilidadeEnum.PARAMEDICO,
        custo: 2, momento: null,
    },
    [HabilidadeEnum.RESPOSTA_RAPIDA]: {
        nome: "Resposta Rápida", grupo: GrupoHabilidadeEnum.PARAMEDICO,
        custo: 4, momento: REACAO,
    },
    [HabilidadeEnum.TECNICO_DE_EMERGENCIA]: {
        nome: "Técnico de Emergência", grupo: GrupoHabilidadeEnum.PARAMEDICO,
        custo: 2, momento: null,
    },
    [HabilidadeEnum.TOM_CERTO]: {
        nome: "Tom Certo", grupo: GrupoHabilidadeEnum.DIPLOMATA,
        custo: 1, momento: null, inicial: true,
    },
    [HabilidadeEnum.ACESSO_PRIVILEGIADO]: {
        nome: "Acesso Privilegiado", grupo: GrupoHabilidadeEnum.DIPLOMATA,
        custo: 2, momento: PREPARACAO,
    },
    [HabilidadeEnum.CARTA_NA_MESA]: {
        nome: "Carta na Mesa", grupo: GrupoHabilidadeEnum.DIPLOMATA,
        custo: 3, momento: null,
    },
    [HabilidadeEnum.INTERVENCAO]: {
        nome: "Intervenção", grupo: GrupoHabilidadeEnum.DIPLOMATA,
        custo: 4, momento: REACAO,
    },
    [HabilidadeEnum.QUEBRAR_A_VONTADE]: {
        nome: "Quebrar a Vontade", grupo: GrupoHabilidadeEnum.DIPLOMATA,
        custo: 4, momento: null,
    },
    [HabilidadeEnum.COMANDO]: {
        nome: "Comando", grupo: GrupoHabilidadeEnum.COMANDANTE,
        custo: 2, momento: null, inicial: true,
    },
    [HabilidadeEnum.ANALISE_TATICA]: {
        nome: "Análise Tática", grupo: GrupoHabilidadeEnum.COMANDANTE,
        custo: 3, momento: null,
    },
    [HabilidadeEnum.EXTRAIR_POTENCIAL]: {
        nome: "Extrair Potencial", grupo: GrupoHabilidadeEnum.COMANDANTE,
        custo: 2, momento: null,
    },
    [HabilidadeEnum.FORMACAO_TATICA]: {
        nome: "Formação Tática", grupo: GrupoHabilidadeEnum.COMANDANTE,
        custo: 3, momento: null,
    },
    [HabilidadeEnum.RECUAR]: {
        nome: "Recuar!", grupo: GrupoHabilidadeEnum.COMANDANTE,
        custo: 3, momento: null,
    },
    [HabilidadeEnum.MUSCULATURA_DE_IMPACTO]: {
        nome: "Musculatura de Impacto", grupo: GrupoHabilidadeEnum.EXPERIMENTO_BESTIAL,
        custo: 0, momento: PASSIVA, inicial: true,
    },
    [HabilidadeEnum.ARREMESSO_BRUTAL]: {
        nome: "Arremesso Brutal", grupo: GrupoHabilidadeEnum.EXPERIMENTO_BESTIAL,
        custo: 3, momento: INTENSIFICACAO,
    },
    [HabilidadeEnum.CARAPACA_EXCESSIVA]: {
        nome: "Carapaça Excessiva", grupo: GrupoHabilidadeEnum.EXPERIMENTO_BESTIAL,
        custo: 0, momento: PASSIVA,
    },
    [HabilidadeEnum.DILACERAR]: {
        nome: "Dilacerar", grupo: GrupoHabilidadeEnum.EXPERIMENTO_BESTIAL,
        custo: 0, momento: PASSIVA,
    },
    [HabilidadeEnum.REGENERACAO]: {
        nome: "Regeneração", grupo: GrupoHabilidadeEnum.EXPERIMENTO_BESTIAL,
        custo: 2, momento: REFINAMENTO,
    },
    [HabilidadeEnum.SALTO_BESTIAL]: {
        nome: "Salto Bestial", grupo: GrupoHabilidadeEnum.EXPERIMENTO_BESTIAL,
        custo: 2, momento: null,
    },
    [HabilidadeEnum.MEMORIA_PERFEITA]: {
        nome: "Memória Perfeita", grupo: GrupoHabilidadeEnum.EXPERIMENTO_ARTIFICIAL,
        custo: null, momento: null, inicial: true,
    },
    [HabilidadeEnum.ANOMALIA]: {
        nome: "Anomalia", grupo: GrupoHabilidadeEnum.EXPERIMENTO_ARTIFICIAL,
        custo: 0, momento: PASSIVA,
    },
    [HabilidadeEnum.COLAPSO]: {
        nome: "Colapso", grupo: GrupoHabilidadeEnum.EXPERIMENTO_ARTIFICIAL,
        custo: 3, momento: null,
    },
    [HabilidadeEnum.DESCARGA_ELETRICA]: {
        nome: "Descarga Elétrica", grupo: GrupoHabilidadeEnum.EXPERIMENTO_ARTIFICIAL,
        custo: 3, momento: null,
    },
    [HabilidadeEnum.PANE]: {
        nome: "Pane", grupo: GrupoHabilidadeEnum.EXPERIMENTO_ARTIFICIAL,
        custo: 3, momento: null,
    },
    [HabilidadeEnum.ESTATICA]: {
        nome: "Estática", grupo: GrupoHabilidadeEnum.EXPERIMENTO_ARTIFICIAL,
        custo: 3, momento: null,
    },
    [HabilidadeEnum.TRANSFUSAO]: {
        nome: "Transfusão", grupo: GrupoHabilidadeEnum.EXPERIMENTO_HIBRIDO,
        custo: 1, momento: null, inicial: true,
    },
    [HabilidadeEnum.CONEXAO_BIZARRA]: {
        nome: "Conexão Bizarra", grupo: GrupoHabilidadeEnum.EXPERIMENTO_HIBRIDO,
        custo: 2, momento: null,
    },
    [HabilidadeEnum.ENXERTO]: {
        nome: "Enxerto", grupo: GrupoHabilidadeEnum.EXPERIMENTO_HIBRIDO,
        custo: 2, momento: null,
    },
    [HabilidadeEnum.EXOESQUELETO]: {
        nome: "Exoesqueleto", grupo: GrupoHabilidadeEnum.EXPERIMENTO_HIBRIDO,
        custo: 3, momento: null,
    },
    [HabilidadeEnum.FLUIDO_MEDICINAL]: {
        nome: "Fluido Medicinal", grupo: GrupoHabilidadeEnum.EXPERIMENTO_HIBRIDO,
        custo: 2, momento: null,
    },
    [HabilidadeEnum.MUTAVEL]: {
        nome: "Mutável", grupo: GrupoHabilidadeEnum.EXPERIMENTO_HIBRIDO,
        custo: 0, momento: PASSIVA,
    },
    [HabilidadeEnum.ADAPTAR_SE]: {
        nome: "Adaptar-se", grupo: GrupoHabilidadeEnum.GERAL,
        custo: 2, momento: null,
    },
    [HabilidadeEnum.ATAQUE_CALCULADO]: {
        nome: "Ataque Calculado", grupo: GrupoHabilidadeEnum.GERAL,
        custo: 3, momento: PREPARACAO,
    },
    [HabilidadeEnum.ATAQUE_DUPLO]: {
        nome: "Ataque Duplo", grupo: GrupoHabilidadeEnum.GERAL,
        custo: 4, momento: null,
    },
    [HabilidadeEnum.CARREGAR_FERIDO]: {
        nome: "Carregar Ferido", grupo: GrupoHabilidadeEnum.GERAL,
        custo: 1, momento: null,
    },
    [HabilidadeEnum.COMBATER_COM_DUAS_ARMAS]: {
        nome: "Combater com Duas Armas", grupo: GrupoHabilidadeEnum.GERAL,
        custo: 1, momento: REFINAMENTO,
    },
    [HabilidadeEnum.DESENGAJAR]: {
        nome: "Desengajar", grupo: GrupoHabilidadeEnum.GERAL,
        custo: 2, momento: null,
    },
    [HabilidadeEnum.ESFORCO_EXTRA]: {
        nome: "Esforço Extra", grupo: GrupoHabilidadeEnum.GERAL,
        custo: 0, momento: PASSIVA,
    },
    [HabilidadeEnum.EVASAO]: {
        nome: "Evasão", grupo: GrupoHabilidadeEnum.GERAL,
        custo: 2, momento: REACAO,
    },
    [HabilidadeEnum.FINTAR]: {
        nome: "Fintar", grupo: GrupoHabilidadeEnum.GERAL,
        custo: 3, momento: PREPARACAO,
    },
    [HabilidadeEnum.GOLPE_CRITICO]: {
        nome: "Golpe Crítico", grupo: GrupoHabilidadeEnum.GERAL,
        custo: 3, momento: PREPARACAO,
    },
    [HabilidadeEnum.GOLPE_DE_OPORTUNIDADE]: {
        nome: "Golpe de Oportunidade", grupo: GrupoHabilidadeEnum.GERAL,
        custo: 3, momento: REACAO,
    },
    [HabilidadeEnum.GUARDA]: {
        nome: "Guarda", grupo: GrupoHabilidadeEnum.GERAL,
        custo: 2, momento: REACAO,
    },
    [HabilidadeEnum.INABALAVEL]: {
        nome: "Inabalável", grupo: GrupoHabilidadeEnum.GERAL,
        custo: 4, momento: REACAO,
    },
    [HabilidadeEnum.LABIA]: {
        nome: "Lábia", grupo: GrupoHabilidadeEnum.GERAL,
        custo: 1, momento: null,
    },
    [HabilidadeEnum.MAOS_RAPIDAS]: {
        nome: "Mãos Rápidas", grupo: GrupoHabilidadeEnum.GERAL,
        custo: 1, momento: null,
    },
    [HabilidadeEnum.MIRA_RELAMPAGO]: {
        nome: "Mira Relâmpago", grupo: GrupoHabilidadeEnum.GERAL,
        custo: 1, momento: null,
    },
    [HabilidadeEnum.MIMADO]: {
        nome: "Mimado", grupo: GrupoHabilidadeEnum.GERAL,
        custo: 1, momento: REFINAMENTO,
    },
    [HabilidadeEnum.PASSOS_FURTIVOS]: {
        nome: "Passos Furtivos", grupo: GrupoHabilidadeEnum.GERAL,
        custo: 0, momento: PASSIVA,
    },
    [HabilidadeEnum.PRIMEIROS_SOCORROS]: {
        nome: "Primeiros Socorros", grupo: GrupoHabilidadeEnum.GERAL,
        custo: 2, momento: null,
    },
    [HabilidadeEnum.QUEIMA_ROUPA]: {
        nome: "Queima-Roupa", grupo: GrupoHabilidadeEnum.GERAL,
        custo: 0, momento: PASSIVA,
    },
    [HabilidadeEnum.REDE_DE_CONEXOES]: {
        nome: "Rede de Conexões", grupo: GrupoHabilidadeEnum.GERAL,
        custo: 0, momento: PASSIVA,
    },
    [HabilidadeEnum.REPOSICIONAR]: {
        nome: "Reposicionar", grupo: GrupoHabilidadeEnum.GERAL,
        custo: 2, momento: null,
    },
    [HabilidadeEnum.RESISTIR_A_DOR]: {
        nome: "Resistir à Dor", grupo: GrupoHabilidadeEnum.GERAL,
        custo: 4, momento: null,
    },
    [HabilidadeEnum.SANGUE_FRIO]: {
        nome: "Sangue Frio", grupo: GrupoHabilidadeEnum.GERAL,
        custo: 3, momento: REACAO,
    },
    [HabilidadeEnum.TOMAR_INICIATIVA]: {
        nome: "Tomar Iniciativa", grupo: GrupoHabilidadeEnum.GERAL,
        custo: 4, momento: null,
    },
    [HabilidadeEnum.ULTIMO_ESFORCO]: {
        nome: "Último Esforço", grupo: GrupoHabilidadeEnum.GERAL,
        custo: 0, momento: PASSIVA,
    },
};
