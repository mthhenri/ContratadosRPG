import { MoldeDomEnum } from "../enums";

/**
 * Gerado por `npm run regras:textos-v5`. Não edite: mude o livro e gere de novo.
 *
 * Fonte: docs/core/sistema-v5.0.0.md —
 * "Dom", sem as tabelas.
 */
export const TEXTOS_MOLDES: Readonly<Record<MoldeDomEnum, string>> = {
    [MoldeDomEnum.DANO]:
        "Soma dados ao dano, do tipo e no momento que a criatura definir. A partir do Módulo "
        + "I, quem extrai pode escolher que esse dano não tenha tipo: só a resistência a dano "
        + "(RD) o reduz. Na carne, não vale em Explosivos nem no Míssil.",
    [MoldeDomEnum.TESTE]:
        "Soma um valor fixo aos testes que a criatura definir.",
    [MoldeDomEnum.PROTECAO]:
        "Na extração, escolha uma de três opções. A \"reação\" é Esquivar, Bloquear ou "
        + "Resistir, escolhida junto.\nDesperto: RD ganha +1 de Defesa; Defesa ganha resistência "
        + "a dano 1; resistência Mental ganha +1 na reação Resistir.",
    [MoldeDomEnum.CONTROLE]:
        "Aplica uma condição definida pela criatura, uma vez por turno, no gatilho dela. DT = "
        + "DT de personagem (10 + Nível × 1,5) + o bônus abaixo.",
    [MoldeDomEnum.PERCEPCAO]:
        "Um sentido da criatura (ver no escuro, sentir Medo, ouvir através de paredes), com "
        + "alcance pelo Módulo: 3, 6, 9, 12, 18, 24 e 30 m (VII a I). Desperto: +1 dado em "
        + "Sentidos dentro do alcance.",
    [MoldeDomEnum.MOVIMENTO]:
        "Adormecido: +1 a +7 m de deslocamento (VII a I). Desperto: você também ganha o modo "
        + "de mover da criatura, qualquer que seja (correr, pular, voar, rastejar, atravessar "
        + "parede, teleportar), com um terço do seu deslocamento, usando a ação de movimento.",
    [MoldeDomEnum.SUSTENTO]:
        "Na extração, escolha Vida, Energia ou Mental. Desperto, o Sustento pode ir para um "
        + "aliado que você veja, em vez de para você.\nVida: recupera Vida no gatilho da "
        + "criatura, uma vez por turno.\nEnergia: Adormecido soma ao seu limite de gasto. "
        + "Desperto mantém o limite e soma o mesmo valor à unidade de Energia (2 + Nível + "
        + "bônus) em descansos e Energéticos.\nMental: no gatilho, +1 a +7 na reação Resistir "
        + "até o fim da cena. Desperto: o gatilho também tira uma condição mental sua, como "
        + "Abalado ou Medo.",
    [MoldeDomEnum.DOMINIO]:
        "Na extração, escolha uma opção: a DT de atributo de um atributo ou a DT de "
        + "personagem. O bônus soma a essa DT em todas as suas habilidades e efeitos que a usam. "
        + "Desperto: quem testa contra essa DT rola com −1 dado.",
    [MoldeDomEnum.VITALIDADE]:
        "Soma à sua Vida máxima. Desperto: +1 dado nos testes de Vigor.",
    [MoldeDomEnum.FENOMENO]:
        "Um efeito sem número, vindo da criatura, uma vez por cena: apagar as luzes ao redor, "
        + "abrir uma fechadura, falar com um morto, fazer uma porta sumir. O Mestre e o jogador "
        + "definem o efeito na extração. Desperto: duas vezes por cena.",
};
