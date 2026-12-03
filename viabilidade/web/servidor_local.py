#!/usr/bin/env python3
"""AGEO · Terrenos — servidor local.

Abre o app no navegador por http://localhost e deixa os lotes do mapa "clicáveis":
a página pede o lote ao programa, e o programa pergunta ao Zoneamento On-Line da
Prefeitura de Campinas. Isso é preciso porque o site da Prefeitura não deixa
outra página ler as respostas dele direto no navegador (não tem CORS).

Uso (no computador, com internet do Brasil):
    python servidor_local.py              abre o app
    python servidor_local.py --testar -22.9056 -47.0608
                                          só consulta um ponto e mostra a resposta

Fica só no seu computador (127.0.0.1). Repassa apenas quatro consultas fixas
do Zoneamento On-Line; não guarda nada em disco.
"""
import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

VERSAO = 1
ORIGEM_PMC = "https://zoneamento.campinas.sp.gov.br"
PASTA = os.path.dirname(os.path.abspath(__file__))
PAGINAS = ("estudo.html", "ageo-terrenos.html")  # a primeira que existir abre em "/"
# Campinas com folga: recusa pontos fora daqui
LAT = (-23.25, -22.55)
LNG = (-47.45, -46.70)

ORIGEM = ORIGEM_PMC
_cache = {}
_trava = threading.Lock()
CACHE_SEG = 3600
CACHE_MAX = 800


class ErroConsulta(Exception):
    pass


def _num(txt, faixa):
    try:
        v = float(txt)
    except (TypeError, ValueError):
        raise ErroConsulta("coordenada inválida")
    if not (faixa[0] <= v <= faixa[1]):
        raise ErroConsulta("ponto fora de Campinas")
    return "%.7f" % v


def _codigo(txt):
    c = re.sub(r"\D", "", txt or "")
    if not (8 <= len(c) <= 14):
        raise ErroConsulta("código cartográfico inválido (use 12 dígitos)")
    return c


def montar_url(rota, q):
    """Traduz uma rota local em uma URL fixa do Zoneamento On-Line. Nada além destas."""
    g = lambda k: (q.get(k) or [""])[0]
    if rota == "cartografico":
        lat, lng = _num(g("lat"), LAT), _num(g("lng"), LNG)
        return "/novo_zoneamento/calc_cartografico.php?" + urllib.parse.urlencode({"X": lng, "Y": lat, "srid": "4326"})
    if rota == "zona":
        lat, lng = _num(g("lat"), LAT), _num(g("lng"), LNG)
        return "/novo_zoneamento/calc_zona.php?" + urllib.parse.urlencode({"X": lng, "Y": lat})
    if rota == "codigo":
        return "/novo_zoneamento/posicao_cartografico_financas.php?" + urllib.parse.urlencode({"cod_cartografico": _codigo(g("cod"))})
    if rota == "cib":
        return "/novo_zoneamento/posicao_cartografico_financas.php?" + urllib.parse.urlencode({"cod_cib": _codigo(g("cib"))})
    raise ErroConsulta("consulta desconhecida")


CABECALHOS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
    "Accept": "application/json, text/javascript, */*; q=0.01",
    "X-Requested-With": "XMLHttpRequest",
    "Referer": ORIGEM_PMC + "/",
}


def _baixar_python(url):
    req = urllib.request.Request(url, headers=CABECALHOS)
    with urllib.request.urlopen(req, timeout=20) as r:
        return r.read(2_000_000)


def _baixar_curl(url):
    # Plano B: o curl do Windows usa os certificados do sistema, que às vezes
    # aceitam o site da Prefeitura quando o Python não aceita.
    exe = shutil.which("curl") or shutil.which("curl.exe")
    if not exe:
        raise ErroConsulta("o Python não conseguiu abrir o site da Prefeitura e não achei o curl")
    cmd = [exe, "-sS", "--fail", "--max-time", "20", "--compressed"]
    for k, v in CABECALHOS.items():
        cmd += ["-H", "%s: %s" % (k, v)]
    cmd.append(url)
    p = subprocess.run(cmd, capture_output=True, timeout=30)
    if p.returncode != 0:
        raise ErroConsulta("curl: " + p.stderr.decode("utf-8", "replace").strip()[:200])
    return p.stdout


def consultar(rota, q):
    url = ORIGEM + montar_url(rota, q)
    agora = time.time()
    with _trava:
        c = _cache.get(url)
        if c and agora - c[0] < CACHE_SEG:
            return c[1]
    try:
        bruto = _baixar_python(url)
    except urllib.error.HTTPError as e:
        raise ErroConsulta("a Prefeitura respondeu HTTP %s" % e.code)
    except Exception as e:  # SSL, rede: tenta pelo curl
        try:
            bruto = _baixar_curl(url)
        except ErroConsulta as e2:
            raise ErroConsulta("%s (%s)" % (e2, type(e).__name__))
    txt = bruto.decode("utf-8", "replace").strip().lstrip("﻿")
    if not txt:
        raise ErroConsulta("a Prefeitura respondeu vazio")
    try:
        dado = json.loads(txt)
    except ValueError:
        raise ErroConsulta("a Prefeitura não respondeu em JSON: " + re.sub(r"\s+", " ", txt)[:160])
    with _trava:
        if len(_cache) >= CACHE_MAX:
            _cache.clear()
        _cache[url] = (agora, dado)
    return dado


class Pedido(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=PASTA, **k)

    def log_message(self, fmt, *args):
        # mostra só as consultas à Prefeitura (não as páginas e imagens)
        if "/pmc/" in (getattr(self, "path", "") or ""):
            sys.stderr.write("  %s\n" % (fmt % args))

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def _json(self, cod, dado):
        corpo = json.dumps(dado, ensure_ascii=False).encode("utf-8")
        self.send_response(cod)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(corpo)))
        self.end_headers()
        self.wfile.write(corpo)

    def do_GET(self):
        u = urllib.parse.urlsplit(self.path)
        if u.path.startswith("/pmc/"):
            rota = u.path[5:]
            if rota == "status":
                return self._json(200, {"ok": True, "versao": VERSAO})
            try:
                return self._json(200, {"ok": True, "dado": consultar(rota, urllib.parse.parse_qs(u.query))})
            except ErroConsulta as e:
                return self._json(200, {"ok": False, "erro": str(e)})
        if u.path in ("/", "/index.html"):
            for p in PAGINAS:
                if os.path.exists(os.path.join(PASTA, p)):
                    self.send_response(302)
                    self.send_header("Location", "/" + p)
                    self.end_headers()
                    return
        return super().do_GET()

    def do_POST(self):
        self.send_error(405)


def servir(porta, abrir):
    srv = None
    for p in range(porta, porta + 20):
        try:
            srv = ThreadingHTTPServer(("127.0.0.1", p), Pedido)
            break
        except OSError:
            continue
    if not srv:
        sys.exit("Não achei uma porta livre entre %d e %d." % (porta, porta + 19))
    url = "http://localhost:%d/" % srv.server_address[1]
    print("AGEO · Terrenos aberto em %s" % url)
    print("Lotes clicáveis: consulta o Zoneamento On-Line (%s)." % ORIGEM)
    print("Deixe esta janela aberta enquanto usa. Para fechar: Ctrl+C.\n")
    if abrir:
        threading.Timer(0.6, lambda: webbrowser.open(url)).start()
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print("\nFechado.")


def testar(lat, lng, cod):
    q = {"lat": [str(lat)], "lng": [str(lng)]}
    pedidos = [("cartografico", q), ("zona", q)]
    if cod:
        pedidos.append(("codigo", {"cod": [cod]}))
    for rota, qq in pedidos:
        print("== %s  %s" % (rota, ORIGEM + montar_url(rota, qq)))
        try:
            d = consultar(rota, qq)
            s = json.dumps(d, ensure_ascii=False, indent=1)
            print(s if len(s) < 3000 else s[:3000] + "\n  ...(cortado)")
        except ErroConsulta as e:
            print("  ERRO:", e)
        print()


def main():
    global ORIGEM
    ap = argparse.ArgumentParser(description="AGEO · Terrenos — abre o app e consulta lotes no Zoneamento On-Line.")
    ap.add_argument("--porta", type=int, default=8765)
    ap.add_argument("--nao-abrir", action="store_true", help="não abre o navegador sozinho")
    ap.add_argument("--testar", nargs=2, metavar=("LAT", "LNG"), type=float, help="consulta um ponto e sai")
    ap.add_argument("--codigo", help="com --testar: também procura este código cartográfico")
    ap.add_argument("--origem", help=argparse.SUPPRESS)  # só para testes automáticos
    a = ap.parse_args()
    if a.origem:
        if not re.match(r"^http://127\.0\.0\.1:\d+$", a.origem):
            sys.exit("--origem só aceita http://127.0.0.1:PORTA (testes)")
        ORIGEM = a.origem
    if a.testar:
        testar(a.testar[0], a.testar[1], a.codigo)
    else:
        servir(a.porta, not a.nao_abrir)


if __name__ == "__main__":
    main()
