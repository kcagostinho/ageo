"""Abas da planilha para o projeto de incêndio: legenda × plantas por pavimento, peças (posição, altura e regra) e
orçamento SINAPI."""
from __future__ import annotations

from collections import Counter

from openpyxl.styles import Font, PatternFill

ORDEM_PAV = ["Sub-Solo", "Pavimento Térreo", "1ºPavimento", "2ºPavimento", "3ºPavimento", "4ºPavimento", "5ºPavimento"]


def abas(wb, dados, cabecalho):
    inc = dados.get("incendio")
    if not inc:
        return
    from .incendio import PLACAS
    verde, amarelo = PatternFill("solid", fgColor="E1F5EE"), PatternFill("solid", fgColor="FAEEDA")
    pavs = [p for p in ORDEM_PAV if p in inc["pecas"]]
    # --- legenda × plantas, por pavimento
    ws = wb.create_sheet("Incêndio")
    cabecalho(ws, ["Item", *[p.replace("Pavimento ", "").replace("ºPavimento", "º") for p in pavs], "Plantas (total)", "Legenda", "Situação"],
              [52] + [9] * len(pavs) + [14, 10, 11])
    nomes = [("extintor", "Extintor de pó ABC 2-A:20-B:C 6 kg"), ("abrigo", "… em abrigo metálico"),
             ("luminaria", "Luminária de emergência 70 lm (autonomia 2 h)")] + [(k, f"Placa {k} · {v[0]}") for k, v in PLACAS.items()] + \
            [("pcf", "Porta corta-fogo da escada (0,80 × 2,10 m)"), ("rota", "Trechos de rota de fuga desenhados")]
    r = 2
    for k, nome in nomes:
        por = [sum(1 for p in inc["pecas"][pav] if (p["tipo"] == k if k in ("extintor", "abrigo", "luminaria", "pcf", "rota") else p.get("cod") == k and p["tipo"] == "placa"))
               for pav in pavs]
        leg = (inc.get("legenda") or {}).get(k)
        ok = leg is None or leg == sum(por)
        ws.append([nome, *por, sum(por), leg, "ok" if ok else "conferir"])
        ws.cell(row=r, column=len(pavs) + 4).fill = verde if ok else amarelo
        r += 1
    r += 1
    q = inc.get("quadros") or {}
    for k, v in (("Classificação", f"{q.get('divisao')} · carga {q.get('carga_mj_m2')} MJ/m² · risco {q.get('risco')}"),
                 ("Área (quadro do projeto)", f"{q.get('area_m2')} m²"), ("Altura (projeto)", f"{q.get('altura_m')} m"),
                 ("Medidas do projeto", ", ".join(inc.get("medidas") or [])),
                 ("Saídas (quadro)", " · ".join(f"{a.lower()} {b} m" for a, b in (inc.get("saidas") or {}).items())),
                 ("Escada (planta)", " · ".join(f"{a} = {b} m" for a, b in (inc.get("escada") or {}).items()))):
        ws.cell(row=r, column=1, value=k).font = Font(bold=True)
        ws.cell(row=r, column=2, value=v)
        r += 1
    r += 1
    ws.cell(row=r, column=1, value="Regras das notas do projeto (usadas para pôr as peças no modelo e na conferência)").font = Font(bold=True, size=12, color="0F6E56")
    r += 1
    for k, v in inc["regras"].items():
        ws.cell(row=r, column=1, value=k)
        ws.cell(row=r, column=2, value=v["valor"])
        ws.cell(row=r, column=3, value=v["fonte"])
        r += 1
    # --- peças
    ws = wb.create_sheet("Incêndio - peças")
    cabecalho(ws, ["Pavimento", "Peça", "Código", "Descrição", "Ambiente", "Onde", "Altura do centro (m)", "x (m)", "y (m)", "Regra / nota"],
              [18, 12, 10, 44, 24, 12, 16, 9, 9, 70])
    for pav in pavs:
        for p in inc["pecas"][pav]:
            if p["tipo"] == "rota":
                ws.append([pav, "rota de fuga", p["cod"], f"de ({p['a'][0]:.2f}; {p['a'][1]:.2f}) a ({p['b'][0]:.2f}; {p['b'][1]:.2f})", p.get("ambiente"),
                           "piso", 0, round(p["a"][0], 3), round(p["a"][1], 3), "sentido lido na divisa" if p.get("sentido_lido") else "sentido: para fora do prédio"])
                continue
            ws.append([pav, p["tipo"], p.get("cod"), p.get("nome") or p.get("rotulo") or "", p.get("ambiente"), p.get("montagem"),
                       p["h"], round(p["xy"][0], 3), round(p["xy"][1], 3), p.get("nota")])
    # --- orçamento
    o = inc.get("orcamento")
    if not o:
        return
    ws = wb.create_sheet("Incêndio (orçamento)")
    cabecalho(ws, ["Grupo", "Item", "SINAPI", "Descrição SINAPI", "Un", "Quantidade", "Preço unitário (R$)", "Custo (R$)", "Nota"],
              [24, 58, 14, 70, 6, 12, 14, 14, 44])
    r = 2
    for L in o["linhas"]:
        ws.append([L["grupo"], L["item"], str(L["sinapi"]), L["descr"], L["un"], L["qtd"], L["preco"], None, L.get("nota") or ""])
        ws.cell(row=r, column=8, value=f"=F{r}*G{r}")
        for c in (6, 7, 8):
            ws.cell(row=r, column=c).number_format = "#,##0.00"
        r += 1
    fim = r - 1
    r += 1
    for g in dict.fromkeys(L["grupo"] for L in o["linhas"]):
        ws.cell(row=r, column=2, value=f"Subtotal · {g}")
        ws.cell(row=r, column=8, value=f'=SUMIF(A2:A{fim},"{g}",H2:H{fim})').number_format = "#,##0.00"
        r += 1
    ws.cell(row=r, column=2, value="Total incêndio (custo direto, sem BDI)").font = Font(bold=True)
    c = ws.cell(row=r, column=8, value=f"=SUM(H2:H{fim})")
    c.number_format, c.font = "#,##0.00", Font(bold=True)
    r += 2
    ws.cell(row=r, column=1, value=f"SINAPI {o['mes']} {o['uf']}, {'com' if o['desonerado'] else 'sem'} desoneração.").font = Font(italic=True)
    for p in o["premissas"]:
        r += 1
        ws.cell(row=r, column=1, value=f"• {p}")
    for x in o.get("nao_achou") or []:
        r += 1
        ws.cell(row=r, column=1, value=f"• Fora do orçamento: {x}")
