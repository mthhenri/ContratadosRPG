/** Como cada parte da ficha aparece num aviso, pelo endereço dela. O mais específico vale. */
const NOMES: Readonly<Record<string, string>> = {
  nome: "nome",
  cor: "cor",
  ajustes: "ajustes",
  paraResolver: "o que falta resolver",
  "escolhas.formacao": "classe e arquétipo",
  "escolhas.nivel": "Nível",
  "escolhas.atributos": "atributos",
  "escolhas.maestria": "Maestria",
  "escolhas.condicaoMaestria": "Maestria",
  "escolhas.personalidade": "Personalidade",
  "escolhas.origem": "Origem",
  "escolhas.habilidades": "habilidades",
  "escolhas.mutacoes": "mutações",
  "escolhas.itens": "inventário",
  "escolhas.fragmentos": "Fragmentos",
  "escolhas.amplificadores": "Amplificadores",
  "escolhas.combos": "combos",
  "escolhas.rolagensSalvas": "combinações salvas",
  "escolhas.combinacoes": "combinações salvas",
  "estado.vidaAtual": "Vida",
  "estado.vidaExtra": "Vida extra",
  "estado.energiaAtual": "Energia",
  "estado.gastoTurno": "Energia gasta no turno",
  "estado.emTurno": "turno",
  "estado.usos": "turno",
  "estado.acaoPadraoPerdida": "penalidade da Energia",
  "estado.furia": "Fúria",
  "estado.dadosGuardados": "Memória Perfeita",
  "estado.energeticosDia": "Energéticos",
  "estado.itensAtivos": "itens em efeito",
  "estado.posCargaVital": "itens em efeito",
  "estado.cargaVitalNestaCena": "itens em efeito",
  "estado.dinheiro": "Dinheiro",
  "estado.divida": "dívida",
  "estado.prestigio": "Prestígio",
  "estado.patente": "Patente",
  "estado.condicoes": "condições",
  "estado.acordado": "Morrendo",
  "estado.dtMorrendo": "Morrendo",
  "estado.segundaChanceUsada": "Segunda Chance",
  "estado.penalidadesEnergia": "penalidade da Energia",
  "estado.lesoes": "lesões",
  "estado.marcasSanidade": "Sanidade",
  "estado.fobiaPresente": "Cicatriz",
  "estado.habitoPendente": "Cicatriz",
  "estado.emAnomaliaBiologica": "Anomalia Biológica",
  "estado.sustentoMentalAtivo": "Fragmentos",
  "estado.rejeicaoBiologica": "Rejeição Biológica",
  "estado.efeitos": "efeitos",
  "textos.aparencia": "aparência",
  "textos.historia": "história",
  "textos.anotacoes": "anotações",
};

function nomearParte(parte: string): string {
  return NOMES[parte] ?? NOMES[parte.split(".").slice(0, 2).join(".")] ?? "estado do agente";
}

/** Os nomes das partes, sem repetir, para uma frase. */
export function nomearPartes(partes: readonly string[]): string {
  return [...new Set(partes.map(nomearParte))].join(", ");
}
