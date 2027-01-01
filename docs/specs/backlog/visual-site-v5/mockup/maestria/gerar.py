"""Gera o mockup do seletor de Maestria (três desenhos num só HTML).

Nomes e textos saem de `shared/` (rodar `npm run build --workspace=shared` antes) e o emblema, do site.
O agente é inventado. Rodar daqui: `python gerar.py`.
"""

import json
import re
import subprocess
from pathlib import Path

AQUI = Path(__file__).parent
REPO = AQUI.parents[5]

COLETAR = """
const base = "./dist/motores/v5";
const { MAESTRIAS } = require(base + "/maestrias");
const { TEXTOS_MAESTRIAS } = require(base + "/textos");
const { NOME_ATRIBUTO } = require(base + "/atributos");
const ordem = ["DESTREZA", "FORCA", "LUTA", "PONTARIA", "VIGOR",
               "INTELECTO", "MEDICINA", "SENTIDOS", "SOCIAL", "VONTADE"];
console.log(JSON.stringify(ordem.map((atributo) => ({
  codigo: atributo,
  nome: NOME_ATRIBUTO[atributo],
  maestrias: Object.entries(MAESTRIAS).filter(([, m]) => m.atributo === atributo)
    .map(([codigo, m]) => ({ codigo, nome: m.nome, texto: TEXTOS_MAESTRIAS[codigo] })),
}))));
"""
SIGLAS = ["DES", "FOR", "LUT", "PON", "VIG", "INT", "MED", "SEN", "SOC", "VON"]
# O agente do exemplo: três atributos com 6.
VALORES = [3, 2, 1, 6, 6, 4, 6, 3, 2, 4]

saida = subprocess.run(
    ["node", "-e", COLETAR], cwd=REPO / "shared", capture_output=True, check=True, encoding="utf-8",
).stdout
atributos = json.loads(saida)
for atributo, sigla, valor in zip(atributos, SIGLAS, VALORES):
    atributo["sigla"] = sigla
    atributo["valor"] = valor

emblema = (REPO / "frontend-v5/public/marcas/contratados-emblema.svg").read_text(encoding="utf-8")
caminho = re.search(r' d="([^"]+)"', emblema).group(1)

modelo = (AQUI / "modelo.html").read_text(encoding="utf-8")
pagina = modelo.replace("__EMBLEMA__", caminho).replace(
    "__DADOS__", json.dumps(atributos, ensure_ascii=False))
(AQUI / "project/index.html").write_text(pagina, encoding="utf-8", newline="\n")
print(len(pagina), "bytes")
