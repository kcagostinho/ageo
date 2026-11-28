"""Preço SINAPI do projeto de incêndio (medidas básicas: extintores, iluminação, sinalização e saídas de emergência).

Quantidades: as peças lidas nas plantas (que batem uma a uma com a legenda) e, para corrimãos e guarda-corpo da
escada enclausurada, os comprimentos medidos no modelo da arquitetura. Onde o SINAPI não tem a peça: a mais próxima
com a nota da troca, ou a placa (insumo) mais a mão de obra de fixação.
"""
from __future__ import annotations

import math
from collections import Counter, defaultdict

from .orcamento_ele import _comp, _ins

PREMISSAS = [
    "Quantidades das plantas de incêndio (iguais às da legenda, item a item); pavimento-tipo vezes 5.",
    "Extintor de pó ABC 2-A:20-B:C 6 kg: o SINAPI só tem o de pó BC de 6 kg (composição de fornecimento e instalação, com "
    "suporte de parede); usado como referência — o ABC costuma custar um pouco mais: cotar.",
    "Luminária de emergência de 70 lúmens (bloco autônomo, 2 h): composição da luminária de emergência de 30 LEDs.",
    "Placas fotoluminescentes (NBR 13434/16820): insumo da placa de PVC 2 mm mais 0,10 h de servente para fixar. "
    "30 × 15 cm → placa 12 × 40 cm (área parecida); E5 e P4 → 20 × 20 cm; M1 (30 × 50 cm) → 20 × 40 cm pela área (× 1,875).",
    "Sinalização de piso do extintor (1 × 1 m, vermelho com borda amarela): pintura de símbolos com tinta acrílica, 1 m² cada.",
    "Porta corta-fogo da escada (0,80 × 2,10 m, uma por pavimento): composição da porta corta-fogo de 90 × 210 cm (a de "
    "80 × 210 está sem preço em SP neste mês). O projeto não diz a classe (P-60/P-90): conferir.",
    "Corrimãos da escada enclausurada (dos dois lados, h = 0,88 m) e guarda-corpo de 1,10 m no vão entre os lances: "
    "comprimentos inclinados medidos no modelo; corrimão simples de aço galvanizado 1 1/2\" e guarda-corpo de aço galvanizado de 1,10 m.",
    "Fora do orçamento: abrigos metálicos dos extintores (sem item no SINAPI: cotar) e o circuito com as tomadas das "
    "luminárias de emergência (o detalhe 7 pede tomada ao lado de cada luminária; o projeto elétrico não tem).",
]
SERVENTE = 88316
H_PLACA = 0.10


def _placa(sin, k, insumo, fator=1.0, nome=""):
    i, s = sin["insumos"].get(str(insumo)), sin["composicoes"].get(str(SERVENTE))
    if not i or not s or not i[k]:
        return None
    preco = round(i[k] * fator + s[k] * H_PLACA, 2)
    return (f"{insumo}+{SERVENTE}", f"{nome} — insumo {insumo} ({i[0][:80]}…){' × ' + str(fator).replace('.', ',') if fator != 1 else ''} "
            f"+ {H_PLACA:.2f} h de servente ({SERVENTE})".replace(".", ",", 1), "UN", preco)


def comprimentos_escada(dados):
    """Corrimãos (m, inclinados) e guarda-corpo do vão central (m) das escadas do modelo."""
    pd = dados["premissas"]["pe_direito_m"]
    m = {v["id"]: v["m_por_pt"] for v in dados["vistas"]}
    nome = {v["id"]: v["titulo"] for v in dados["vistas"]}
    corr = gc = 0.0
    lances = 0
    for e in dados.get("escadas", []):
        if not e.get("corrimaos") or not e.get("n_espelhos"):
            continue
        dz = pd.get(nome[e["vista"]], 2.6) + 0.15
        n = e["n_espelhos"]
        for c in e["corrimaos"]:
            L = math.dist(c["a"], c["b"]) * m[e["vista"]]
            sobe = dz * (c["z1"] - c["z0"]) / n           # espelhos vencidos no trecho do corrimão
            Li = math.hypot(L, sobe)
            corr += Li
            if c.get("dentro"):
                gc += Li
        lances += len(e.get("lances") or [])
    return round(corr, 2), round(gc / 2, 2), lances


def calcular(inc: dict, sin: dict, prem: dict, dados: dict) -> dict:
    k = 3 if prem.get("desonerado") else 2
    linhas, nao_achou = [], []

    def add(grupo, item, c, qtd, nota=""):
        if qtd <= 0:
            return
        if not c:
            nao_achou.append(item)
            return
        linhas.append({"grupo": grupo, "item": item, "sinapi": c[0], "descr": c[1], "un": str(c[2]).lower(), "qtd": round(qtd, 2),
                       "preco": round(c[3], 2), "custo": round(qtd * c[3], 2), "nota": nota})
    cont = Counter()
    for ps in inc["pecas"].values():
        for p in ps:
            if p["tipo"] in ("extintor", "luminaria", "abrigo", "pcf"):
                cont[p["tipo"]] += 1
            elif p["tipo"] == "placa":
                cont[p["cod"]] += 1
    G1, G2, G3, G4 = "Extintores", "Iluminação de emergência", "Sinalização de emergência", "Saídas de emergência"
    add(G1, "Extintor de pó ABC 2-A:20-B:C 6 kg, com suporte de parede", _comp(sin, 101909, k), cont["extintor"],
        "SINAPI só tem pó BC 6 kg: referência; cotar o ABC")
    if cont["abrigo"]:
        nao_achou.append(f"Abrigo metálico de sobrepor para extintor ({cont['abrigo']} un; sem item no SINAPI: cotar)")
    add(G1, "Sinalização de piso do extintor E12 (1 × 1 m)", _comp(sin, 102513, k), cont["E12"] * 1.0, "1 m² por extintor")
    add(G2, "Luminária de emergência 70 lm, bloco autônomo (2 h)", _comp(sin, 97599, k), cont["luminaria"], "")
    trinta = sum(cont[c] for c in ("S2", "S3", "S8", "S12", "S17", "S19"))
    add(G3, "Placas de saída, escada, pavimento e porta corta-fogo 30 × 15 cm (S2, S3, S8, S12, S17, S19)",
        _placa(sin, k, 37559, 1.0, "Placa fotoluminescente 30 × 15 cm"), trinta,
        " · ".join(f"{c} {cont[c]}" for c in ("S2", "S3", "S8", "S12", "S17", "S19") if cont[c]))
    add(G3, "Placas de equipamento e proibição (E5 extintor, P4 elevador)", _placa(sin, k, 37556, 1.0, "Placa fotoluminescente 20 × 20 cm"),
        cont["E5"] + cont["P4"], f"E5 {cont['E5']} · P4 {cont['P4']}")
    add(G3, "Placa M1 dos sistemas de proteção da edificação (30 × 50 cm)", _placa(sin, k, 37558, 1.875, "Placa fotoluminescente 30 × 50 cm"),
        cont["M1"], "pela área da placa de 20 × 40 cm")
    add(G4, "Porta corta-fogo 0,80 × 2,10 m da escada enclausurada", _comp(sin, 90838, k), cont["pcf"],
        "composição de 90 × 210 cm (80 × 210 sem preço em SP); classe P-60/P-90 a confirmar")
    corr, gc, lances = comprimentos_escada(dados)
    add(G4, "Corrimão de aço galvanizado 1 1/2\" (escada enclausurada, dos dois lados)", _comp(sin, 99855, k), corr,
        f"{lances} lances, comprimento inclinado medido no modelo")
    add(G4, "Guarda-corpo de aço galvanizado h = 1,10 m no vão entre os lances", _comp(sin, 99842, k), gc,
        "um por escada (pavimento), no vão entre os dois lances")
    nao_achou.append(f"Circuito e {cont['luminaria']} tomadas das luminárias de emergência (não estão no projeto elétrico)")
    total = round(sum(L["custo"] for L in linhas), 2)
    grupos = defaultdict(float)
    for L in linhas:
        grupos[L["grupo"]] += L["custo"]
    return {"mes": sin.get("mes"), "uf": sin.get("uf"), "desonerado": bool(prem.get("desonerado")), "linhas": linhas, "total": total,
            "grupos": {g: round(v, 2) for g, v in grupos.items()}, "nao_achou": nao_achou, "premissas": PREMISSAS}
