"""Paginação estimada da alvenaria, fiada a fiada, para comparar famílias de bloco.

Estimativa de orçamento — a paginação executiva é do projeto de alvenaria estrutural. Regras:
- Paredes colineares e contíguas, de mesmo tipo, formam uma "linha de parede" contínua.
- Grade modular: em cada fiada as peças correm numa grade (juntas a cada bloco), defasada meio bloco
  da fiada de baixo (amarração). A sobra fora do módulo vira um corte/compensador encostado no que
  interrompe a fiada — ombreira de vão, canto, encontro —, nunca solto no meio do pano, salvo quando
  não há outro jeito de evitar junta a prumo.
- Canto em L: as linhas se alternam (horizontais passam nas fiadas pares, verticais nas ímpares);
  a que passa vai até a face externa (+t/2), a outra para na face interna (−t/2).
  Família 39 com bloco de 14 cm: a ponta que passa usa o bloco 14×19×34.
- Encontro em T entre paredes estruturais (amarração direta, NBR 16868): nas fiadas ímpares a parede
  que passa leva o bloco especial de T da família, centrado no encontro, e a que chega para na face;
  nas fiadas pares a que chega entra na outra até a face oposta (fam. 39: ponta com o bloco 14×19×34).
  Perto de vão, verga ou contraverga, o encontro fica sem amarração direta naquela fiada (grampo/tela).
- Vãos: altura de alvenaria arredondada para a fiada de cima (porta 2,10 → vão de 2,20).
  Verga (canaleta) na fiada acima do vão; contraverga (canaleta) na fiada abaixo do peitoril; ambas
  com transpasse mínimo de cada lado. Vergas e contravergas não mudam a grade: as peças da fiada que
  caem no trecho viram canaleta (o transpasse fecha na junta seguinte).
- Estrutural: última fiada inteira em canaleta (cinta de respaldo): J na fachada, U nas internas.
  Vedação: última fiada em bloco comum, com encunhamento.
- Trecho menor que 5 cm entre peças fixas não leva bloco: enchimento de argamassa.
"""
from __future__ import annotations

import bisect
import math
from collections import Counter, defaultdict

FAMILIAS = {
    "29": {"nome": "Família 29 (14×19×29, módulo 15)", "passo": 30, "L": None, "T": ("14×19×44", 45),
           "inteiro": "14×19×29", "meio": "14×19×14"},
    "39": {"nome": "Família 39 (14×19×39, módulo 20)", "passo": 40, "L": ("14×19×34", 35), "T": ("14×19×54", 55),
           "inteiro": "14×19×39", "meio": "14×19×19"},
}
VEDACAO = {"nome": "Vedação 9×19×39", "passo": 40, "L": None, "T": None, "inteiro": "9×19×39", "meio": "9×19×19"}

PREMISSAS = {
    "fiada_cm": 20, "junta_cm": 1, "tolerancia_cm": 1.5, "transpasse_verga_cm": 30,
    "meia_espessura_parede_cm": 7.5,
}
# junta a prumo: junta vertical a menos de PRUMO_CM da junta da fiada de baixo (bloco sobre bloco)
PRUMO_CM = 5.0
# amarração fraca: desencontro entre PRUMO_CM e FRACA_CM (evitada quando há outra arrumação)
FRACA_CM = 10.0
# corte mínimo: sobra menor que isso não vira pedaço de bloco (enchimento de argamassa)
CORTE_MIN_CM = 5.0
# sobra menor que um corte é distribuída nas juntas do trecho, até 3 mm por junta
# (NBR 16868-2: junta de assentamento de 10 mm ± 3 mm)
AJUSTE_JUNTA_CM = 0.3
BLOCOS = ("int", "meio", "corte")


def linhas_de_parede(paredes: list[dict], m_por_pt: float) -> list[dict]:
    """Une segmentos colineares e contíguos de mesmo tipo numa linha de parede."""
    linhas = []
    grupos = defaultdict(list)
    for p in paredes:
        if p["tipo"] not in ("estrutural", "vedação"):
            continue
        e = p["eixo"]
        c = e[1] if p["o"] == "h" else e[0]
        a, b = (e[0], e[2]) if p["o"] == "h" else (e[1], e[3])
        grupos[(p["o"], p["tipo"])].append((c, a, b, p))
    for (o, tipo), itens in grupos.items():
        itens.sort(key=lambda x: (x[0], x[1]))
        usados = [False] * len(itens)
        for i, (c, a, b, p) in enumerate(itens):
            if usados[i]:
                continue
            usados[i] = True
            cadeia = [(a, b, p)]
            fim = b
            mudou = True
            while mudou:
                mudou = False
                for j, (c2, a2, b2, p2) in enumerate(itens):
                    if not usados[j] and abs(c2 - c) <= 1.5 and abs(a2 - fim) <= 2.0:
                        cadeia.append((a2, b2, p2))
                        fim = b2
                        usados[j] = mudou = True
            ini = cadeia[0][0]
            vaos = []
            for a2, b2, p2 in cadeia:
                for v in p2["vaos"]:
                    vaos.append({**v, "u0_cm": (a2 - ini) * m_por_pt * 100 + v["inicio_m"] * 100})
            linhas.append({
                "id": cadeia[0][2]["id"] + ("+" if len(cadeia) > 1 else ""), "o": o, "tipo": tipo, "c": c,
                "ini": ini, "fim": fim, "comprimento_cm": (fim - ini) * m_por_pt * 100,
                "fachada": any(x[2]["fachada"] for x in cadeia),
                "ponta_a": cadeia[0][2]["encontros"]["a"], "ponta_b": cadeia[-1][2]["encontros"]["b"],
                "segmentos": [x[2]["id"] for x in cadeia], "vaos": vaos,
            })
    # encontros em T no meio de cada linha (parede estrutural que chega nela)
    for L in linhas:
        L["ts"] = []
        if L["tipo"] != "estrutural":
            continue
        for p in paredes:
            if p["tipo"] != "estrutural" or p["o"] == L["o"]:
                continue
            e = p["eixo"]
            for lado, (x, y) in (("a", e[:2]), ("b", e[2:])):
                if p["encontros"][lado] not in ("T", "X"):
                    continue
                perp, ao_longo = (y, x) if L["o"] == "h" else (x, y)
                if abs(perp - L["c"]) <= 3 and L["ini"] + 3 < ao_longo < L["fim"] - 3:
                    L["ts"].append(ao_longo - L["ini"])
        L["ts"] = sorted({round(t * m_por_pt * 100, 1) for t in L["ts"]})
    return linhas


def _vaos_cm(L: dict, h: float) -> list[tuple]:
    """Vãos da linha em cm: (u0, u1, base, topo, tipo), com base e topo arredondados para a fiada."""
    vaos = []
    for v in L["vaos"]:
        w = v["largura_m"] * 100
        if v["tipo"] == "porta":
            base, topo = 0, math.ceil((v.get("altura_m") or 2.10) * 100 / h - 1e-6) * h
        else:
            pe = (v.get("peitoril_m") or 1.0) * 100
            base = math.floor(pe / h + 1e-6) * h
            topo = math.ceil((pe + (v.get("altura_m") or 1.2) * 100) / h - 1e-6) * h
        vaos.append((v["u0_cm"], v["u0_cm"] + w, base, topo, v["tipo"]))
    return vaos


def _faixas_canaleta(vaos, z0, ultima_estrutural, tr, P, h=20):
    """Trechos da fiada em canaleta por causa de vergas e contravergas: (u0, u1, 'verga'|'contraverga').
    Trechos vizinhos com folga menor que um bloco viram um só."""
    el = []
    for u0, u1, base, topo, tp in vaos:
        if z0 == topo and not ultima_estrutural:
            el.append((u0 - tr, u1 + tr, "verga"))
        elif tp in ("janela", "varanda") and z0 == base - h:     # contraverga / cinta da mureta
            el.append((u0 - tr, u1 + tr, "contraverga"))
    return _uniao_tipada(el, folga=P)


def _peca(x, w, P, tol):
    """Classifica uma sobra: inteiro, meio, corte (≥ 5 cm) ou enchimento (< 5 cm)."""
    if w >= P - tol:
        return (x, w, "int")
    if abs(w - P / 2) <= tol:
        return (x, w, "meio")
    if w >= CORTE_MIN_CM:
        return (x, w, "corte")
    return (x, w, "ench")


def _grade(a, b, fase, P, tol):
    """Arrumação regular de [a, b] na grade de juntas fase + P·i: blocos inteiros no meio; a sobra do
    começo e a do fim (até a primeira/última junta da grade) viram meio bloco, corte ou enchimento,
    encostados na ponta do trecho. Sobra até a tolerância vai para as juntas (repartida entre os blocos
    inteiros e meios do trecho). None se a soma do que vai para as juntas passa da tolerância."""
    comp = b - a
    if comp <= tol:
        return []
    r0 = (fase - a) % P
    if r0 >= P - tol:
        r0 -= P
    out, x = [], a
    if r0 > tol:
        if a + r0 >= b - tol:
            return [_peca(a, comp, P, tol)]
        out.append(_peca(a, r0, P, tol))
        x = a + r0
    while b - x >= P - tol:
        w = P if b - (x + P) > tol else b - x
        out.append((x, w, "int"))
        x += w
    r1 = b - x
    if r1 > tol:
        out.append(_peca(x, r1, P, tol))
    elif r1 > 0 and out:
        x0, w0, k0 = out[-1]
        out[-1] = (x0, w0 + r1, k0)
    nominal = {"int": P, "meio": P / 2}
    regs = [i for i, p in enumerate(out) if p[2] in nominal]
    sobra = sum(out[i][1] - nominal[out[i][2]] for i in regs)
    if abs(sobra) > tol + 1e-6:
        return None
    if regs and abs(sobra) > 0.05:
        dw = sobra / len(regs)
        x, novo = a, []
        for x0, w, k in out:
            w = nominal[k] + dw if k in nominal else w
            novo.append((x, w, k))
            x += w
        out = novo
    return out


def _custo(pcs, ref, bordas, P):
    """(juntas a prumo, cortes + enchimentos, enchimentos, cortes no meio do pano, grade desencontrada
    de bloco especial vizinho, amarrações fracas, cortes longe de vão, peças).
    ref: juntas a evitar (fiada de baixo e bordas das peças fixas da de cima), em ordem.
    bordas: o que limita o trecho de cada lado ('vao', 'especial' ou 'canto'). Junto a bloco especial
    as juntas do trecho devem cair na mesma grade da junta do especial, senão a fiada de cima não
    consegue se amarrar às duas sem corte."""
    prumo = fraca = 0
    js = [x for x, _, _ in pcs[1:]]
    for x in js:
        i = bisect.bisect_left(ref, x - FRACA_CM)
        d = min((abs(x - ref[j]) for j in (i, i + 1) if j < len(ref)), default=99.0)
        if d < PRUMO_CM - 1e-6:
            prumo += 1
        elif d < FRACA_CM - 1e-6:
            fraca += 1
    cortes = ench = meio = longe = 0
    for i, (_, _, k) in enumerate(pcs):
        if k in ("corte", "ench"):
            cortes += 1
            ench += k == "ench"
            if 0 < i < len(pcs) - 1:
                meio += 1
                longe += 1
            elif bordas[0 if i == 0 else 1] != "vao":
                longe += 1
    grade = 0
    if js:
        for lado, fj in ((0, pcs[0][0]), (1, pcs[-1][0] + pcs[-1][1])):
            if bordas[lado] == "especial":
                d = abs(min(js, key=lambda j: abs(j - fj)) - fj) % P
                grade += min(d, P - d) > PRUMO_CM
    return (prumo, cortes, ench, meio, grade, fraca, longe, len(pcs))


_CACHE: dict = {}


def _melhor_grade(a, b, P, tol, juntas_ant, bordas):
    """Melhor arrumação do trecho [a, b]: testa as grades que encaixam numa das pontas ou ficam a meio
    bloco das juntas da fiada de baixo; se nenhuma evita junta a prumo, busca exaustiva (com corte no
    meio do pano, penalizado)."""
    if b - a <= tol:
        return []
    if b - a < CORTE_MIN_CM:
        return [(a, b - a, "ench")]
    ref = sorted(j for j in juntas_ant if a - FRACA_CM <= j <= b + FRACA_CM)
    chave = (round(a, 2), round(b, 2), P, tol, tuple(round(j, 2) for j in ref), bordas)
    if chave in _CACHE:
        return _CACHE[chave]
    fases = {round((a + d) % P * 2) / 2 for d in range(0, P, 5)}
    fases |= {round((b + d) % P * 2) / 2 for d in (0, P / 2)}
    fases |= {round((j + P / 2 + d) % P * 2) / 2 for j in ref for d in (0, -5, 5, -10, 10)}
    # sobra menor que um corte vai para as juntas do trecho (até AJUSTE_JUNTA_CM por junta)
    tol_j = max(tol, min(AJUSTE_JUNTA_CM * math.ceil((b - a) / P), CORTE_MIN_CM - 0.01))
    melhor = None
    for f in sorted(fases):
        for t_ in ((tol, tol_j) if tol_j > tol else (tol,)):
            pcs = _grade(a, b, f, P, t_)
            if pcs is None:
                continue
            c = _custo(pcs, ref, bordas, P)
            if melhor is None or c < melhor[0]:
                melhor = (c, pcs)
    if melhor is None:
        melhor = ((99,), [_peca(a, b - a, P, tol)])
    if melhor[0][0] and ref:
        bus = _busca(a, b, P, tol, ref)
        if bus:
            c = _custo(bus, ref, bordas, P)
            if c < melhor[0]:
                melhor = (c, bus)
    _CACHE[chave] = melhor[1]
    return melhor[1]


def _busca(a, b, P, tol, ref, passo=0.5):
    """Busca exaustiva (programação dinâmica em passos de 0,5 cm) da sequência de peças do trecho:
    inteiro, meio ou corte (no começo, de qualquer medida ≥ 5 cm; no meio do pano, em múltiplos de
    2,5 cm; no fim, fecha o trecho). Minimiza, nesta ordem: juntas a prumo, cortes, cortes no meio do
    pano, peças."""
    n = int(round((b - a) / passo))
    if n <= 0:
        return []

    def prumo(x):
        xc = a + x * passo
        i = bisect.bisect_left(ref, xc - PRUMO_CM + 1e-6)
        return 1 if i < len(ref) and ref[i] < xc + PRUMO_CM - 1e-6 else 0

    inf = (10 ** 9,)
    melhor = [inf] * (n + 1)
    de = [None] * (n + 1)
    melhor[0] = (0, 0, 0, 0)
    k_tol, k_min = int(round(tol / passo)), int(round(CORTE_MIN_CM / passo))
    k_max = int(round((P - CORTE_MIN_CM) / passo))
    fixos = [(int(round(P / passo)), "int", 0), (int(round(P / 2 / passo)), "meio", 0)]
    no_meio = fixos + [(int(round(c / passo)), "corte", 1) for c in (x * 2.5 for x in range(2, int(P / 2.5)))
                       if CORTE_MIN_CM <= c <= P - CORTE_MIN_CM]
    no_comeco = fixos + [(w, "corte", 1) for w in range(k_min, k_max + 1)]
    for x in range(n + 1):
        if melhor[x] == inf:
            continue
        pr, ct, md, pc = melhor[x]
        for w, k, c in (no_comeco if x == 0 else no_meio):
            y = x + w
            if y > n + k_tol:
                continue
            fecha = abs(n - y) <= k_tol
            if not fecha and n - y < k_min:
                continue                      # sobraria corte pequeno
            y2 = n if fecha else y
            custo = (pr + (0 if fecha else prumo(y)), ct + c, md + (1 if c and x and not fecha else 0), pc + 1)
            if custo < melhor[y2]:
                melhor[y2], de[y2] = custo, (x, w if not fecha else n - x, k)
        r = n - x                             # fechar com um corte do tamanho exato
        if k_min <= r <= k_max:
            custo = (pr, ct + 1, md, pc + 1)
            if custo < melhor[n]:
                melhor[n], de[n] = custo, (x, r, "corte")
    if melhor[n] == inf:
        return None
    out, y = [], n
    while y > 0:
        x, w, k = de[y]
        out.append((a + x * passo, w * passo, k))
        y = x
    return out[::-1]


def _juntas(pecas):
    """Juntas verticais internas de uma fiada (encontro de duas peças vizinhas)."""
    pcs = sorted((p for p in pecas if p[2] not in ("vao", "cruzamento")), key=lambda p: p[0])
    return [b[0] for a, b in zip(pcs, pcs[1:]) if abs(a[0] + a[1] - b[0]) < 0.6]


def _acertar(pecas, folga=0.5):
    """Peças vizinhas com folga ou sobreposição de até 'folga' cm passam a se tocar exatamente
    (diferenças de arredondamento nas pontas de bloco especial e de vão)."""
    pcs = sorted(pecas, key=lambda p: p[0])
    out = []
    for x, w, k in pcs:
        if out:
            x0, w0, k0 = out[-1]
            d_ = x - (x0 + w0)
            if 0 < abs(d_) <= folga:
                if k in ("vao", "cruzamento"):
                    out[-1] = (x0, x - x0, k0)          # a peça anterior se ajusta ao vão
                else:
                    x, w = x0 + w0, w + (x - (x0 + w0))
        out.append((x, w, k))
    return out


def _uniao(iv):
    out = []
    for a, b in sorted(iv):
        if out and a <= out[-1][1]:
            out[-1] = (out[-1][0], max(out[-1][1], b))
        else:
            out.append((a, b))
    return out


def _uniao_tipada(iv, folga=0.0):
    """Une intervalos (a, b, tipo) que se sobrepõem ou ficam a menos de 'folga'; vale o tipo do primeiro."""
    out = []
    for a, b, t in sorted(iv):
        if out and a <= out[-1][1] + folga:
            out[-1] = (out[-1][0], max(out[-1][1], b), out[-1][2])
        else:
            out.append((a, b, t))
    return out


def _bloco_T(t, pT, ocup, evitar, ini, fim, tol):
    """Posição do bloco especial de T: centrado no encontro; se bater em vão, verga ou outra peça fixa
    (ou deixar sobra menor que 5 cm), desloca até 20 cm. None se não couber."""
    for d_ in (0, 5, -5, 10, -10, 15, -15, 20, -20):
        a, b = t + d_ - pT / 2, t + d_ + pT / 2
        if a < ini - 0.01 or b > fim + 0.01:
            continue
        if any(a < y1 - 0.01 and b > y0 + 0.01 for y0, y1, *_ in ocup + evitar):
            continue
        esq = min([a - ini] + [a - y1 for y0, y1, *_ in ocup if y1 <= a + 0.01])
        dir_ = min([fim - b] + [y0 - b for y0, y1, *_ in ocup if y0 >= b - 0.01])
        if tol < esq < CORTE_MIN_CM or tol < dir_ < CORTE_MIN_CM:
            continue
        return a, b
    return None


def paginar_linha(L: dict, familia: str, pe_direito_m: float, prem=PREMISSAS, guardar=False):
    fam = FAMILIAS[familia] if L["tipo"] == "estrutural" else VEDACAO
    P = fam["passo"]
    h, tol, tr = prem["fiada_cm"], prem["tolerancia_cm"], prem["transpasse_verga_cm"]
    meia_t = prem["meia_espessura_parede_cm"]
    n = round(pe_direito_m * 100 / h)
    comp = L["comprimento_cm"]
    larg = fam["inteiro"].split("×")[0]
    cont = Counter()
    fiadas = []
    vaos = _vaos_cm(L, h)
    pen = L.get("pen", {})                           # pontas em T que entram na parede que passa
    slots = {round(t, 1): bl for t, bl in L.get("slots", [])}
    # 1ª passada: o que é fixo em cada fiada (pontas, vãos, cruzamentos, blocos especiais) e as canaletas
    plano = []
    for k in range(n):
        z0 = k * h
        respaldo = L["tipo"] == "estrutural" and k == n - 1
        par = k % 2 == 0
        lim = []
        for lado, tipo in (("a", L["ponta_a"]), ("b", L["ponta_b"])):
            if tipo == "L":
                passa = (L["o"] == "h") == par
                ext = meia_t if passa else -meia_t
            elif tipo == "T" and lado in pen and par and not respaldo and k not in pen[lado]:
                passa, ext = True, meia_t            # amarração direta: entra na parede que passa
            elif tipo in ("T", "X"):
                passa, ext = False, -meia_t
            else:
                passa, ext = False, 0.0
            lim.append((ext, passa, tipo))
        ini, fim = -lim[0][0], comp + lim[1][0]
        ocup = [(a, b, "vao") for a, b in _uniao([(u0, u1) for u0, u1, base, topo, _ in vaos if base <= z0 < topo])]
        # cruzamento em X: estrutural passa sempre sobre vedação; mesmo tipo alterna por fiada
        for u_x, tipo_x in L.get("xs", []):
            passa = L["tipo"] == "estrutural" if L["tipo"] != tipo_x else (L["o"] == "h") == par
            if not passa:
                ocup.append((u_x - meia_t, u_x + meia_t, "cruzamento"))
        faixas = [(ini - 1, fim + 1, "respaldo")] if respaldo else _faixas_canaleta(vaos, z0, False, tr, P, h)
        if not respaldo:
            if fam.get("L"):
                nomeL, pL = fam["L"]
                if lim[0][1]:
                    ocup.append((ini, ini + pL, "especial")); cont[nomeL] += 1
                if lim[1][1]:
                    ocup.append((fim - pL, fim, "especial")); cont[nomeL] += 1
            if fam.get("T"):
                nomeT, pT = fam["T"]
                for t in L.get("ts", []):
                    bl = slots.get(round(t, 1))
                    if bl is not None and par:
                        if k in bl:
                            cont["amarração T sem bloco especial (junto a vão)"] += 1
                        else:
                            ocup.append((t - meia_t, t + meia_t, "cruzamento"))
                    elif not par:
                        pos = _bloco_T(t, pT, ocup, faixas, ini, fim, tol)
                        if pos:
                            ocup.append((pos[0], pos[1], "especial")); cont[nomeT] += 1
                        else:
                            cont["amarração T sem bloco especial (junto a vão)"] += 1
        ocup = sorted((max(a, ini), min(b, fim), t) for a, b, t in ocup if min(b, fim) > max(a, ini) + 0.01)
        plano.append((ini, fim, ocup, faixas, respaldo))
    # 2ª passada: preenche cada trecho livre na grade, amarrado com a fiada de baixo e sem juntas
    # sobre as bordas das peças fixas da fiada de cima
    juntas_ant: list = []
    for k, (ini, fim, ocup, faixas, respaldo) in enumerate(plano):
        acima = [x for a, b, t in (plano[k + 1][2] if k + 1 < n else []) if t == "especial" for x in (a, b)]
        ref = sorted(juntas_ant + acima)
        pecas = []
        x, borda = ini, "canto"
        for b0, b1, tp in ocup:
            if b0 < x:
                b0 = x
            if b1 <= b0:
                continue
            lim_tp = tp if tp in ("vao", "especial") else "canto"
            pecas += _melhor_grade(x, b0, P, tol, ref, (borda, lim_tp))
            pecas.append((b0, b1 - b0, tp))
            x, borda = b1, lim_tp
        pecas += _melhor_grade(x, fim, P, tol, ref, (borda, "canto"))
        # canaletas: peças que caem nas faixas de verga/contraverga (ou toda a fiada de respaldo)
        can = "J" if respaldo and L["fachada"] else "U"
        final = []
        for x0, w, tp in _acertar(pecas):
            if tp in BLOCOS:
                sob = [(min(x0 + w, b_) - max(x0, a_), t_) for a_, b_, t_ in faixas]
                sob = max(sob, default=(0, None))
                if sob[0] > 1.0:
                    nome = f"canaleta {can} {larg}×19×{P - 1}"
                    cont[nome if tp != "meio" else f"meia canaleta {can} {larg}×19×{P // 2 - 1}"] += 1
                    if sob[1] in ("verga", "contraverga"):
                        cont[f"{sob[1]}s (m)"] += w / 100
                        cont[f"{sob[1]}s {L['tipo']} (m)"] += w / 100
                    final.append((x0, w, can, tp))
                    continue
            final.append((x0, w, tp, tp))
        if respaldo:
            cont["cinta de respaldo (m)"] += (fim - ini - sum(b - a for a, b, t in ocup if t == "cruzamento")) / 100
        # contagem das peças comuns e dos cortes (onde ficam)
        for i, (x0, w, tp, base) in enumerate(final):
            if tp == "int":
                cont[fam["inteiro"]] += 1
            elif tp == "meio":
                cont[fam["meio"]] += 1
            elif base == "ench":
                cont["enchimentos de argamassa (peças)"] += 1
            if base != "corte":
                continue
            cont["cortes (peças)"] += 1
            cont["cortes (cm)"] += w
            if tp == "corte":       # corte de bloco (o de canaleta já conta como canaleta)
                cont["blocos para cortes (peças)"] += 1
            viz = []
            if i > 0 and abs(final[i - 1][0] + final[i - 1][1] - x0) < 0.6:
                viz.append(final[i - 1][3])
            if i + 1 < len(final) and abs(final[i + 1][0] - (x0 + w)) < 0.6:
                viz.append(final[i + 1][3])
            if "vao" in viz:
                cont["cortes junto a vão"] += 1
            else:
                cont["cortes em trecho corrido"] += 1
                if len(viz) == 2 and all(v in BLOCOS for v in viz):
                    cont["cortes no meio do pano"] += 1
        nomes = {"int": "inteiro", "ench": "enchimento"}
        pecas = [(x0, w, nomes.get(tp, tp)) for x0, w, tp, _ in final]
        js = _juntas(pecas)
        cont["juntas a prumo"] += sum(1 for j_ in js if any(abs(j_ - a) < PRUMO_CM for a in juntas_ant)) if k else 0
        juntas_ant = js
        if guardar:
            fiadas.append([(round(a, 1), round(round(a + w, 1) - round(a, 1), 1), t) for a, w, t in pecas])
    cont["linhas fechadas sem corte"] += 1 if cont["cortes (peças)"] == 0 else 0
    # ajuste de modulação: quanto o comprimento da 1ª fiada teria de mudar para fechar
    # em múltiplo de meio bloco (sem contar vãos)
    passo = P / 2
    run0 = comp + sum((meia_t if ((L["o"] == "h") and t == "L") else (-meia_t if t in ("L", "T", "X") else 0.0))
                      for t in (L["ponta_a"], L["ponta_b"]))
    resto = run0 % passo
    cont["ajuste de modulação (cm)"] += min(resto, passo - resto)
    cont["linhas que fecham no módulo"] += 1 if min(resto, passo - resto) <= tol else 0
    return cont, fiadas


def _cruzamentos(linhas: list[dict], m_por_pt: float, folga_pt: float = 6.0):
    """Linhas que se cruzam pelo meio (X): guarda em cada uma a posição (cm, a partir do início)
    e o tipo da outra. Encontros na ponta (L, T) já são tratados pelas pontas."""
    for L in linhas:
        L["xs"] = []
    for A in linhas:
        for B in linhas:
            if A["o"] != "h" or B["o"] != "v":
                continue
            if A["ini"] + folga_pt < B["c"] < A["fim"] - folga_pt and B["ini"] + folga_pt < A["c"] < B["fim"] - folga_pt:
                A["xs"].append(((B["c"] - A["ini"]) * m_por_pt * 100, B["tipo"]))
                B["xs"].append(((A["c"] - B["ini"]) * m_por_pt * 100, A["tipo"]))


def _penetracoes(linhas: list[dict], m_por_pt: float, pe_direito_m: float, familia: str, prem=PREMISSAS):
    """Encontros em T entre paredes estruturais com amarração direta: a ponta da que chega entra na que
    passa nas fiadas pares. Guarda na que chega {lado: fiadas sem amarração} e na que passa a lista
    [(posição do encontro em cm, fiadas sem amarração)]. Fica sem amarração direta a fiada em que o
    encontro cai num vão (ou a menos de 5 cm dele), numa verga/contraverga ou na cinta de respaldo."""
    h, tr, meia_t = prem["fiada_cm"], prem["transpasse_verga_cm"], prem["meia_espessura_parede_cm"]
    n = round(pe_direito_m * 100 / h)
    P = FAMILIAS[familia]["passo"]
    for L in linhas:
        L["pen"], L["slots"] = {}, []
    for A in linhas:
        if A["tipo"] != "estrutural":
            continue
        for lado in ("a", "b"):
            if A["ponta_" + lado] != "T":
                continue
            u = A["ini"] if lado == "a" else A["fim"]
            for B in linhas:
                if B is A or B["tipo"] != "estrutural" or B["o"] == A["o"]:
                    continue
                if not (abs(B["c"] - u) <= 3 and B["ini"] + 3 < A["c"] < B["fim"] - 3):
                    continue
                t = (A["c"] - B["ini"]) * m_por_pt * 100
                t = next((x for x in B["ts"] if abs(x - t) <= 2), None)
                if t is None:
                    continue
                vaos = _vaos_cm(B, h)
                bloq = set()
                for k in range(n):
                    z0 = k * h
                    vk = [(u0, u1) for u0, u1, base, topo, _ in vaos if base <= z0 < topo]
                    el = _faixas_canaleta(vaos, z0, False, tr, P, h)
                    if k == n - 1 or any(t - meia_t - CORTE_MIN_CM < b_ and t + meia_t + CORTE_MIN_CM > a_ for a_, b_ in vk) or \
                            any(t - meia_t < b_ and t + meia_t > a_ for a_, b_, _ in el):
                        bloq.add(k)
                A["pen"][lado] = bloq
                B["slots"].append((t, bloq))
                break


def paginar(dados: dict, familia: str, guardar_vista: str | None = None, guardar_todas: bool = False):
    """Paginação de todas as linhas de parede, por pavimento. Devolve (contagem por pavimento, linhas).
    As peças bloco a bloco são guardadas para a vista 'guardar_vista' (ou para todas, com guardar_todas)."""
    pd = dados["premissas"]["pe_direito_m"]
    m = {v["id"]: v["m_por_pt"] for v in dados["vistas"]}
    por_pav, detalhes = {}, []
    for v in dados["vistas"]:
        ps = [p for p in dados["paredes"] if p["vista"] == v["id"]]
        linhas = linhas_de_parede(ps, m[v["id"]])
        _cruzamentos(linhas, m[v["id"]])
        _penetracoes(linhas, m[v["id"]], pd.get(v["titulo"], 2.6), familia)
        guardar = guardar_todas or v["id"] == guardar_vista
        tot = Counter()
        for L in linhas:
            cont, fiadas = paginar_linha(L, familia, pd.get(v["titulo"], 2.6), guardar=guardar)
            cont["linhas"] += 1
            tot.update(cont)
            if guardar:
                detalhes.append({**{k: L[k] for k in ("id", "o", "tipo", "fachada", "ponta_a", "ponta_b", "ts", "xs", "segmentos")},
                                 "vista": v["id"],
                                 "eixo": [L["ini"], L["c"], L["fim"], L["c"]] if L["o"] == "h" else [L["c"], L["ini"], L["c"], L["fim"]],
                                 "comprimento_cm": round(L["comprimento_cm"], 1), "fiadas": fiadas,
                                 "cortes": cont["cortes (peças)"], "contagem": dict(cont)})
        if linhas:
            por_pav[v["titulo"]] = tot
    return por_pav, detalhes


def juntas_a_prumo(fiadas, tol_cm: float = PRUMO_CM) -> int:
    """Conta juntas verticais internas que caem a menos de tol_cm de uma junta da fiada de baixo
    (junta a prumo = bloco sobre bloco, sem amarração)."""
    def juntas(f):
        pcs = sorted((p for p in f if p[2] != "vao"), key=lambda p: p[0])
        return [b[0] for a, b in zip(pcs, pcs[1:]) if abs(a[0] + a[1] - b[0]) < 0.6]
    total = 0
    ant = None
    for f in fiadas:
        js = juntas(f)
        if ant is not None:
            total += sum(1 for j in js if any(abs(j - a) < tol_cm for a in ant))
        ant = js
    return total
