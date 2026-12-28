import { NivelAmeacaEnum } from "@contratados-rpg/shared/enums";

const NOMES: Readonly<Record<NivelAmeacaEnum, string>> = {
  [NivelAmeacaEnum.NULA]: "Nula",
  [NivelAmeacaEnum.BAIXA]: "Baixa",
  [NivelAmeacaEnum.MEDIA]: "Média",
  [NivelAmeacaEnum.ALTA]: "Alta",
  [NivelAmeacaEnum.EXTREMA]: "Extrema",
  [NivelAmeacaEnum.CATASTROFICA]: "Catastrófica",
  [NivelAmeacaEnum.APOCALIPTICA]: "Apocalíptica",
};

/** Enquanto o Mestre não conta o Nível de Ameaça, a mesa lê "desconhecida". */
export function nomearAmeaca(nivel: NivelAmeacaEnum | null | undefined): string {
  return nivel ? `Ameaça ${NOMES[nivel]}` : "Ameaça desconhecida";
}

export const OPCOES_AMEACA: readonly { readonly valor: string; readonly rotulo: string }[] = [
  { valor: "", rotulo: "Desconhecida" },
  ...Object.values(NivelAmeacaEnum).map((valor) => ({ valor, rotulo: NOMES[valor] })),
];
