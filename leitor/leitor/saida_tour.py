"""Tour 3D do empreendimento (tour.html): página à parte, para o comprador, gerada do mesmo modelo do obra.html.

O modelo do 3D da obra (saida_3d.montar) é a base. Aqui ele perde o que é técnico (paginação dos blocos,
instalações, incêndio) e ganha o que o tour precisa:
  - de que ambiente é cada face de cada parede, trecho a trecho (para pintar, azulejar ou usar a cor da fachada);
  - as portas, com o lado de cada ambiente (abertas no tour);
  - o percurso do comprador, da calçada até cada cômodo do apartamento decorado;
  - os pontos de luz do projeto elétrico (acesos à noite).
"""
from __future__ import annotations

import base64
import gzip
import html
import json
import math
from pathlib import Path

from shapely.geometry import Point, Polygon
from shapely.ops import unary_union
from shapely.prepared import prep

from . import saida_3d as S3D

WEB = Path(__file__).parent / "web"
DECORADO = {"andar": "5ºPavimento", "unidade": "Unidade 3"}     # canto voltado para as duas ruas (decisão de 29/11/2026)
# norte, em coordenadas da planta (x para a direita, y para baixo): a seta "NORTE" da planta de situação (prancha 05)
# comparada com os lados do lote (o de 21,20 m é a parede do portão). Lido no desenho (o texto é traço), ±3°:
# o norte fica a 67° à direita do topo das plantas.
NORTE = (round(math.sin(math.radians(67.2)), 4), round(-math.cos(math.radians(67.2)), 4))
PASSO = 0.05                                                     # amostragem das faces das paredes, m


def _nome(a):
    return f"{a['unidade']} · {a['nome']}" if a.get("unidade") else a["nome"]


def _lados(A):
    """Para cada parede, os trechos [u0, u1, ambiente] de cada face (+n e -n), com n = (-az, ax) como no 3D."""
    polys = [(i, prep(Polygon(a["poly"]).buffer(0))) for i, a in enumerate(A["ambientes"]) if a.get("poly") and len(a["poly"]) >= 3]

    def amb(x, y):
        pt = Point(x, y)
        return next((i for i, P in polys if P.contains(pt)), -1)
    for p in A["paredes"]:
        (x0, y0), (x1, y1) = p["a"], p["b"]
        L = math.hypot(x1 - x0, y1 - y0) or 1e-6
        ax, az = (x1 - x0) / L, (y1 - y0) / L
        nx, nz = -az, ax
        off = (p.get("t") or 0.1) / 2 + 0.06
        lados = []
        for s in (1, -1):
            n = max(1, int(L / PASSO))
            us = [(k + 0.5) * L / n for k in range(n)]
            ids = [amb(x0 + ax * u + nx * s * off, y0 + az * u + nz * s * off) for u in us]
            trechos = []
            for k, i in enumerate(ids):
                if trechos and trechos[-1][2] == i:
                    trechos[-1][1] = round((k + 1) * L / n, 3)
                else:
                    trechos.append([round(k * L / n, 3), round((k + 1) * L / n, 3), i])
            lados.append(trechos)
        p["sl"] = lados


def _portas(A):
    """Portas e passagens do andar: [x, z, ax, az, largura, altura, tipo, ambiente +n, ambiente -n, u0, índice da parede]."""
    out = []
    for ip, p in enumerate(A["paredes"]):
        (x0, y0), (x1, y1) = p["a"], p["b"]
        L = math.hypot(x1 - x0, y1 - y0) or 1e-6
        ax, az = (x1 - x0) / L, (y1 - y0) / L
        for v in p["vaos"]:
            tipo, u0, w, b0, b1, kind = v[:6]
            if kind not in ("madeira", "vidro", "portao", "elevador") or b0 > 0.1:
                continue
            uc = u0 + w / 2
            lado = lambda s: next((t[2] for t in p["sl"][0 if s > 0 else 1] if t[0] <= uc <= t[1]), -1)
            out.append([round(x0 + ax * uc, 3), round(y0 + az * uc, 3), round(ax, 4), round(az, 4), round(w, 3), round(b1, 3), kind,
                        lado(1), lado(-1), round(u0, 3), ip])
    return out


def _ponto_de_vista(sala, alvo, livre, perto=None):
    """Onde ficar para ver o cômodo `alvo`: dentro de `livre` (cômodos onde se pode estar, afastado 0,45 m das paredes),
    com a linha de visão inteira dentro de `livre`, o mais longe possível do centro do alvo (até 4 m); se `perto` é
    dado (a porta), prefere ficar perto dela."""
    from shapely.geometry import LineString
    folga = livre.buffer(-0.45)
    if folga.is_empty:
        return None
    c = alvo.representative_point()
    x0, y0, x1, y1 = folga.bounds
    melhor = None
    k = 0.2
    y = y0
    while y <= y1:
        x = x0
        while x <= x1:
            pt = Point(x, y)
            if folga.contains(pt) and livre.buffer(0.02).contains(LineString([(x, y), (c.x, c.y)])):
                d = pt.distance(c)
                nota = min(d, 4.0) - (0.6 * pt.distance(Point(perto)) if perto else 0)
                if melhor is None or nota > melhor[0]:
                    melhor = (nota, (x, y))
            x += k
        y += k
    return melhor[1] if melhor else None


def _parada(titulo, texto, andar, pos, olhar):
    return {"t": titulo, "x": texto, "a": andar, "p": [round(pos[0], 3), round(pos[1], 3)], "o": [round(olhar[0], 3), round(olhar[1], 3)]}


def _percurso(M, portas):
    """Calçada → portão → hall → elevador → hall do 5º → apartamento decorado → cada cômodo."""
    idx = {A["nome"]: i for i, A in enumerate(M["andares"])}
    it, i5 = idx.get("Pavimento Térreo"), idx.get(DECORADO["andar"])
    if it is None or i5 is None:
        return []
    T, A5 = M["andares"][it], M["andares"][i5]
    nomes_t = [_nome(a) for a in T["ambientes"]]
    out = []
    # térreo: portão da garagem, hall e elevador
    pt = max((d for d in portas[it] if d[6] == "portao"), key=lambda d: d[4], default=None)
    pe = next((d for d in portas[it] if d[6] == "elevador"), None)
    ph = next((d for d in portas[it] if d[6] == "madeira" and {"Hall"} & {nomes_t[d[7]] if d[7] >= 0 else "", nomes_t[d[8]] if d[8] >= 0 else ""}
               and any("Garagem" in (nomes_t[k] if k >= 0 else "") for k in (d[7], d[8]))), None)
    pred = unary_union([Polygon(a["poly"]).buffer(0) for a in T["ambientes"] if a.get("poly")])
    if pt:
        c = Point(pt[0], pt[1])
        n = (-pt[3], pt[2])
        fora = 1 if not pred.contains(Point(pt[0] + n[0] * 1.0, pt[1] + n[1] * 1.0)) else -1
        out.append(_parada("Chegada", "Portão de entrada na Rua Constantino Martim, esquina com a Rua Ernesto Carlos Reimann", it,
                           (c.x + n[0] * fora * 6.0, c.y + n[1] * fora * 6.0), (c.x - n[0] * fora * 4, c.y - n[1] * fora * 4)))
        alvo = (ph[0], ph[1]) if ph else (0, 0)
        out.append(_parada("Garagem", "12 vagas no térreo, piso intertravado", it, (c.x - n[0] * fora * 2.5, c.y - n[1] * fora * 2.5), alvo))
    if ph:
        lado_g = 7 if "Garagem" in (nomes_t[ph[7]] if ph[7] >= 0 else "") else 8
        s = 1 if lado_g == 7 else -1
        n = (-ph[3] * s, ph[2] * s)
        out.append(_parada("Hall de entrada", "Hall do térreo, com elevador e escada", it, (ph[0] + n[0] * 1.6, ph[1] + n[1] * 1.6), (ph[0], ph[1])))
    if pe:
        s = 1 if (nomes_t[pe[7]] if pe[7] >= 0 else "") == "Hall" else -1
        n = (-pe[3] * s, pe[2] * s)
        out.append(_parada("Elevador", "Elevador para os 5 andares", it, (pe[0] + n[0] * 1.3, pe[1] + n[1] * 1.3), (pe[0], pe[1])))
    # 5º andar: hall e apartamento decorado
    nomes5 = [_nome(a) for a in A5["ambientes"]]
    un = DECORADO["unidade"]
    pe5 = next((d for d in portas[i5] if d[6] == "elevador"), None)
    if pe5:
        s = 1 if (nomes5[pe5[7]] if pe5[7] >= 0 else "") == "Hall" else -1
        n = (-pe5[3] * s, pe5[2] * s)
    quartos = {}
    for k, a in enumerate(A5["ambientes"]):
        if a.get("unidade") == un:
            quartos[a["nome"]] = k
    entrada = next((d for d in portas[i5] if {d[7], d[8]} & {quartos.get("Sala Estar/Jantar")} and
                    any(k >= 0 and nomes5[k] == "Hall" for k in (d[7], d[8]))), None)
    if pe5 and entrada:
        out.append(_parada(f"Hall do {DECORADO['andar'].replace('Pavimento', ' andar').replace('º ', 'º ')}",
                           "Saindo do elevador: o apartamento decorado é a porta da esquina", i5,
                           (pe5[0] + n[0] * 1.0, pe5[1] + n[1] * 1.0), (entrada[0], entrada[1])))

    def dentro(d, k, dist):
        s = 1 if d[7] == k else -1
        return (d[0] - d[3] * s * dist, d[1] + d[2] * s * dist)

    def centro(k):
        c = Polygon(A5["ambientes"][k]["poly"]).buffer(0).representative_point()
        return (c.x, c.y)

    def area(k):
        a = A5["ambientes"][k]
        return f"{(a.get('rotulo') or a.get('area') or 0):.2f} m²".replace(".", ",")
    ks = quartos.get("Sala Estar/Jantar")
    if entrada and ks is not None:
        out.append(_parada("Sala de estar e jantar", f"Sala integrada à cozinha · {area(ks)}", i5, dentro(entrada, ks, 1.1), centro(ks)))
    textos = {"V.Gourmet": ("Varanda gourmet", "Varanda com vista para a esquina"), "Cozinha/Á.S.": ("Cozinha e área de serviço", "Cozinha aberta para a sala"),
              "Quarto 1": ("Quarto de casal", ""), "Quarto 2": ("Quarto das crianças", ""), "Banheiro": ("Banheiro", "")}
    poly = lambda k: Polygon(A5["ambientes"][k]["poly"]).buffer(0)
    for nome, (tit, txt) in textos.items():
        k = quartos.get(nome)
        if k is None:
            continue
        d = next((d for d in portas[i5] if k in (d[7], d[8])), None)
        if d is not None and nome == "V.Gourmet" and ks is not None:
            out.append(_parada(tit, ((txt + " · ") if txt else "") + area(k), i5, dentro(d, ks, 1.7), dentro(d, k, 1.5)))
            continue                                      # da sala, olhando pela porta de vidro
        if d is not None and nome != "V.Gourmet":
            pos = dentro(d, k, 0.35)                      # da porta, olhando para dentro
        elif ks is not None:                              # cozinha aberta: da ponta que abre para a sala, olhando ao longo dela
            P, S = poly(k), poly(ks)
            borda = P.buffer(0.1).intersection(S.buffer(0.1))
            c = borda.centroid if not borda.is_empty else P.centroid
            cc = P.centroid
            v = (cc.x - c.x, cc.y - c.y)
            Lv = math.hypot(*v) or 1
            pos = (c.x - v[0] / Lv * 0.55, c.y - v[1] / Lv * 0.55)      # um passo para trás, já na sala
            out.append(_parada(tit, ((txt + " · ") if txt else "") + area(k), i5, pos, (c.x + v[0] * 2, c.y + v[1] * 2)))
            continue
        else:
            pos = centro(k)
        out.append(_parada(tit, ((txt + " · ") if txt else "") + area(k), i5, pos, centro(k)))
    return out


def dados_tour(dados: dict) -> dict:
    from . import decorado as DEC
    M = S3D.montar(dados)
    tipos_ele = (M.get("ele") or {}).get("tipos") or []
    cod_hid = (M.get("hid") or {}).get("cod") or {}
    portas = []
    for ia, A in enumerate(M["andares"]):
        _lados(A)
        portas.append(_portas(A))
        A["fix"] = DEC.entregue(A, cod_hid, tipos_ele)                     # bancada, tanque, louças e chuveiro (todas as unidades)
        A["mov"] = (DEC.decorado(A, DECORADO["unidade"], portas[-1], cod_hid, tipos_ele, A["fix"])
                    if A["nome"] == DECORADO["andar"] else None)
        e = A.get("ele") or {}
        A["luz"] = [[round(q[0], 3), round(q[1], 3), round(q[2], 3), tipos_ele[q[3]]] for q in e.get("p", [])
                    if q[3] < len(tipos_ele) and tipos_ele[q[3]] in ("luminaria", "arandela")]
        # o tour não mostra o que é técnico: menos dados e menos peças no 3D
        A["pag"] = A["hid"] = A["ele"] = A["inc"] = None
        A.pop("resumo", None)
        for a in A["ambientes"]:
            for k in ("rodape", "parede", "acab", "obs", "dif", "teto", "perim"):
                a.pop(k, None)
        for p in A["paredes"]:
            for k in ("cx", "c", "enc", "motivo"):
                p.pop(k, None)
    for k in ("orc", "hid", "ele", "inc", "resumoObra"):
        M.pop(k, None)
    idx = {A["nome"]: i for i, A in enumerate(M["andares"])}
    M["tour"] = {"decorado": {"andar": idx.get(DECORADO["andar"]), "unidade": DECORADO["unidade"]},
                 "portas": portas, "percurso": _percurso(M, portas), "norte": NORTE,
                 "local": {"cidade": "Campinas/SP", "lat": -22.9, "lon": -47.06}}
    return M


def gerar(dados: dict, destino: Path) -> Path:
    """Escreve tour.html (three.js e o modelo comprimidos, como no obra.html)."""
    M = dados_tour(dados)
    z = lambda t: base64.b64encode(gzip.compress(t.encode("utf-8"), 9)).decode("ascii")
    txt = (WEB / "tour.html").read_text(encoding="utf-8")
    txt = (txt.replace("__CENA__", (WEB / "cena3d.js").read_text(encoding="utf-8"))
              .replace("__TOUR__", (WEB / "tour3d.js").read_text(encoding="utf-8"))
              .replace("__TITULO__", html.escape(f"{dados['obra']} · tour 3D"))
              .replace("__OBRA__", html.escape(dados["obra"])))
    txt = txt.replace("__Z_THREE__", z(S3D.VENDOR.read_text(encoding="utf-8")))
    txt = txt.replace("__Z_DADOS__", z(json.dumps(M, ensure_ascii=False, separators=(",", ":"))))
    destino.write_text(txt, encoding="utf-8")
    return destino
