// Tela do estudo de terreno (AGEO). Liga o formulário do lote, o motor, o mapa, o 3D e a planta.
// Os dados do lote ficam só neste navegador (localStorage) ou no JSON que você exportar.
(function () {
  "use strict";
  const R = window.REGRAS, M = window.Motor;
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = M.fmt, n0 = (v) => fmt(v, 0), n1 = (v) => fmt(v, 1), n2 = (v) => fmt(v, 2);
  const brl = (v) => !isFinite(v) ? "—" : (v < 0 ? "−" : "") + "R$ " + (Math.abs(v) >= 1e6 ? fmt(Math.abs(v) / 1e6, 1) + " mi" : Math.abs(v) >= 1e4 ? fmt(Math.abs(v) / 1e3, 0) + " mil" : fmt(Math.abs(v), 0));
  const brlC = (v) => !isFinite(v) ? "—" : (v < 0 ? "−" : "") + "R$ " + fmt(Math.abs(v), 0);
  const pct = (v, d) => !isFinite(v) ? "—" : fmt(v * 100, d == null ? 1 : d) + "%";
  const fonteTx = (f) => !f ? "" : [f.lei, f.art].filter(Boolean).join(", ") + (f.nota ? ` — ${f.nota}` : "");
  const icon = (d) => `<svg class="i" viewBox="0 0 24 24">${d}</svg>`;
  const ICON = {
    lapis: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', alvo: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8"/>',
    abrir: '<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>', copia: '<rect x="8" y="8" width="12" height="12" rx="1"/><path d="M4 16V4h12"/>',
    lixo: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', baixar: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>', subir: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
  };

  // ------------------------------------------------------------ estado
  const CAMPINAS = [-22.9056, -47.0608];
  const CHAVE_ATUAL = "ageo.terrenos.atual", CHAVE_LISTA = "ageo.terrenos.lista";
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const LEITURAS_PADRAO = { faixaA: true, chanfro: true, c1SoAcima10: false, c2SemTetoZona: false, usarDispensaA: false, efp: false, janelasNaDivisa: false };
  function novoEstado(exemplo) {
    return {
      v: 1, id: uid(), nome: exemplo ? "Exemplo: lote 30 × 50 na ZM2" : "Novo estudo", criado: Date.now(), atualizado: Date.now(),
      forma: "ret",
      ret: { frente: 30, prof: 50, esquina: "nao", ruaFundo: false, centro: CAMPINAS.slice(), giro: 0 },
      mapa: null,
      zona: exemplo ? "ZM2" : "", fonteZona: exemplo ? "exemplo" : "nao", caBas: 1, codigo: "", endereco: "", areaMatricula: null,
      opcoes: Object.assign({ loteAntigo: false, gleba: false, bairroProtegido: false, tetoViracopos: null, alturaAlvo: null }, LEITURAS_PADRAO),
      regime: "mercado", cenario: "vigente", programa: {}, economia: {}, conferidos: {}, notas: "",
    };
  }
  // Junta um estado salvo (ou importado) com os padrões, só com as chaves conhecidas.
  function sanear(x) {
    const b = novoEstado(false);
    if (!x || typeof x !== "object") return b;
    const num = (v, d) => (v === null || v === "" || v === undefined || !isFinite(+v)) ? d : +v;
    const str = (v, d) => typeof v === "string" ? v.slice(0, 200) : d;
    b.id = str(x.id, b.id); b.nome = str(x.nome, b.nome); b.criado = num(x.criado, b.criado); b.atualizado = num(x.atualizado, b.atualizado);
    b.forma = x.forma === "mapa" ? "mapa" : "ret";
    if (x.ret) {
      b.ret.frente = num(x.ret.frente, 30); b.ret.prof = num(x.ret.prof, 50);
      b.ret.esquina = ["nao", "direita", "esquerda"].includes(x.ret.esquina) ? x.ret.esquina : "nao";
      b.ret.ruaFundo = !!x.ret.ruaFundo; b.ret.giro = num(x.ret.giro, 0);
      if (Array.isArray(x.ret.centro) && x.ret.centro.length === 2) b.ret.centro = [num(x.ret.centro[0], CAMPINAS[0]), num(x.ret.centro[1], CAMPINAS[1])];
    }
    if (x.mapa && Array.isArray(x.mapa.ll) && x.mapa.ll.length >= 3) {
      const ll = x.mapa.ll.filter(p => Array.isArray(p) && isFinite(+p[0]) && isFinite(+p[1])).map(p => [+p[0], +p[1]]);
      if (ll.length >= 3) {
        const tipos = Array.isArray(x.mapa.tipos) && x.mapa.tipos.length === ll.length && x.mapa.tipos.every(t => M.TIPOS.includes(t)) ? x.mapa.tipos.slice() : null;
        b.mapa = { ll, tipos };
      }
    }
    if (b.forma === "mapa" && !b.mapa) b.forma = "ret";
    b.zona = R.zonas[x.zona] ? x.zona : "";
    b.fonteZona = ["ficha", "online", "certidao", "mapa", "nao", "exemplo"].includes(x.fonteZona) ? x.fonteZona : "nao";
    b.caBas = num(x.caBas, 1); b.codigo = str(x.codigo, "").replace(/\D/g, "").slice(0, 14); b.endereco = str(x.endereco, "");
    b.areaMatricula = num(x.areaMatricula, null);
    if (x.opcoes) for (const k of Object.keys(b.opcoes)) {
      if (typeof b.opcoes[k] === "boolean") b.opcoes[k] = k in x.opcoes ? !!x.opcoes[k] : b.opcoes[k];
      else b.opcoes[k] = num(x.opcoes[k], null);
    }
    if (x.opcoes && isFinite(+x.opcoes.pePiso) && +x.opcoes.pePiso > 2) b.opcoes.pePiso = +x.opcoes.pePiso;
    b.regime = R.regimes[x.regime] ? x.regime : "mercado";
    b.cenario = x.cenario === "plc98" ? "plc98" : "vigente";
    const soNum = (o, pad) => { const r = {}; if (!o || typeof o !== "object") return r; for (const k of Object.keys(pad)) { if (k in o) { if (pad[k] && typeof pad[k] === "object") { r[k] = {}; for (const j of Object.keys(pad[k])) if (o[k] && isFinite(+o[k][j]) && o[k][j] !== null && o[k][j] !== "") r[k][j] = +o[k][j]; } else if (typeof pad[k] === "boolean") r[k] = !!o[k]; else if (o[k] !== null && o[k] !== "" && isFinite(+o[k])) r[k] = +o[k]; } } return r; };
    b.programa = soNum(x.programa, M.PADRAO_PROG);
    b.economia = soNum(x.economia, M.PADRAO_ECON);
    if (x.conferidos && typeof x.conferidos === "object") for (const k of Object.keys(x.conferidos).slice(0, 200)) if (x.conferidos[k]) b.conferidos[String(k).slice(0, 200)] = true;
    b.notas = str(x.notas, "");
    return b;
  }

  const ls = {
    get(k) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  };

  let S = ls.get(CHAVE_ATUAL) ? sanear(ls.get(CHAVE_ATUAL)) : novoEstado(true);
  const UI = { tab: S.zona ? "resumo" : "lote", vista: "mapa", limSel: null, cmpCen: false, corte: "long", camEnv: true, camPred: true, salvoEm: null, base: "ruas" };
  let r = null, cmp = null, cmpOutro = null, geo = null;

  // ------------------------------------------------------------ geometria e projeção
  const RT = 6378137, RAD = Math.PI / 180;
  function projecao(lat0, lng0, giroGraus, ox, oy) {
    const g = (giroGraus || 0) * RAD, c = Math.cos(g), s = Math.sin(g), kx = RT * Math.cos(lat0 * RAD) * RAD, ky = RT * RAD;
    return {
      paraLL(p) { const dx = p[0] - (ox || 0), dy = p[1] - (oy || 0); const e = dx * c - dy * s, n = dx * s + dy * c; return [lat0 + n / ky, lng0 + e / kx]; },
      deLL(lat, lng) { const e = (lng - lng0) * kx, n = (lat - lat0) * ky; return [e * c + n * s + (ox || 0), -e * s + n * c + (oy || 0)]; },
    };
  }
  function geometria(st) {
    if (st.forma === "mapa" && !st.mapa) return { pts: [], tipos: [], proj: projecao(st.ret.centro[0], st.ret.centro[1], 0, 0, 0), vazio: true };
    if (st.forma === "mapa" && st.mapa) {
      const [lat0, lng0] = st.mapa.ll[0];
      const pr = projecao(lat0, lng0, 0, 0, 0);
      const pts = st.mapa.ll.map(p => pr.deLL(p[0], p[1]));
      const tipos = st.mapa.tipos && st.mapa.tipos.length === pts.length ? st.mapa.tipos : M.classificar(pts);
      return { pts, tipos, proj: pr };
    }
    const F = Math.max(1, +st.ret.frente || 0), P = Math.max(1, +st.ret.prof || 0);
    const lr = M.retangulo(F, P, { esquina: st.ret.esquina === "nao" ? null : st.ret.esquina, ruaFundo: st.ret.ruaFundo });
    return { pts: lr.pts, tipos: lr.tipos, proj: projecao(st.ret.centro[0], st.ret.centro[1], st.ret.giro, F / 2, P / 2) };
  }
  function entrada(st, over) {
    const g = geometria(st);
    const op = Object.assign({}, st.opcoes, { caBas: st.caBas });
    if (op.tetoViracopos == null) delete op.tetoViracopos;
    if (op.alturaAlvo == null) delete op.alturaAlvo;
    return Object.assign({ pts: g.pts, tipos: g.tipos, zona: st.zona, regime: st.regime, cenario: st.cenario, opcoes: op, programa: st.programa, economia: st.economia }, over || {});
  }

  // ------------------------------------------------------------ cálculo
  let tCalc = null;
  function agendar(ms) { clearTimeout(tCalc); tCalc = setTimeout(calcular, ms == null ? 140 : ms); }
  function calcular() {
    clearTimeout(tCalc);
    geo = geometria(S);
    const ent = entrada(S);
    try { r = M.analisar(ent); } catch (e) { console.error(e); r = { erro: "Erro no cálculo: " + e.message, verificacoes: [], alertas: [], lacunas: [], parametros: [] }; }
    cmp = null; cmpOutro = null;
    if (UI.tab === "resumo" && !r.erro && r.permitido) {
      cmp = M.comparar(ent);
      if (UI.cmpCen) cmpOutro = M.comparar(Object.assign({}, ent, { cenario: S.cenario === "plc98" ? "vigente" : "plc98" }));
    }
    S.atualizado = Date.now();
    salvarAtual();
    pintar();
  }
  let tSalvar = null;
  function salvarAtual() { clearTimeout(tSalvar); tSalvar = setTimeout(() => { if (ls.set(CHAVE_ATUAL, S)) { UI.salvoEm = new Date(); pintarRodape(); } }, 400); }

  // ------------------------------------------------------------ textos
  const MANDA = { ca: "CA", dens: "densidade", env: "altura e recuos", vagas: "vagas", planta: "planta-tipo" };
  const FONTE_ZONA = { ficha: "Ficha Informativa", online: "Zoneamento On-Line", certidao: "Certidão", mapa: "mapa (a confirmar)", nao: "não confirmada", exemplo: "exemplo" };
  const STATUS = { ok: "OK", ajustar: "Ajustar", conferir: "Conferir", na: "Não se aplica", info: "Informação" };
  const TABS = [["lote", "Lote"], ["resumo", "Resumo"], ["regras", "Regras"], ["envelope", "Envelope"], ["vagas", "Vagas"], ["dinheiro", "Dinheiro"], ["premissas", "Premissas"], ["conferir", "Conferir"]];

  // ------------------------------------------------------------ campos (premissas)
  const getP = (o, p) => p.split(".").reduce((a, k) => (a == null ? undefined : a[k]), o);
  function setP(o, p, v) {
    const ks = p.split("."); let a = o;
    for (let i = 0; i < ks.length - 1; i++) { if (a[ks[i]] == null || typeof a[ks[i]] !== "object") a[ks[i]] = {}; a = a[ks[i]]; }
    if (v === undefined) delete a[ks[ks.length - 1]]; else a[ks[ks.length - 1]] = v;
  }
  function padrao(p) {
    const [g, ...rest] = p.split("."), k = rest.join(".");
    if (g === "programa") return getP(M.PADRAO_PROG, k);
    if (g === "economia") return getP(M.PADRAO_ECON, k);
    if (g === "opcoes") return getP(M.PADRAO_OP, k);
    return undefined;
  }
  const valor = (p) => { const v = getP(S, p); return v == null ? padrao(p) : v; };
  const mudou = (p) => { const v = getP(S, p), d = padrao(p); return v != null && d != null && Math.abs(+v - +d) > 1e-9; };
  function campo(p, rot, unid, o) {
    o = o || {};
    const e = o.esc || 1, v = valor(p);
    const mostra = v == null ? "" : +(+v * e).toFixed(o.dec == null ? 4 : o.dec);
    const tem = padrao(p) != null && mudou(p);
    return `<div class="fld${o.full ? " full" : ""}"><span>${esc(rot)}${tem ? ` <span class="dotp" title="fora do padrão"></span><button class="lnk" data-reset="${p}" title="Voltar ao padrão (${esc(fmt(padrao(p) * e, o.dec == null ? 2 : o.dec))})">padrão</button>` : ""}</span>` +
      `<div class="unit"><input type="number" inputmode="decimal" data-k="${p}" data-esc="${e}" value="${mostra}" step="${o.passo || "any"}" ${o.min != null ? `min="${o.min}"` : ""} aria-label="${esc(rot)}"><em>${esc(unid || "")}</em></div>` +
      (o.hint ? `<span class="hint">${esc(o.hint)}</span>` : "") + `</div>`;
  }
  const PREMISSAS = () => {
    const reg = S.regime, cohab = R.regimes[reg].cohab;
    return [
      ["Programa", [
        ["programa.areaPriv", "Área privativa do apto", "m²", { passo: 1, hint: cohab ? "Cohab: 20 a 80 m²" : "" }],
        ["programa.aptosPorAndar", "Aptos por andar (por torre)", "", { passo: 1, hint: "premissa da planta-tipo; 0 = sem limite" }],
        ["programa.torres", "Torres", "", { passo: 1 }],
        ["programa.fatorComp", "Fator computável", "×", { passo: 0.01, hint: "computável por m² privativo (LC 465: 1,08)" }],
        ["programa.eficiencia", "Aproveitamento do andar", "%", { esc: 100, dec: 0, passo: 1, hint: "área privativa ÷ planta do andar" }],
        ["opcoes.pePiso", "Piso a piso", "m", { passo: 0.01 }],
      ]],
      ["Vagas", [
        ["programa.subsolos", "Subsolos", "", { passo: 1, min: 0 }],
        cohab ? ["programa.vagasPorUHCohab", "Vagas por apto (Cohab)", "", { passo: 0.1, hint: "0,5 dispensa estudo da Emdec" }] : null,
        ["programa.m2PorVaga", "Área por vaga, com circulação", "m²", { passo: 1 }],
      ].filter(Boolean)],
      ["Venda", [
        [`economia.precoM2.${reg}`, `Preço de venda (${R.regimes[reg].curto})`, "R$/m²", { passo: 50 }],
        [`economia.tetoUnidade.${reg}`, "Teto por unidade (MCMV)", "R$", { passo: 1000, hint: "0 = sem teto" }],
      ]],
      ["Custos", [
        ["economia.custoObraM2", "Custo de obra", "R$/m²", { passo: 50 }],
        ["economia.fatorGaragem", "Garagem custa", "% da obra", { esc: 100, dec: 0, passo: 5 }],
        ["economia.terreno", "Preço do terreno", "R$", { passo: 10000, hint: "0 = estudo sem terreno" }],
        ["economia.projetos", "Projetos e aprovação", "% VGV", { esc: 100, dec: 1, passo: 0.5 }],
        ["economia.marketing", "Marketing e stand", "% VGV", { esc: 100, dec: 1, passo: 0.5 }],
        ["economia.corretagem", "Corretagem", "% VGV", { esc: 100, dec: 1, passo: 0.5 }],
        ["economia.impostos", "Impostos (RET)", "% VGV", { esc: 100, dec: 1, passo: 0.5 }],
        ["economia.margemAlvo", "Margem desejada", "% VGV", { esc: 100, dec: 1, passo: 1, hint: "para o preço máximo do terreno" }],
      ]],
      ["Outorga e contribuição social", [
        ["economia.vmt", "Valor do m² de terreno (Vmt)", "R$/m²", { passo: 10, hint: "Mapa de Valores da Prefeitura (lacuna O2)" }],
        ["economia.escalonamento", "Escalonamento (lei vigente)", "%", { esc: 100, dec: 0, passo: 5, hint: "≈ 40% em 2026 (lacuna O1)" }],
        ["economia.fp", "Fp (lei vigente)", "", { passo: 0.05 }],
        `<div class="fld"><span>Região (APG, PLC 98)</span><select data-k="economia.fpAPG" aria-label="Região APG"><option value="" ${S.economia.fpAPG == null ? "selected" : ""}>Não sei (usa 0,15)</option>${R.outorga.plc98.apg.map(a => `<option value="${a.v}" ${S.economia.fpAPG === a.v ? "selected" : ""}>${n2(a.v)}: ${esc(a.regioes.split(",").slice(0, 2).join(","))}…</option>`).join("")}</select><span class="hint">fator de planejamento da região (lacuna P1)</span></div>`,
        ["economia.cubR8N", "CUB R8-N", "R$/m²", { passo: 10 }],
        ["economia.cubR16N", "CUB R16-N", "R$/m²", { passo: 10 }],
      ]],
    ];
  };
  function premissasMudadas() {
    const c = [];
    const ver = (o, base, pre) => { for (const k of Object.keys(o || {})) { const v = o[k]; if (v && typeof v === "object") ver(v, base[k] || {}, pre + k + "."); else if (base[k] != null && Math.abs(+v - +base[k]) > 1e-9) c.push(pre + k); } };
    ver(S.programa, M.PADRAO_PROG, "programa."); ver(S.economia, M.PADRAO_ECON, "economia.");
    if (S.opcoes.pePiso != null && Math.abs(S.opcoes.pePiso - M.PADRAO_OP.pePiso) > 1e-9) c.push("opcoes.pePiso");
    return c;
  }

  // ------------------------------------------------------------ pintura geral
  function seg(el, opts, cur, key) { el.innerHTML = opts.map(o => `<button type="button" aria-pressed="${o[0] === cur}" data-${key}="${esc(o[0])}">${esc(o[1])}</button>`).join(""); }
  function pintar() {
    pintarTopo();
    pintarRbar();
    pintarAbas();
    pintarSaida();
    pintarRodape();
    pintarVista();
  }
  function pintarTopo() {
    const nome = $("#nome"); if (document.activeElement !== nome) nome.value = S.nome;
    seg($("#segReg"), R.ordemRegimes.map(k => [k, R.regimes[k].curto]), S.regime, "reg");
    seg($("#segCen"), [["vigente", "Vigente"], ["plc98", "PLC 98/2026"]], S.cenario, "cen");
    $("#banner").hidden = S.cenario !== "plc98";
    const ch = [];
    if (S.zona) ch.push(`<span class="chip z">${esc(S.zona)}</span>`); else ch.push(`<span class="chip o">sem zona</span>`);
    if (r && r.lote) ch.push(`<span class="chip num">${n0(r.lote.area)} m²</span><span class="chip num">frente ${n1(r.lote.testada)} m</span>`);
    if (r && r.lote && r.lote.esquina) ch.push(`<span class="chip">esquina</span>`);
    if (S.zona && (S.fonteZona === "nao" || S.fonteZona === "mapa")) ch.push(`<span class="chip o">zona a confirmar</span>`);
    else if (S.zona && S.fonteZona !== "exemplo") ch.push(`<span class="chip g">zona: ${esc(FONTE_ZONA[S.fonteZona])}</span>`);
    if (S.opcoes.loteAntigo) ch.push(`<span class="chip">lote antigo</span>`);
    $("#chips").innerHTML = ch.join("");
  }
  function pintarRbar() {
    const ok = r && !r.erro && r.permitido;
    const d = ok ? r.dinheiro : null;
    const cel = (l, v, s, hero) => `<div class="${hero ? "hero" : ""}"><div class="l">${l}</div><div class="v">${v}</div><div class="s">${s}</div></div>`;
    $("#rbar").innerHTML = ok ? [
      cel("Apartamentos", n0(r.uh), "por " + esc(MANDA[r.manda]), true),
      cel("Andares", n0(r.predio.andares), n1(r.predio.altura) + " m"),
      cel("Vagas", n0(r.vagas.exigidas), "cabem " + n0(r.vagas.cabem)),
      cel("VGV", brl(d.vgv), brl(d.precoUnid).replace("R$ ", "") + " por apto"),
      cel("Margem", pct(d.margem, 0), d.semTerreno ? "sem terreno" : "com terreno"),
    ].join("") : [cel("Apartamentos", "—", r && r.permitido === false ? "não permitido" : "falta o lote", true), cel("Andares", "—", ""), cel("Vagas", "—", ""), cel("VGV", "—", ""), cel("Margem", "—", "")].join("");
  }
  function pintarAbas() {
    const prem = premissasMudadas().length > 0;
    $("#tabs").innerHTML = TABS.map(t => `<button role="tab" aria-selected="${t[0] === UI.tab}" data-tab="${t[0]}">${t[1]}${t[0] === "premissas" && prem ? '<span class="dotp" title="há premissas fora do padrão"></span>' : ""}${t[0] === "lote" && !S.zona ? '<span class="dotp" title="falta a zona"></span>' : ""}</button>`).join("");
  }
  function pintarRodape() {
    const P = (p) => valor(p);
    const prem = premissasMudadas().length > 0;
    const quando = UI.salvoEm ? `salvo ${UI.salvoEm.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}` : "";
    $("#dfoot").innerHTML = `${prem ? '<span class="dotp"></span>' : ""}<span>Premissas: <b>${n0(P("programa.areaPriv"))} m²</b> · <b>${n0(P("programa.aptosPorAndar"))}</b>/andar · <b>${n0(P("programa.subsolos"))}</b> subsolo${+P("programa.subsolos") === 1 ? "" : "s"} · <b>R$ ${n0(P("economia.precoM2." + S.regime))}/m²</b></span><button class="lnk" data-tab="premissas">editar</button><span style="margin-left:auto;color:var(--faint);white-space:nowrap" title="Guardado só neste navegador">${esc(quando)}</span>`;
  }
  // Abas: controles (inputs digitáveis) só são redesenhados quando a aba muda; a saída, a cada cálculo.
  let abaPintada = null;
  function pintarAbaInteira() { abaPintada = null; pintarSaida(); }
  function pintarSaida() {
    const t = TABF[UI.tab];
    if (abaPintada !== UI.tab) { $("#tabCtl").innerHTML = t.ctl ? t.ctl() : ""; abaPintada = UI.tab; }
    $("#tabOut").innerHTML = t.out ? t.out() : "";
  }

  // ------------------------------------------------------------ abas
  const vazio = (txt, botao) => `<div class="vazio">${txt}${botao ? `<div style="margin-top:10px">${botao}</div>` : ""}</div>`;
  function semResultado() {
    if (!r) return vazio("Calculando…");
    if (r.erro) return vazio(esc(r.erro), `<button class="btn pri sm" data-tab="lote">Ir para os dados do lote</button>`);
    if (r.permitido === false) return `<div class="proib"><b>Prédio não permitido aqui</b>${esc(r.motivo)}<div class="note" style="color:inherit">${(r.verificacoes || []).filter(v => v.status !== "ok").map(v => esc(fonteTx(v.fonte))).join(" · ")}</div></div>` + `<p class="note">Confira a zona na Ficha Informativa ou no Zoneamento On-Line. Se a zona estiver certa, este lote não recebe prédio residencial.</p>`;
    return null;
  }

  const TABF = {};

  // ---- Lote
  TABF.lote = {
    ctl() {
      const ret = S.forma === "ret";
      const zonasOk = R.ordemZonas.filter(z => R.zonas[z].hmv !== false), zonasNao = R.ordemZonas.filter(z => R.zonas[z].hmv === false);
      const opt = (z) => `<option value="${esc(z)}" ${S.zona === z ? "selected" : ""}>${esc(z)} — ${esc(R.zonas[z].nome.replace(/^Zona /, ""))}</option>`;
      const z = R.zonas[S.zona];
      const caFixo = z && z.caBas != null;
      return `
      <h4>Forma do lote</h4>
      <div class="seg" style="margin-bottom:10px">${[["ret", "Retângulo (medidas)"], ["mapa", "Desenhado no mapa"]].map(o => `<button type="button" aria-pressed="${S.forma === o[0]}" data-forma="${o[0]}">${o[1]}</button>`).join("")}</div>
      ${ret ? `<div class="form">
        <div class="fld"><span>Frente (testada)</span><div class="unit"><input type="number" inputmode="decimal" data-k="ret.frente" value="${S.ret.frente}" step="any" min="1" aria-label="Frente"><em>m</em></div></div>
        <div class="fld"><span>Profundidade</span><div class="unit"><input type="number" inputmode="decimal" data-k="ret.prof" value="${S.ret.prof}" step="any" min="1" aria-label="Profundidade"><em>m</em></div></div>
        <div class="fld full"><span>Esquina <span class="hint">(olhando da rua para o lote)</span></span><div class="seg">${[["nao", "Não"], ["direita", "Rua à direita"], ["esquerda", "Rua à esquerda"]].map(o => `<button type="button" aria-pressed="${S.ret.esquina === o[0]}" data-esq="${o[0]}">${o[1]}</button>`).join("")}</div></div>
        <label class="chk full"><input type="checkbox" data-k="ret.ruaFundo" ${S.ret.ruaFundo ? "checked" : ""}><span>Rua também nos fundos</span></label>
        <div class="fld full"><span>Posição no mapa (só para ver; não muda a conta)</span><div class="ctl" style="margin:0"><span class="lbl">Girar</span><input type="range" min="-180" max="180" step="1" data-k="ret.giro" value="${S.ret.giro}" aria-label="Girar o lote"><button class="btn sm" data-act="centralizar">${icon(ICON.alvo)}Trazer para o centro do mapa</button></div></div>
      </div>` : `<div id="lados"></div>`}
      <h4>Zoneamento <span class="hint" style="font-weight:400">— da Ficha Informativa ou do Zoneamento On-Line</span></h4>
      <div class="form">
        <div class="fld full"><span>Zona</span><select data-k="zona" aria-label="Zona"><option value="" ${!S.zona ? "selected" : ""}>Escolha a zona…</option><optgroup label="Permitem prédio (HMV)">${zonasOk.map(opt).join("")}</optgroup><optgroup label="Não permitem prédio">${zonasNao.map(opt).join("")}</optgroup></select></div>
        <div class="fld"><span>De onde veio a zona</span><select data-k="fonteZona" aria-label="Fonte da zona">${[["ficha", "Ficha Informativa"], ["online", "Zoneamento On-Line"], ["certidao", "Certidão"], ["mapa", "Olhei no mapa"], ["nao", "Não confirmei"]].map(o => `<option value="${o[0]}" ${S.fonteZona === o[0] ? "selected" : ""}>${o[1]}</option>`).join("")}${S.fonteZona === "exemplo" ? '<option value="exemplo" selected>Exemplo</option>' : ""}</select></div>
        <div class="fld"><span>CA básico (Ficha)</span><input type="number" inputmode="decimal" data-k="caBas" value="${caFixo ? z.caBas : S.caBas}" step="0.05" min="0" ${caFixo ? "disabled" : ""} aria-label="CA básico"><span class="hint">${caFixo ? "fixo nesta zona" : "vem do zoneamento de 1988; na dúvida, 1"}</span></div>
        <div class="fld"><span>Código cartográfico</span><input type="text" inputmode="numeric" data-k="codigo" value="${esc(S.codigo)}" placeholder="12 dígitos" maxlength="16" aria-label="Código cartográfico"><span class="hint" id="linkOnline"></span></div>
        <div class="fld"><span>Endereço ou apelido</span><input type="text" data-k="endereco" value="${esc(S.endereco)}" maxlength="120" aria-label="Endereço"></div>
      </div>
      <h4>Situação do lote</h4>
      <div class="form">
        <label class="chk full"><input type="checkbox" data-k="opcoes.loteAntigo" ${S.opcoes.loteAntigo ? "checked" : ""}><span>Lote anterior a dez/2018<small>libera área mínima e testada de 16 m (LC 208, art. 73, §1º)</small></span></label>
        <label class="chk full"><input type="checkbox" data-k="opcoes.gleba" ${S.opcoes.gleba ? "checked" : ""}><span>É gleba (área acima de 5.000 m², sem parcelamento)<small>CA e densidade × 0,6; permeabilidade × 1,5 (LC 208, art. 91)</small></span></label>
        <label class="chk full"><input type="checkbox" data-k="opcoes.bairroProtegido" ${S.opcoes.bairroProtegido ? "checked" : ""}><span>Quarteirão com restrição de verticalização<small>Taquaral, Chácara Primavera e outros (LC 208, art. 74)</small></span></label>
        <div class="fld"><span>Teto de Viracopos</span><div class="unit"><input type="number" inputmode="decimal" data-k="opcoes.tetoViracopos" value="${S.opcoes.tetoViracopos == null ? "" : S.opcoes.tetoViracopos}" step="any" min="0" placeholder="não informado" aria-label="Teto de Viracopos"><em>m</em></div><span class="hint">altura máxima pela superfície do aeroporto</span></div>
        <div class="fld"><span>Área da matrícula</span><div class="unit"><input type="number" inputmode="decimal" data-k="areaMatricula" value="${S.areaMatricula == null ? "" : S.areaMatricula}" step="any" min="0" placeholder="opcional" aria-label="Área da matrícula"><em>m²</em></div><span class="hint" id="difArea"></span></div>
      </div>
      <div class="privado">${icon('<rect x="5" y="11" width="14" height="9" rx="1"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>')}<span>Os dados deste lote ficam só neste navegador. Nada vai para o GitHub. Para guardar fora daqui, use <b>Estudos → Exportar</b>.</span></div>`;
    },
    out() {
      // lista de lados (lote desenhado) e conferências que dependem do cálculo
      const lados = $("#lados");
      if (lados) lados.innerHTML = ladosHTML();
      const dif = $("#difArea");
      if (dif) {
        if (r && r.lote && S.areaMatricula) {
          const d = (r.lote.area - S.areaMatricula) / S.areaMatricula;
          dif.innerHTML = Math.abs(d) > 0.02 ? `<span style="color:var(--accent-tx)">calculada ${n0(r.lote.area)} m² (${d > 0 ? "+" : ""}${pct(d)}): ajuste as medidas</span>` : `confere com a calculada (${n0(r.lote.area)} m²)`;
        } else dif.textContent = "para conferir com a área calculada";
      }
      const lk = $("#linkOnline");
      if (lk) {
        const c = (S.codigo || "").replace(/\D/g, "");
        lk.innerHTML = c.length === 12 ? `<a href="https://zoneamento.campinas.sp.gov.br/novo_zoneamento/zoneamento_novo_detalhe.php?cod_cartografico=${c}" target="_blank" rel="noopener">abrir no Zoneamento On-Line</a> (só abre de internet no Brasil)` : "para abrir no Zoneamento On-Line";
      }
      if (!r || !r.lote) return S.forma === "mapa" && !S.mapa ? "" : "";
      const L = r.lote;
      const out = [];
      out.push(`<h4>Lote calculado</h4><div class="kv"><div><div class="l">Área</div><div class="v">${n0(L.area)} m²</div></div><div><div class="l">Testada</div><div class="v">${n1(L.testada)} m</div></div><div><div class="l">Lados</div><div class="v">${L.lados.length}</div></div></div>`);
      if (L.chanfros) out.push(`<p class="note">Canto chanfrado de 3,50 m na esquina já descontado da área (Código de Obras, art. 52).</p>`);
      if (L.area > 5000 && !S.opcoes.gleba) out.push(`<p class="note">Lote com mais de 5.000 m²: se ainda não foi parcelado, marque "É gleba".</p>`);
      const avisos = (r.verificacoes || []).filter(v => v.status === "ajustar");
      if (avisos.length) out.push(`<h4>Atenção</h4><div class="list">${avisos.map(v => `<div class="it"><span class="st ajustar"></span><div>${esc(v.texto)}<div class="f">${esc(fonteTx(v.fonte))}</div></div></div>`).join("")}</div>`);
      if (S.zona && !r.erro) out.push(`<div style="margin-top:14px"><button class="btn pri" data-tab="resumo">Ver o que cabe</button></div>`);
      return out.join("");
    },
  };
  function ladosHTML() {
    if (!S.mapa) return `<div class="vazio"><b>Desenhe o lote no mapa.</b><br>Toque nos cantos do lote, <b>começando pelos dois cantos da frente</b>. Feche tocando no primeiro ponto.<div style="margin-top:10px"><button class="btn pri sm" data-act="desenhar">${icon(ICON.lapis)}Desenhar no mapa</button></div></div>`;
    const g = geometria(S);
    const tipos = g.tipos;
    const comp = (i) => { const a = g.pts[i], b = g.pts[(i + 1) % g.pts.length]; return Math.hypot(b[0] - a[0], b[1] - a[1]); };
    const opts = (t) => ["frente", "rua_lateral", "rua_fundo", "divisa_lateral", "divisa_fundo", "chanfro"].map(k => `<option value="${k}" ${t === k ? "selected" : ""}>${esc(M.NOME_TIPO[k])}</option>`).join("");
    return `<div class="tbox"><table class="t"><thead><tr><th>Lado</th><th class="r">Medida</th><th>Tipo</th></tr></thead><tbody>${tipos.map((t, i) => `<tr><td>${i + 1}</td><td class="r">${n2(comp(i))} m</td><td><select data-lado="${i}" aria-label="Tipo do lado ${i + 1}" style="height:28px;border:1px solid var(--line2);border-radius:4px;background:#fff;max-width:100%">${opts(t)}</select></td></tr>`).join("")}</tbody></table></div>
    <p class="note">Arraste os vértices no mapa para ajustar. Mude o tipo de cada lado aqui: a frente é a rua do acesso de pedestres.</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm" data-act="desenhar">${icon(ICON.lapis)}Redesenhar</button><button class="btn sm" data-act="reclassificar">Refazer tipos (lado 1 = frente)</button></div>`;
  }

  // ---- Resumo
  TABF.resumo = {
    out() {
      const sr = semResultado(); if (sr) return sr;
      const lims = r.limites;
      const fin = lims.filter(l => isFinite(l.uh)).map(l => l.uh);
      const escala = Math.max(1, ...fin);
      const sel = lims.find(l => l.id === UI.limSel) || lims.find(l => l.id === r.manda);
      const reg = R.regimes[S.regime];
      const o = [];
      o.push(`<div class="big"><span class="n">${n0(r.uh)}</span><span class="u">apartamento${r.uh === 1 ? "" : "s"}</span></div>
      <div class="manda"><span class="chip z">limitado ${r.manda === "planta" ? "pela" : "por"} ${esc(MANDA[r.manda])}</span>${r.empate.length > 1 ? `<span class="chip">empate: ${r.empate.map(x => esc(MANDA[x])).join(", ")}</span>` : ""}<span class="chip">${esc(reg.nome)}</span><span class="chip">${S.cenario === "plc98" ? "PLC 98/2026" : "lei vigente"}</span></div>
      <p class="note" style="margin-top:6px">${n0(r.predio.andares)} andares (${n1(r.predio.altura)} m) · apartamento de ${n0(valor("programa.areaPriv"))} m² privativos · ${n0(r.areas.construida)} m² construídos</p>`);
      o.push(`<h4>Quem manda <span style="font-weight:400">— toque para ver a conta</span></h4><div class="lims">${lims.map(l => {
        const on = l.id === r.manda, w = isFinite(l.uh) ? Math.max(2, l.uh / escala * 100) : 0;
        return `<div class="lim${on ? " on" : ""}${l.premissa ? " prem" : ""}${sel && sel.id === l.id ? " sel" : ""}" data-lim="${l.id}" role="button" tabindex="0"><span class="k">${esc(l.nome)}${l.premissa ? " *" : ""}</span><span class="b"><i style="width:${w}%"></i></span><span class="v">${isFinite(l.uh) ? n0(l.uh) : "livre"}</span></div>`;
      }).join("")}</div>${lims.some(l => l.premissa) ? `<p class="note">* premissa sua, não a lei (aptos por andar e torres).</p>` : ""}`);
      if (sel) o.push(`<div class="why"><div class="hd"><span>Por que ${isFinite(sel.uh) ? n0(sel.uh) : "sem limite"} pelo ${esc(sel.longo)}?</span></div><div class="eq">${esc(sel.conta)}</div><div class="src">${esc(fonteTx(sel.fonte))}</div></div>`);
      // regimes
      if (cmp) {
        const outro = S.cenario === "plc98" ? "Vigente" : "PLC 98";
        o.push(`<h4>Regimes neste lote</h4><div class="tbox"><table class="t"><thead><tr><th>Regime</th><th class="r">Aptos</th>${cmpOutro ? `<th class="r">${outro}</th>` : ""}<th class="r">Andares</th><th class="r">Vagas</th><th class="r">Outorga</th><th>Manda</th></tr></thead><tbody>${cmp.map((c, i) => {
          const x = c.r, ok = x.permitido && !x.erro, y = cmpOutro && cmpOutro[i].r;
          return `<tr class="x${c.regime === S.regime ? " sel" : ""}" data-reg="${c.regime}"><td>${esc(c.curto)}</td><td class="r"><b>${ok ? n0(x.uh) : "—"}</b></td>${cmpOutro ? `<td class="r">${y && y.permitido && !y.erro ? n0(y.uh) : "—"}</td>` : ""}<td class="r">${ok ? n0(x.predio.andares) : "—"}</td><td class="r">${ok ? n0(x.vagas.exigidas) : "—"}</td><td class="r">${ok ? (x.outorga.isento ? "isento" : brl(x.outorga.valor)) : "—"}</td><td>${ok ? esc(MANDA[x.manda]) : ""}</td></tr>`;
        }).join("")}</tbody></table></div>
        <label class="chk" style="margin-top:6px"><input type="checkbox" data-ui="cmpCen" ${UI.cmpCen ? "checked" : ""}><span>Comparar com ${S.cenario === "plc98" ? "a lei vigente" : "o PLC 98/2026 (em tramitação)"}</span></label>`);
      }
      // alertas
      const al = r.alertas || [];
      if (al.length) o.push(`<h4>Alertas</h4><div class="list">${al.map(a => `<div class="it"><span class="st ${a.nivel === "ajustar" ? "ajustar" : a.nivel === "conferir" ? "conferir" : "info"}"></span><div><b style="font-weight:500">${esc(a.texto)}</b>${a.det ? `<div class="d">${esc(a.det)}</div>` : ""}${a.fonte || a.lacuna ? `<div class="f">${a.fonte ? esc(fonteTx(a.fonte)) : ""}${a.lacuna ? ` · lacuna ${esc(a.lacuna)}` : ""}</div>` : ""}</div></div>`).join("")}</div>`);
      if (r.lacunas.length) o.push(`<p class="note">${r.lacunas.length} leitura${r.lacunas.length === 1 ? "" : "s"} da lei a confirmar tocam este lote. <button class="lnk" data-tab="conferir">Ver em Conferir</button></p>`);
      return o.join("");
    },
  };

  // ---- Regras
  const LEITURAS = [
    ["faixaA", "Faixa A do Código de Obras como limite do envelope", "3 m a partir do 4º andar, crescendo acima do 14º, sem passar da divisa (CO1)", () => true],
    ["chanfro", "Canto chanfrado de 3,50 m nas esquinas", "Código de Obras, art. 52", () => true],
    ["janelasNaDivisa", "Janelas até 10 m de altura: 1,50 m das divisas", "Código Civil, art. 1.301; sem janela, pode encostar", () => true],
    ["efp", "Fruição pública: recuo de frente facultativo até 10 m", "LC 208, art. 84, III, c (ZC2 e ZC4)", () => R.zonas[S.zona] && R.zonas[S.zona].efp],
    ["c1SoAcima10", "Cohab: 3 m das divisas só acima de 10 m", "Desligado = 3 m desde o térreo, leitura conservadora (C1)", () => R.regimes[S.regime].cohab],
    ["c2SemTetoZona", "Cohab: ignorar o teto de altura da zona", "LC 312, art. 31, VIII; desligado = mantém o teto (C2)", () => R.regimes[S.regime].cohab],
    ["usarDispensaA", "Cohab A: dispensar recuos de frente e lateral (com drenagem)", "LC 312, art. 31, VI", () => S.regime === "cohabA"],
  ];
  TABF.regras = {
    out() {
      const sr = semResultado(); if (sr) return sr;
      const o = [];
      o.push(`<h4>Parâmetros de ${esc(S.zona)} — ${esc(R.regimes[S.regime].nome)}</h4><div class="tbox"><table class="t"><tbody>${r.parametros.map(p => `<tr><td>${esc(p.nome)}<span class="src">${esc(fonteTx(p.fonte))}${p.obs ? ` · ${esc(p.obs)}` : ""}</span></td><td class="r"><b>${esc(p.valor)}</b></td></tr>`).join("")}</tbody></table></div>`);
      o.push(`<h4>Distância exigida por lado</h4><div class="tbox"><table class="t"><thead><tr><th>Lado</th><th class="r">Medida</th><th class="r">Térreo</th><th class="r">Acima de 10 m</th><th class="r">Topo (${n0(r.envelope.n)}º)</th></tr></thead><tbody>${r.distancias.filter(d => d.tipo !== "chanfro").map(d => `<tr><td>${d.i + 1}. ${esc(d.nome)}</td><td class="r">${n1(d.comp)} m</td><td class="r">${n2(d.terreo)}</td><td class="r">${n2(d.torre)}</td><td class="r">${n2(d.topo)}</td></tr>`).join("")}</tbody></table></div><p class="note">Em metros, medidos da linha do lote. O topo considera o prédio com a altura máxima do estudo.</p>`);
      o.push(`<h4>Leituras da lei <span style="font-weight:400">— o padrão é a leitura conservadora</span></h4>${LEITURAS.filter(l => l[3]()).map(l => `<label class="chk"><input type="checkbox" data-k="opcoes.${l[0]}" ${S.opcoes[l[0]] ? "checked" : ""}><span>${esc(l[1])}<small>${esc(l[2])}</small></span></label>`).join("")}`);
      o.push(`<p class="note">${esc(R.versao)}</p>`);
      return o.join("");
    },
  };

  // ---- Envelope
  TABF.envelope = {
    out() {
      const sr = semResultado(); if (sr) return sr;
      const o = [];
      o.push(`<h4>Corte</h4><div class="seg" style="margin-bottom:8px">${[["long", "Da frente ao fundo"], ["transv", "De lado a lado"]].map(x => `<button type="button" aria-pressed="${UI.corte === x[0]}" data-corte="${x[0]}">${x[1]}</button>`).join("")}</div>${corteSVG()}`);
      o.push(`<h4>Envelope andar a andar</h4><div class="tbox"><table class="t"><thead><tr><th>Andares</th><th class="r">Altura</th><th class="r">Planta permitida</th><th class="r">Aptos/andar</th></tr></thead><tbody>${faixasAptos().map(f => `<tr><td>${f.k0 === f.k1 ? f.k0 + "º" : f.k0 + "º–" + f.k1 + "º"}</td><td class="r">${n1(f.de)}–${n1(f.ate)} m</td><td class="r">${n0(f.area)} m²</td><td class="r">${f.uh}</td></tr>`).join("")}</tbody></table></div><p class="note">Aptos por andar pela lei: planta × ${pct(valor("programa.eficiencia"), 0)} ÷ ${n0(valor("programa.areaPriv"))} m², sem a premissa de aptos por andar.${r.envelope.terreoSemApto ? " Térreo sem apartamento (prédio acima de 4 andares)." : ""} Envelope calculado para o prédio mais alto possível, ${r.envelope.n} andares${r.envelope.teto ? "" : " (sem teto na zona; confira Viracopos)"}: acima de 37 m os afastamentos crescem com a altura do prédio inteiro (lacuna L01).</p>`);
      if (r.espacoI && r.espacoI.length) o.push(`<h4>Quarto e sala por face (espaço I do Código de Obras)</h4><div class="tbox"><table class="t"><thead><tr><th>Face</th><th class="r">Da torre à linha</th><th>Quarto ou sala</th></tr></thead><tbody>${r.espacoI.map(f => `<tr><td>${f.i + 1}. ${esc(f.nome)}</td><td class="r">${n1(f.dist)} m</td><td>${f.todos ? "em todos os andares" : f.ateAndar >= 2 ? `até o ${f.ateAndar}º andar` : "não"}</td></tr>`).join("")}</tbody></table></div><p class="note">Com a torre ilustrativa (lâmina colada no recuo de frente). I = 3 + 0,70 × (andar − 8), mínimo 3 m; na rua pode avançar 20% (CO2).</p>`);
      const A = r.areas;
      o.push(`<h4>Quadro de áreas</h4><div class="tbox"><table class="t"><tbody>
        <tr><td>Privativa (${n0(r.uh)} × ${n1(valor("programa.areaPriv"))} m²)</td><td class="r">${n0(A.privTotal)} m²</td></tr>
        <tr><td>Computável usada<span class="src">máximo pelo CA: ${n0(r.potencial.computavelMax)} m²</span></td><td class="r">${n0(A.compUsado)} m²</td></tr>
        <tr><td>Acima do solo (com circulação)</td><td class="r">${n0(A.acimaSolo)} m²</td></tr>
        <tr><td>Garagem em subsolo</td><td class="r">${n0(A.garagem)} m²</td></tr>
        <tr class="tot"><td>Área construída total</td><td class="r">${n0(A.construida)} m²</td></tr>
        <tr><td>Planta-tipo da torre</td><td class="r">${n0(A.plate)} m²</td></tr>
      </tbody></table></div>`);
      const B = r.bombeiros;
      o.push(`<h4>Bombeiros</h4><div class="list"><div class="it"><span class="st conferir"></span><div>Altura para os bombeiros: <b>${n1(B.altura)} m</b> (faixa ${esc(B.faixa)})<div class="d">Do térreo ao piso do último andar. Escadas, elevador de emergência e demais medidas pela régua de altura do Regulamento de Segurança contra Incêndio do Estado (IT 11): a conferir.</div></div></div></div>`);
      return o.join("");
    },
  };
  function faixasAptos() {
    const out = [];
    for (const a of r.envelope.andares) {
      const u = out[out.length - 1];
      if (u && u.uh === a.uh && Math.abs(u.area - a.area) < 0.5) { u.k1 = a.k; u.ate = a.k * r.premissas.op.pePiso; }
      else out.push({ k0: a.k, k1: a.k, de: (a.k - 1) * r.premissas.op.pePiso, ate: a.k * r.premissas.op.pePiso, area: a.area, uh: a.uh });
    }
    return out;
  }
  function corteSVG() {
    const ref = M.referencial(r.lote.pts, r.lote.tipos);
    const eixo = UI.corte === "long" ? 1 : 0;
    const lote = r.lote.pts.map(p => ref.paraUV(p)[eixo]);
    const l0 = Math.min(...lote), l1 = Math.max(...lote);
    const H = Math.max(r.envelope.H, r.predio.altura, r.envelope.teto || 0);
    const W = 400, padL = 34, padR = 12, padT = 14, padB = 30;
    const sx = (W - padL - padR) / Math.max(1, l1 - l0);
    const altura = Math.min(330, Math.max(180, H * sx + padT + padB));
    const sy = (altura - padT - padB) / Math.max(1, H);
    const X = (v) => padL + (v - l0) * sx, Y = (h) => altura - padB - h * sy;
    const g = [];
    g.push(`<rect x="0" y="0" width="${W}" height="${altura}" fill="#FAFAF8"/>`);
    // faixas do envelope
    r.envelope.faixas.forEach(f => {
      const vs = []; f.mp.forEach(poly => poly[0].forEach(p => vs.push(ref.paraUV(p)[eixo])));
      if (!vs.length) return;
      const a = Math.min(...vs), b = Math.max(...vs);
      g.push(`<rect x="${X(a)}" y="${Y(f.ate)}" width="${Math.max(0.5, (b - a) * sx)}" height="${Math.max(0.5, (f.ate - f.de) * sy)}" fill="#EDF1FA" stroke="#D6DFF2" stroke-width="0.8"/>`);
    });
    // torre
    if (r.predio.torre && r.predio.andares > 0) {
      const vs = r.predio.torre.anel.map(p => ref.paraUV(p)[eixo]), a = Math.min(...vs), b = Math.max(...vs), pe = r.premissas.op.pePiso;
      for (let k = 0; k < r.predio.andares; k++) g.push(`<rect x="${X(a)}" y="${Y((k + 1) * pe)}" width="${(b - a) * sx}" height="${pe * sy}" fill="${k === 0 && r.envelope.terreoSemApto ? "#D6DFF2" : "#1C48A4"}" fill-opacity="${k === 0 && r.envelope.terreoSemApto ? 1 : 0.82}" stroke="#fff" stroke-width="0.6"/>`);
      g.push(`<text x="${X((a + b) / 2)}" y="${Y(r.predio.altura) - 4}" text-anchor="middle" font-size="10.5" fill="#163A85" font-weight="600">${n0(r.predio.andares)} andares · ${n1(r.predio.altura)} m</text>`);
      g.push(`<text x="${X((a + b) / 2)}" y="${altura - padB + 22}" text-anchor="middle" font-size="9.5" fill="#67655F">torre ${n1(b - a)} m</text>`);
    }
    // 10 m e teto
    g.push(`<line x1="${padL}" x2="${W - padR}" y1="${Y(10)}" y2="${Y(10)}" stroke="#99968E" stroke-dasharray="2 3" stroke-width="0.8"/><text x="${padL - 4}" y="${Y(10) + 3}" text-anchor="end" font-size="9" fill="#99968E">10 m</text>`);
    if (r.envelope.teto) g.push(`<line x1="${padL}" x2="${W - padR}" y1="${Y(r.envelope.teto)}" y2="${Y(r.envelope.teto)}" stroke="#EB6D4E" stroke-dasharray="5 3" stroke-width="1.2"/><text x="${W - padR}" y="${Y(r.envelope.teto) - 4}" text-anchor="end" font-size="9.5" fill="#C4502F">teto ${n1(r.envelope.teto)} m</text>`);
    // chão e lote
    g.push(`<line x1="4" x2="${W - 4}" y1="${Y(0)}" y2="${Y(0)}" stroke="#1D1C1A" stroke-width="1"/><line x1="${X(l0)}" x2="${X(l1)}" y1="${Y(0) + 4}" y2="${Y(0) + 4}" stroke="#67655F" stroke-width="2"/>`);
    g.push(`<text x="${X(l0)}" y="${altura - padB + 22}" font-size="9.5" fill="#67655F">${UI.corte === "long" ? "frente (rua)" : "lado esquerdo"}</text><text x="${X(l1)}" y="${altura - padB + 22}" text-anchor="end" font-size="9.5" fill="#67655F">${UI.corte === "long" ? "fundo" : "lado direito"}</text>`);
    [0, 10, 20, 30, 40, 50, 60, 80, 100, 120].filter(h => h > 0 && h <= H && h !== 10 && (H < 70 ? h % 10 === 0 : h % 20 === 0)).forEach(h => g.push(`<text x="${padL - 4}" y="${Y(h) + 3}" text-anchor="end" font-size="9" fill="#99968E">${h}</text>`));
    return `<svg class="figure" viewBox="0 0 ${W} ${altura}" role="img" aria-label="Corte do envelope e do prédio">${g.join("")}</svg><p class="note">Azul claro: envelope máximo (altura, recuos, afastamentos e faixa A). Azul: prédio ilustrativo com os andares necessários.</p>`;
  }

  // ---- Vagas
  TABF.vagas = {
    ctl() {
      const z = R.zonas[S.zona] || {}, cohab = R.regimes[S.regime].cohab;
      const sub = z.semSubsolo ? 0 : Math.max(0, Math.round(+valor("programa.subsolos") || 0));
      return `<div class="ctl"><span class="lbl">Subsolos</span><input type="range" min="0" max="4" step="1" data-k="programa.subsolos" value="${sub}" ${z.semSubsolo ? "disabled" : ""} aria-label="Subsolos"><b>${sub}</b></div>` +
        (z.semSubsolo ? `<p class="note">Esta zona não permite subsolo.</p>` : "") +
        `<label class="chk"><input type="checkbox" data-k="programa.vagasTerreo" ${valor("programa.vagasTerreo") ? "checked" : ""}><span>Usar o térreo para vagas<small>fora da torre, da área permeável${cohab ? "" : ", da faixa do recuo de frente"} e de 10% de acessos</small></span></label>` +
        (cohab ? `<div class="form" style="margin-top:6px">${campo("programa.vagasPorUHCohab", "Vagas por apto (Cohab)", "", { passo: 0.1, hint: "não obrigatórias; 0,5 ou mais dispensa estudo da Emdec" })}</div>` : "");
    },
    out() {
      const sr = semResultado(); if (sr) return sr;
      const V = r.vagas, z = R.zonas[S.zona];
      const o = [];
      const falta = V.exigidas - V.cabem;
      o.push(`<div class="kv" style="margin-top:10px"><div><div class="l">Exigidas</div><div class="v">${n0(V.exigidas)}</div></div><div><div class="l">Cabem</div><div class="v">${n0(V.cabem)}</div></div><div><div class="l">${falta > 0 ? "Faltam" : "Sobram"}</div><div class="v" style="color:${falta > 0 ? "var(--accent-tx)" : "var(--ok)"}">${n0(Math.abs(falta))}</div></div></div>`);
      const niveis = [["Térreo", V.terreo]].concat(Array.from({ length: V.subsolos }, (_, i) => [`Subsolo ${i + 1}`, V.porNivel]));
      const mx = Math.max(1, ...niveis.map(n => n[1]));
      o.push(`<h4>Por nível (estimativa)</h4>${niveis.map(n => `<div class="lvl"><span>${n[0]}</span><span class="b"><i style="width:${n[1] / mx * 100}%"></i></span><span class="v">${n0(n[1])}</span></div>`).join("")}`);
      if (V.uhComMaisUmSubsolo > r.uh && !z.semSubsolo) o.push(`<p class="note">Com mais um subsolo: <b>${n0(V.uhComMaisUmSubsolo)}</b> apartamentos.</p>`);
      o.push(`<h4>Regras aplicadas</h4><div class="tbox"><table class="t"><tbody>
        <tr><td>Por apartamento<span class="src">${esc(fonteTx(R.regimes[S.regime].cohab ? R.cohab.vagas : R.vagas.porUH.fonte))}</span></td><td class="r">${n2(V.ratio)}</td></tr>
        ${V.rotativa ? `<tr><td>Rotativa / visitantes<span class="src">1 a cada 20, obrigatória</span></td><td class="r">${n0(Math.ceil(r.uh / 20 - 1e-9))}</td></tr>` : ""}
        <tr><td>PCD (2%, incluídas)</td><td class="r">${n0(V.pcd)}</td></tr>
        <tr><td>Pequenas (P), no máximo 50%</td><td class="r">${n0(V.pequenasMax)}</td></tr>
        ${R.regimes[S.regime].cohab ? `<tr><td>Vaga presa (gaveta)</td><td class="r">permitida</td></tr>` : `<tr><td>Moto / bicicleta (1 a cada 20)</td><td class="r">${n0(V.motos)}</td></tr>`}
      </tbody></table></div><p class="note">Conta de bolso: ${n0(valor("programa.m2PorVaga"))} m² por vaga com circulação, rampa descontada em cada subsolo. O desenho real da garagem confirma.</p>`);
      return o.join("");
    },
  };

  // ---- Dinheiro
  TABF.dinheiro = {
    out() {
      const sr = semResultado(); if (sr) return sr;
      const D = r.dinheiro, O = r.outorga, C = r.cs;
      const o = [];
      o.push(`<div class="kv k4"><div><div class="l">VGV</div><div class="v">${brl(D.vgv)}</div></div><div><div class="l">Lucro${D.semTerreno ? " antes do terreno" : ""}</div><div class="v">${brl(D.lucro)}</div></div><div><div class="l">Margem sobre o VGV</div><div class="v">${pct(D.margem)}</div></div><div><div class="l">Terreno: até</div><div class="v">${brl(D.terrenoMax)}</div></div></div>
      <p class="note">Valores <b>ilustrativos</b> até você trocar as premissas. "Terreno: até" é quanto dá para pagar pelo terreno mantendo a margem de ${pct(valor("economia.margemAlvo"), 0)} (${brl(D.terrenoMaxUH)} por apartamento).</p>`);
      o.push(`<h4>Receita</h4><div class="tbox"><table class="t"><tbody>
        <tr><td>Unidades à venda${r.contrapartida ? `<span class="src">${r.uh} − ${r.contrapartida} da contrapartida Cohab</span>` : ""}</td><td class="r">${n0(D.vend)}</td></tr>
        <tr><td>Preço por unidade<span class="src">${n0(valor("programa.areaPriv"))} m² × R$ ${n0(D.preco)}/m²${D.teto ? `, teto ${brlC(D.teto)}` : ""}</span></td><td class="r">${brlC(D.precoUnid)}</td></tr>
        <tr class="tot"><td>VGV</td><td class="r">${brlC(D.vgv)}</td></tr></tbody></table></div>`);
      o.push(`<h4>Custos</h4><div class="tbox"><table class="t"><tbody>
        <tr><td>Obra<span class="src">${n0(r.areas.acimaSolo)} m² + garagem ${n0(r.areas.garagem)} m² × ${pct(valor("economia.fatorGaragem"), 0)}, a R$ ${n0(valor("economia.custoObraM2"))}/m²</span></td><td class="r">${brlC(D.obra)}</td></tr>
        <tr><td>Terreno</td><td class="r">${D.semTerreno ? "não informado" : brlC(D.terreno)}</td></tr>
        <tr><td>Outorga onerosa (${S.cenario === "plc98" ? "PLC 98" : "lei vigente"})</td><td class="r">${O.isento ? "isento" : brlC(D.outorga)}</td></tr>
        <tr><td>Contribuição social</td><td class="r">${C.isento ? "isento" : C.eiv ? "EIV" : brlC(D.cs)}</td></tr>
        ${D.mitigatoria ? `<tr><td>Contrapartida mitigatória Cohab</td><td class="r">${brlC(D.mitigatoria)}</td></tr>` : ""}
        <tr><td>Projetos e marketing<span class="src">${pct(valor("economia.projetos") + valor("economia.marketing"))} do VGV</span></td><td class="r">${brlC(D.despesas)}</td></tr>
        <tr><td>Corretagem e impostos<span class="src">${pct(valor("economia.corretagem") + valor("economia.impostos"))} do VGV</span></td><td class="r">${brlC(D.deducoes)}</td></tr>
        <tr class="tot"><td>Lucro${D.semTerreno ? " antes do terreno" : ""}</td><td class="r">${brlC(D.lucro)}</td></tr></tbody></table></div>`);
      o.push(`<h4>Outorga onerosa</h4>${O.isento ? `<p class="note">${esc(R.regimes[S.regime].nome)}: isento de outorga.</p>` : `<div class="tbox"><table class="t"><tbody>
        <tr><td>Área acima do CA básico ${n2(O.caBas)}<span class="src">computável ${n0(r.areas.compUsado)} m² − ${n2(O.caBas)} × ${n0(r.lote.area)} m²</span></td><td class="r">${n0(O.excessoM2)} m²</td></tr>
        <tr${S.cenario === "vigente" ? ' class="sel"' : ""}><td>Lei vigente<span class="src">× Vmt R$ ${n0(O.vmt)} × Fp ${n2(O.fp)} × ${pct(O.escalonamento, 0)} (escalonamento)</span></td><td class="r">${brlC(O.vigente)}</td></tr>
        <tr${S.cenario === "plc98" ? ' class="sel"' : ""}><td>PLC 98/2026<span class="src">× Vmt × (FpAPG ${n2(O.fpAPG)} + FpZ ${n2(O.fpZ)}), sobre o que passa do CA 1</span></td><td class="r">${brlC(O.plc98)}</td></tr>
      </tbody></table></div>
      <p class="note">Pagamento: ${esc(O.pagamento)}. ${esc(fonteTx(O.fonte))}. <button class="lnk" data-tab="premissas">Mudar Vmt e região</button></p>`}`);
      o.push(`<h4>Contribuição social (LC 560/2025)</h4>${C.isento ? `<p class="note">EHIS não paga.</p>` : C.eiv ? `<p class="note">Acima de ${C.eivAcima} apartamentos: EIV obrigatório${D.mitigatoria ? `; contrapartida mitigatória Cohab de ${brlC(D.mitigatoria)}` : ""}.</p>` : `<p class="note">${pct(C.aliq)} × ${n0(C.base)} m² construídos × CUB ${esc(C.cubNome)} R$ ${n0(C.cub)} = <b>${brlC(C.valor)}</b>, paga antes do alvará.</p>`}`);
      const ff = new URLSearchParams({ terreno: String(Math.round(Math.max(0, D.semTerreno ? D.terrenoMax : D.terreno))), unidades: String(D.vend), preco: String(Math.round(D.precoUnid)) });
      o.push(`<div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap"><a class="btn" href="../../index.html#${ff.toString()}" target="_blank" rel="noopener">${icon(ICON.abrir)}Abrir no simulador F&amp;F</a><button class="btn" data-tab="premissas">Editar premissas</button></div><p class="note">O simulador recebe o terreno${D.semTerreno ? " (o máximo calculado)" : ""}, as unidades à venda e o preço por unidade. Prazos e custos de obra você ajusta lá.</p>`);
      return o.join("");
    },
  };

  // ---- Premissas
  TABF.premissas = {
    ctl() {
      return PREMISSAS().map(([g, cs]) => `<h4>${esc(g)}</h4><div class="form">${cs.map(c => typeof c === "string" ? c : campo(c[0], c[1], c[2], c[3])).join("")}</div>`).join("") +
        `<label class="chk" style="margin-top:12px"><input type="checkbox" data-k="programa.vagasTerreo" ${valor("programa.vagasTerreo") ? "checked" : ""}><span>Usar o térreo para vagas</span></label>
        <div style="margin-top:14px;display:flex;gap:8px"><button class="btn sm" data-act="premissasPadrao">Voltar tudo ao padrão</button></div>
        <p class="note">Os preços e custos padrão são ilustrativos (lacuna M1). Troque pelos seus.</p>`;
    },
    out() { return ""; },
  };

  // ---- Conferir
  TABF.conferir = {
    out() {
      if (!r || r.erro) return semResultado() || "";
      const o = [];
      const ver = r.verificacoes || [];
      const cont = (s) => ver.filter(v => v.status === s).length;
      o.push(`<div class="kv"><div><div class="l">OK</div><div class="v" style="color:var(--ok)">${cont("ok")}</div></div><div><div class="l">Ajustar</div><div class="v" style="color:var(--accent-tx)">${cont("ajustar")}</div></div><div><div class="l">Conferir</div><div class="v">${cont("conferir")}</div></div></div>`);
      o.push(`<h4>Roteiro de análise (HMV)</h4><div class="list">${ver.map(v => {
        const conf = v.status === "conferir", feito = conf && S.conferidos[v.texto];
        return `<div class="it"><span class="st ${feito ? "ok" : v.status}" title="${esc(STATUS[v.status] || "")}"></span><div>${esc(v.texto)}<div class="f">${esc(STATUS[v.status] || "")}${v.fonte ? " · " + esc(fonteTx(v.fonte)) : ""}</div>${conf ? `<label class="chk" style="padding:2px 0 0;font-size:11.5px"><input type="checkbox" data-conf="${esc(v.texto)}" ${feito ? "checked" : ""}><span>conferido</span></label>` : ""}</div></div>`;
      }).join("")}</div>`);
      if (r.lacunas && r.lacunas.length) o.push(`<h4>Leituras a confirmar neste lote</h4><div class="lacs">${r.lacunas.map(k => `<div class="lac"><b>${esc(k)}</b>${esc(R.lacunas[k] || "")}</div>`).join("")}</div>`);
      o.push(`<h4>Notas</h4><textarea data-k="notas" rows="4" style="width:100%;border:1px solid var(--line2);border-radius:4px;padding:8px;font:inherit" placeholder="Anotações deste estudo (ficam só neste navegador)">${esc(S.notas)}</textarea>`);
      return o.join("");
    },
  };

  // ------------------------------------------------------------ mapa (Leaflet)
  let map = null, gLote = null, gDesenho = null, desenho = null, enquadrou = false;
  const BASES = {};
  function iniciarMapa() {
    if (!window.L) { $("#map").innerHTML = ""; return; }
    map = L.map("map", { zoomControl: false, attributionControl: true, preferCanvas: false, maxZoom: 21 }).setView(S.forma === "mapa" && S.mapa ? S.mapa.ll[0] : S.ret.centro, 18);
    L.control.zoom({ position: "bottomright" }).addTo(map);
    L.control.scale({ position: "bottomright", imperial: false }).addTo(map);
    // Fundos de mapa. Página aberta do computador (file://) não manda o endereço de origem: o OpenStreetMap
    // responde "Access blocked" e o CARTO, "API key required". A Esri atende assim, então ela é o padrão;
    // o OpenStreetMap só entra quando a página vem de um site (http/https).
    const deSite = /^https?:$/.test(location.protocol);
    BASES.ruas = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}", { maxZoom: 21, maxNativeZoom: 19, attribution: "Esri World Street Map" });
    BASES.osm = deSite ? L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 21, maxNativeZoom: 19, attribution: "© OpenStreetMap" }) : null;
    BASES.foto = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", { maxZoom: 21, maxNativeZoom: 19, attribution: "Esri World Imagery" });
    // se o mapa de ruas não carregar nenhum pedaço, passa para a foto aérea
    let okRuas = 0, erroRuas = 0, trocou = false;
    BASES.ruas.on("tileload", () => { okRuas++; });
    BASES.ruas.on("tileerror", () => {
      erroRuas++;
      if (!trocou && okRuas === 0 && erroRuas >= 6 && map.hasLayer(BASES.ruas)) {
        trocou = true; map.removeLayer(BASES.ruas); BASES.foto.addTo(map); BASES.foto.bringToBack();
        aviso("O mapa de ruas não respondeu; mostrei a foto aérea.");
      }
    });
    const WMS = "https://cache-wms2.campinas.sp.gov.br/cgi-bin/mapserv/?map=/srv/www/sistemas-seplan/wms2.campinas.sp.gov.br/html/map_files/wms_zoneamento.map";
    const zon = L.tileLayer.wms(WMS, { layers: "lpous2018_zoneamento_pids_lc_550", format: "image/png", transparent: true, opacity: 0.45, attribution: "Prefeitura de Campinas" });
    const lotes = L.tileLayer.wms(WMS, { layers: "propriedades", format: "image/png", transparent: true, opacity: 0.8, minZoom: 16 });
    BASES.ruas.addTo(map);
    const bases = { "Ruas (Esri)": BASES.ruas, "Foto aérea (Esri)": BASES.foto };
    if (BASES.osm) bases["Ruas (OpenStreetMap)"] = BASES.osm;
    L.control.layers(bases, { "Zoneamento (Prefeitura)": zon, "Lotes (Prefeitura)": lotes }, { position: "bottomright", collapsed: true }).addTo(map);
    gLote = L.layerGroup().addTo(map);
    gDesenho = L.layerGroup().addTo(map);
    PMC.camadaLotes = lotes;
    PMC.g = L.layerGroup().addTo(map);
    map.on("click", cliqueMapa);
    map.on("mousemove", e => { if (desenho) pintarDesenho(e.latlng); });
  }
  const latlng = (p) => geo.proj.paraLL(p);
  // Planta permitida acima de 10 m para o prédio estudado (não para o envelope máximo, que é mais alto)
  function plantaAcima10() {
    if (!r || !r.permitido || !r.predio) return null;
    const pe = r.premissas.op.pePiso, and = r.predio.porAndar || [];
    const a = and.find(x => x.k * pe > 10 + 1e-6);
    if (a) return M.recortar(r.lote.pts, a.dist);
    const f = r.envelope && r.envelope.faixas.find(x => x.ate > 10 + 1e-6);
    return f ? f.mp : null;
  }
  function pintarMapa() {
    if (!map || !geo) return;
    gLote.clearLayers();
    if (desenho || geo.vazio) return;
    const pts = r && r.lote ? r.lote.pts : geo.pts, tipos = r && r.lote ? r.lote.tipos : geo.tipos;
    const ll = pts.map(latlng);
    L.polygon(ll, { color: "#1D1C1A", weight: 1.5, fillColor: "#FFFFFF", fillOpacity: 0.55, interactive: false }).addTo(gLote);
    // envelope acima de 10 m e torre
    if (r && r.permitido && r.envelope) {
      const mp = plantaAcima10();
      if (mp) mp.forEach(poly => L.polygon(poly.map(an => an.slice(0, -1).map(latlng)), { color: "#1C48A4", weight: 1.2, dashArray: "5 4", fillColor: "#1C48A4", fillOpacity: 0.07, interactive: false }).addTo(gLote));
      if (r.predio && r.predio.torre) L.polygon(r.predio.torre.anel.map(latlng), { color: "#163A85", weight: 1.5, fillColor: "#1C48A4", fillOpacity: 0.45, interactive: false }).addTo(gLote);
    }
    // ruas e medidas
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length], L0 = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (/^(frente|rua_)/.test(tipos[i])) L.polyline([latlng(p), latlng(q)], { color: tipos[i] === "frente" ? "#1C48A4" : "#EB6D4E", weight: 4, interactive: false }).addTo(gLote);
      if (L0 >= 4 && tipos[i] !== "chanfro") {
        const m = latlng([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]);
        L.tooltip({ permanent: true, direction: "center", className: "vtag", interactive: false, opacity: 1 }).setLatLng(m).setContent(`${tipos[i] === "frente" ? "frente " : ""}${n1(L0)} m`).addTo(gLote);
      }
    });
    // alças de edição
    if (S.forma === "mapa") {
      S.mapa.ll.forEach((p, i) => {
        const mk = L.marker(p, { draggable: true, keyboard: false, icon: L.divIcon({ className: "", html: '<div style="width:12px;height:12px;border-radius:50%;background:#fff;border:2px solid #1C48A4;margin:-6px 0 0 -6px"></div>', iconSize: [0, 0] }) }).addTo(gLote);
        mk.on("drag", e => { const l = e.target.getLatLng(); S.mapa.ll[i] = [l.lat, l.lng]; agendar(200); });
        mk.on("dragend", () => calcular());
      });
    } else {
      const mk = L.marker(S.ret.centro, { draggable: true, title: "Arraste para mover o lote", icon: L.divIcon({ className: "", html: '<div style="width:16px;height:16px;border-radius:50%;background:#1C48A4;border:2px solid #fff;margin:-8px 0 0 -8px;box-shadow:0 1px 3px rgba(0,0,0,.3);cursor:move"></div>', iconSize: [0, 0] }) }).addTo(gLote);
      mk.on("dragend", e => { const l = e.target.getLatLng(); S.ret.centro = [l.lat, l.lng]; calcular(); });
    }
    if (!enquadrou) { enquadrar(); enquadrou = true; }
  }
  function enquadrar() {
    if (!map || !geo) return;
    if (geo.vazio) return;
    const b = L.latLngBounds(geo.pts.map(latlng));
    map.fitBounds(b, { padding: [60, 60], maxZoom: 20 });
  }
  // desenho
  function iniciarDesenho() {
    UI.vista = "mapa"; mostrarVista();
    desenho = { ll: [] };
    gLote.clearLayers();
    $("#map").style.cursor = "crosshair";
    $("#bDesenhar").classList.add("on");
    pintarDesenho();
  }
  function cancelarDesenho() {
    desenho = null; gDesenho.clearLayers(); $("#map").style.cursor = ""; $("#drawbar").hidden = true; $("#bDesenhar").classList.remove("on"); pintarMapa();
  }
  function fecharDesenho() {
    if (!desenho || desenho.ll.length < 3) return;
    const ll = desenho.ll.slice();
    cancelarDesenho();
    S.forma = "mapa"; S.mapa = { ll, tipos: null };
    const g = geometria(S); S.mapa.tipos = M.classificar(g.pts);
    UI.tab = "lote"; enquadrou = false; pintarAbaInteira(); calcular();
  }
  function cliqueMapa(e) {
    if (!desenho) {
      if (PMC.on) consultarLotePMC(e.latlng);
      else if (!PMC.dica && map.getZoom() >= 17) { PMC.dica = true; aviso("Para clicar nos lotes da Prefeitura, abra o app pelo abrir_terrenos.bat (precisa do Python)."); }
      return;
    }
    if (desenho.ll.length >= 3) {
      const p0 = map.latLngToContainerPoint(desenho.ll[0]), p = map.latLngToContainerPoint(e.latlng);
      if (p0.distanceTo(p) < 14) { fecharDesenho(); return; }
    }
    desenho.ll.push([e.latlng.lat, e.latlng.lng]);
    pintarDesenho();
  }
  function pintarDesenho(mouse) {
    gDesenho.clearLayers();
    const ll = desenho.ll;
    const pr = ll.length ? projecao(ll[0][0], ll[0][1], 0) : null;
    const lado = (a, b) => { const p = pr.deLL(a[0], a[1]), q = pr.deLL(b[0], b[1]); return Math.hypot(q[0] - p[0], q[1] - p[1]); };
    if (ll.length) {
      const seq = mouse ? ll.concat([[mouse.lat, mouse.lng]]) : ll;
      L.polyline(seq, { color: "#EB6D4E", weight: 2.5 }).addTo(gDesenho);
      if (ll.length >= 2) L.polyline([seq[seq.length - 1], ll[0]], { color: "#EB6D4E", weight: 1.5, dashArray: "4 4" }).addTo(gDesenho);
      for (let i = 0; i < seq.length - 1; i++) {
        const a = seq[i], b = seq[i + 1], d = lado(a, b);
        if (d > 1) L.tooltip({ permanent: true, direction: "center", className: "vtag" }).setLatLng([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]).setContent(n1(d) + " m").addTo(gDesenho);
      }
      ll.forEach((p, i) => L.circleMarker(p, { radius: i === 0 ? 7 : 5, color: "#EB6D4E", weight: 2, fillColor: "#fff", fillOpacity: 1, interactive: false }).addTo(gDesenho));
    }
    const n = ll.length;
    const db = $("#drawbar"); db.hidden = false;
    db.innerHTML = `<span>${n < 2 ? "Toque nos cantos do lote, começando pelos <b>dois cantos da frente</b>" : n < 3 ? "Continue pelos outros cantos" : "Toque no primeiro ponto ou em Fechar"} · ${n} ponto${n === 1 ? "" : "s"}</span><button class="btn sm" data-act="desfazer" ${n ? "" : "disabled"}>Desfazer</button><button class="btn sm" data-act="cancelarDesenho">Cancelar</button><button class="btn sm pri" data-act="fecharDesenho" ${n >= 3 ? "" : "disabled"}>Fechar lote</button>`;
  }

  // ------------------------------------------------------------ lotes clicáveis
  // Só funciona com a página aberta pelo servidor_local.py: ele repassa ao Zoneamento On-Line
  // (calc_cartografico.php = desenho e código do lote; calc_zona.php = zona e CA básico),
  // porque o site da Prefeitura não deixa outra página ler as respostas direto (sem CORS).
  const PMC = { on: false, dica: false, camadaLotes: null, g: null, ultimo: null, seq: 0 };
  async function pmc(rota, params) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 30000);
    try {
      const res = await fetch("/pmc/" + rota + "?" + new URLSearchParams(params), { signal: ctl.signal, cache: "no-store" });
      const j = await res.json();
      if (!j || !j.ok) throw new Error((j && j.erro) || "sem resposta");
      return j.dado;
    } catch (e) {
      throw new Error(e.name === "AbortError" ? "a Prefeitura demorou demais" : e.message);
    } finally { clearTimeout(t); }
  }
  async function ligarPMC() {
    if (!/^https?:$/.test(location.protocol)) return;
    try {
      const res = await fetch("/pmc/status", { cache: "no-store" });
      const j = await res.json(); if (!j || !j.ok) return;
    } catch (e) { return; }
    PMC.on = true;
    $("#pmcChip").hidden = false;
    if (map && PMC.camadaLotes && !map.hasLayer(PMC.camadaLotes)) PMC.camadaLotes.addTo(map);
  }
  const fmtCodigo = (c) => c && c.length === 12 ? `${c.slice(0, 4)}.${c.slice(4, 6)}.${c.slice(6, 8)}.${c.slice(8)}` : c || "";
  const txt = (v) => v == null ? "" : String(v).trim();
  // GeoJSON (Polygon, MultiPolygon, Feature…) → maior anel externo como [[lat, lng], …]
  function anelMaior(g) {
    const aneis = [];
    const visita = (x) => {
      if (!x || typeof x !== "object") return;
      if (x.type === "Feature") visita(x.geometry);
      else if (x.type === "FeatureCollection") (x.features || []).forEach(visita);
      else if (x.type === "GeometryCollection") (x.geometries || []).forEach(visita);
      else if (x.type === "Polygon" && Array.isArray(x.coordinates)) aneis.push(x.coordinates[0]);
      else if (x.type === "MultiPolygon" && Array.isArray(x.coordinates)) x.coordinates.forEach(p => Array.isArray(p) && aneis.push(p[0]));
    };
    visita(g);
    let melhor = null, am = 0;
    aneis.forEach(a => {
      if (!Array.isArray(a) || a.length < 4) return;
      const ll = a.map(c => [+c[1], +c[0]]);
      if (!ll.every(p => p[0] > -24 && p[0] < -22 && p[1] > -48 && p[1] < -46)) return; // não é lat/lng de Campinas
      let s = 0; ll.forEach((p, i) => { const q = ll[(i + 1) % ll.length]; s += p[1] * q[0] - q[1] * p[0]; });
      if (Math.abs(s) > am) { am = Math.abs(s); melhor = ll; }
    });
    return melhor;
  }
  function lerLotePMC(d) {
    if (!d || typeof d !== "object") return null;
    const cod = txt(d.cod_cartografico).replace(/\D/g, "");
    let g = d.poligono;
    if (typeof g === "string") { try { g = JSON.parse(g); } catch (e) { g = null; } }
    return { cod, anel: anelMaior(g), verificado: d.tipo_geometria === "didc.lotes", semVerificacao: d.tipo_geometria === "didc.lotes_sem_verificacao", qt: txt(d.quarteirao), qd: txt(d.quadra), lt: txt(d.lote) };
  }
  // Nome da zona na Prefeitura ("ZM2", "ZM1-C BG", "ZAE-PIDS AA"…) → chave da base do app
  function zonaPMC(d) {
    if (!d || typeof d !== "object") return null;
    let texto = txt(d.zoneamento), chave = null;
    const norm = (s) => s.toUpperCase().replace(/[\s_–-]+/g, "-");
    if (texto) {
      chave = R.ordemZonas.find(z => norm(z) === norm(texto)) || null;
      if (!chave && /PIDS|INOV/i.test(texto) && R.zonas.PIDS) chave = "PIDS";
    } else if (txt(d.zoneamento_apa)) { texto = "APA: " + txt(d.zoneamento_apa); chave = R.zonas.APA ? "APA" : null; }
    else if (txt(d.expansao_zoneamento) && txt(d.expansao_zoneamento) !== "ZEU") { texto = txt(d.expansao_zoneamento); chave = R.ordemZonas.find(z => norm(z) === norm(texto)) || null; }
    const ca = parseFloat(txt(d.coeficiente_basico).replace(",", "."));
    return { texto, chave, ca: isFinite(ca) && ca > 0 ? ca : null, macro: txt(d.macrozona), rua: txt(d.rua_nome) };
  }
  async function consultarLotePMC(latlng) {
    const meu = ++PMC.seq;
    const caixa = document.createElement("div"); caixa.className = "pmc";
    caixa.innerHTML = `<div class="pmc-st">Consultando a Prefeitura…</div>`;
    const pop = L.popup({ maxWidth: 290, minWidth: 220, className: "pmcpop", autoPanPadding: [20, 70] }).setLatLng(latlng).setContent(caixa).openOn(map);
    PMC.g.clearLayers();
    const q = { lat: latlng.lat.toFixed(7), lng: latlng.lng.toFixed(7) };
    const [rc, rz] = await Promise.allSettled([pmc("cartografico", q), pmc("zona", q)]);
    if (meu !== PMC.seq || !map.hasLayer(pop)) return;
    if (rc.status === "rejected" && rz.status === "rejected") {
      caixa.innerHTML = `<b>A Prefeitura não respondeu.</b><div class="pmc-st">${esc(rc.reason.message)}</div>`;
      return;
    }
    const lote = rc.status === "fulfilled" ? lerLotePMC(rc.value) : null;
    const zona = rz.status === "fulfilled" ? zonaPMC(rz.value) : null;
    PMC.ultimo = Object.assign({ zona }, lote || {});
    if (lote && lote.anel) L.polygon(lote.anel, { color: lote.semVerificacao ? "#EB6D4E" : "#1C48A4", weight: 3, fillOpacity: 0.12, interactive: false }).addTo(PMC.g);
    const h = [];
    if (zona && zona.texto) {
      const zb = zona.chave && R.zonas[zona.chave];
      h.push(`<div class="pmc-z">${esc(zona.texto)}${zb ? ` <small>${esc(zb.nome)}</small>` : ""}</div>`);
      if (!zona.chave) h.push(`<div class="pmc-st">Zona fora da base do app: escolha na aba Lote.</div>`);
      else if (zb && zb.hmv === false) h.push(`<div class="pmc-st warn">Esta zona não permite prédio (HMV).</div>`);
    } else h.push(`<div class="pmc-z">Zona não informada</div>`);
    const linhas = [];
    if (lote && lote.cod) linhas.push(`Código <b class="mono">${esc(fmtCodigo(lote.cod))}</b>`);
    if (zona && zona.ca) linhas.push(`CA básico ${n2(zona.ca)}`);
    if (lote && (lote.qt || lote.lt)) linhas.push([lote.qt && "Qt " + esc(lote.qt), lote.qd && "Qd " + esc(lote.qd), lote.lt && "L " + esc(lote.lt)].filter(Boolean).join(" · "));
    if (zona && zona.macro) linhas.push(esc(zona.macro));
    if (linhas.length) h.push(`<div class="pmc-l">${linhas.join("<br>")}</div>`);
    if (lote && lote.anel) {
      h.push(`<div class="pmc-st">${lote.semVerificacao ? "Desenho sem verificação da Prefeitura: confira as medidas." : "Desenho do cadastro da Prefeitura."}</div>`);
      h.push(`<div class="pmc-b"><button type="button" class="btn pri sm" data-pmc="usar">Usar este lote</button>${lote.cod && lote.cod.length === 12 ? `<a class="btn sm" target="_blank" rel="noopener" href="https://zoneamento.campinas.sp.gov.br/novo_zoneamento/zoneamento_novo_detalhe.php?cod_cartografico=${lote.cod}">Ficha</a>` : ""}</div>`);
    } else if (rc.status === "rejected") h.push(`<div class="pmc-st">Não consegui o lote: ${esc(rc.reason.message)}</div>`);
    else h.push(`<div class="pmc-st">Nenhum lote neste ponto. Toque dentro de um lote (camada Lotes ligada, zoom perto).</div>`);
    caixa.innerHTML = h.join("");
    const b = caixa.querySelector('[data-pmc="usar"]');
    if (b) b.addEventListener("click", () => usarLotePMC(b));
  }
  // Tira o ponto repetido do fim, pontos colados (< 0,3 m) e pontos quase alinhados (< 0,15 m fora da reta).
  function limparAnel(ll) {
    if (ll.length > 1 && ll[0][0] === ll[ll.length - 1][0] && ll[0][1] === ll[ll.length - 1][1]) ll = ll.slice(0, -1);
    const pr = projecao(ll[0][0], ll[0][1], 0, 0, 0);
    const pts = ll.map(p => ({ ll: p, m: pr.deLL(p[0], p[1]) }));
    let mudou = true;
    while (mudou && pts.length > 3) {
      mudou = false;
      for (let i = 0; i < pts.length && pts.length > 3; i++) {
        const n = pts.length, a = pts[(i - 1 + n) % n].m, b = pts[i].m, c = pts[(i + 1) % n].m;
        const L0 = Math.hypot(c[0] - a[0], c[1] - a[1]), dab = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const h = L0 > 1e-6 ? Math.abs((c[0] - a[0]) * (a[1] - b[1]) - (a[0] - b[0]) * (c[1] - a[1])) / L0 : dab;
        if (dab < 0.3 || h < 0.15) { pts.splice(i, 1); mudou = true; i--; }
      }
    }
    return pts.map(p => p.ll);
  }
  // Descobre quais lados dão para a rua: pergunta à Prefeitura que lote existe 4 m para fora
  // do meio de cada lado. Sem lote = rua (ou área pública); outro lote = divisa.
  async function sondarLados(ll, cod) {
    const pr = projecao(ll[0][0], ll[0][1], 0, 0, 0);
    let pts = ll.map(p => pr.deLL(p[0], p[1]));
    if (M.areaAssinada(pts) < 0) { ll = ll.slice().reverse(); pts = pts.slice().reverse(); }
    const n = pts.length, res = new Array(n).fill("?");
    const sonda = async (i) => {
      const a = pts[i], b = pts[(i + 1) % n], L0 = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L0 < 1.5) return "?";
      const nx = (b[1] - a[1]) / L0, ny = -(b[0] - a[0]) / L0; // para fora (anti-horário)
      const q = pr.paraLL([(a[0] + b[0]) / 2 + nx * 4, (a[1] + b[1]) / 2 + ny * 4]);
      try {
        const d = await pmc("cartografico", { lat: q[0].toFixed(7), lng: q[1].toFixed(7) });
        const c = txt(d && d.cod_cartografico).replace(/\D/g, "");
        return !c ? "rua" : c === cod ? "mesmo" : "vizinho";
      } catch (e) { return "?"; }
    };
    let k = 0;
    await Promise.all([0, 1, 2, 3].map(async () => { while (k < n) { const i = k++; res[i] = await sonda(i); } }));
    return { ll, pts, res };
  }
  function tiposPelasSondas(pts, res) {
    const n = pts.length;
    const comp = (i) => { const a = pts[i], b = pts[(i + 1) % n]; return Math.hypot(b[0] - a[0], b[1] - a[1]); };
    const dir = (i) => { const a = pts[i], b = pts[(i + 1) % n], L0 = comp(i) || 1; return [(b[0] - a[0]) / L0, (b[1] - a[1]) / L0]; };
    const rua = (i) => res[(i + n) % n] === "rua";
    const ruas = pts.map((_, i) => i).filter(rua);
    if (!ruas.length) return null;
    // lado curto entre dois lados de rua = canto chanfrado que já vem no desenho
    const ch = new Set(ruas.filter(i => comp(i) < 6 && rua(i - 1) && rua(i + 1)));
    // Frente: lado de rua que tem divisa do lado oposto (o fundo); entre esses, o mais curto
    // com 5 m ou mais (a testada costuma ser o lado curto). O usuário confere na aba Lote.
    const dot = (i, j) => { const a = dir(i), b = dir(j); return a[0] * b[0] + a[1] * b[1]; };
    let cand = ruas.filter(i => !ch.has(i));
    if (!cand.length) cand = ruas;
    const comFundo = cand.filter(i => pts.some((_, j) => !rua(j) && dot(i, j) < -0.5));
    if (comFundo.length) cand = comFundo;
    const largos = cand.filter(i => comp(i) >= 5);
    if (largos.length) cand = largos;
    const f = cand.reduce((a, i) => comp(i) < comp(a) ? i : a);
    const d0 = dir(f);
    return pts.map((_, i) => {
      if (i === f) return "frente";
      if (ch.has(i)) return "chanfro";
      const d = dir(i), c = d[0] * d0[0] + d[1] * d0[1];
      if (rua(i)) return c < -0.5 ? "rua_fundo" : "rua_lateral";
      return c < -0.5 ? "divisa_fundo" : "divisa_lateral";
    });
  }
  async function usarLotePMC(botao) {
    const u = PMC.ultimo; if (!u || !u.anel) return;
    if (botao) { botao.disabled = true; botao.textContent = "Lendo os lados…"; }
    let ll = limparAnel(u.anel);
    if (ll.length < 3) { aviso("O desenho deste lote veio incompleto."); return; }
    const s = await sondarLados(ll, u.cod);
    let tipos = tiposPelasSondas(s.pts, s.res);
    const achouRua = !!tipos;
    ll = s.ll;
    if (tipos) { const f = tipos.indexOf("frente"); ll = ll.slice(f).concat(ll.slice(0, f)); tipos = tipos.slice(f).concat(tipos.slice(0, f)); }
    else tipos = M.classificar(s.pts);
    if (desenho) cancelarDesenho();
    map.closePopup(); PMC.g.clearLayers();
    S.forma = "mapa"; S.mapa = { ll, tipos };
    if (u.cod) S.codigo = u.cod;
    const z = u.zona;
    if (z && z.chave) { S.zona = z.chave; S.fonteZona = "online"; }
    if (z && z.ca) S.caBas = z.ca;
    if (/^(Novo estudo|Exemplo|Lote \d{4}\.\d\d\.\d\d\.\d{4}$)/.test(S.nome) && u.cod) S.nome = "Lote " + fmtCodigo(u.cod);
    UI.tab = "lote"; enquadrou = false;
    pintarAbaInteira(); pintarTopo(); calcular();
    const nr = tipos.filter(t => /^(frente|rua_)/.test(t)).length;
    aviso(!achouRua ? "Lote carregado. Não achei a rua pela Prefeitura: confira qual lado é a frente na aba Lote."
      : z && !z.chave ? "Lote carregado. A zona não está na base do app: escolha na aba Lote."
      : `Lote carregado: ${nr === 1 ? "1 lado de rua" : nr + " lados de rua"}. Confira a frente na aba Lote.`);
  }

  // ------------------------------------------------------------ 3D e planta
  let v3 = null;
  function pintar3D() {
    if (UI.vista !== "3d") return;
    if (!v3) {
      try { v3 = window.Volume3D.criar($("#v3d")); }
      catch (e) { console.warn(e); $("#v3d").innerHTML = ""; mostrarMsg("<b>3D indisponível</b>Este navegador não abriu o WebGL. Use a planta ou o corte."); return; }
    }
    v3.atualizar(r && r.lote ? r : null, { envelope: UI.camEnv, predio: UI.camPred });
  }
  function plantaSVG(paraImpressao) {
    if (!r || !r.lote) return "";
    const ref = M.referencial(r.lote.pts, r.lote.tipos);
    const uv = (p) => ref.paraUV(p);
    const L = r.lote.pts.map(uv);
    const us = L.map(p => p[0]), vs = L.map(p => p[1]);
    const u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs);
    const rua = 10, mg = 8;
    const vbx = u0 - mg - 6, vby = -(v1 + mg), vbw = (u1 - u0) + 2 * mg + 12, vbh = (v1 - v0) + 2 * mg + rua;
    const P = (pts) => pts.map(p => { const q = uv(p); return `${q[0].toFixed(2)},${(-q[1]).toFixed(2)}`; }).join(" ");
    const sw = Math.max(vbw, vbh) / 400, fz = Math.max(vbw, vbh) / 78;
    const g = [];
    g.push(`<rect x="${vbx}" y="${-v0}" width="${vbw}" height="${rua}" fill="#E4E2DD"/><text x="${(u0 + u1) / 2}" y="${-v0 + rua * 0.62}" text-anchor="middle" font-size="${1.6 * fz}" fill="#67655F" letter-spacing="${0.25 * fz}">RUA (FRENTE)</text>`);
    g.push(`<polygon points="${P(r.lote.pts)}" fill="#fff" stroke="#1D1C1A" stroke-width="${sw * 1.6}"/>`);
    if (r.permitido && r.envelope) {
      const f0 = r.envelope.faixas[0];
      const mp10 = plantaAcima10();
      if (f0) f0.mp.forEach(poly => g.push(`<polygon points="${P(poly[0].slice(0, -1))}" fill="none" stroke="#99968E" stroke-width="${sw}" stroke-dasharray="${sw * 4} ${sw * 3}"/>`));
      if (mp10) mp10.forEach(poly => g.push(`<polygon points="${P(poly[0].slice(0, -1))}" fill="#EDF1FA" stroke="#1C48A4" stroke-width="${sw}" stroke-dasharray="${sw * 5} ${sw * 3}"/>`));
      if (r.predio.torre) {
        const t = r.predio.torre;
        g.push(`<polygon points="${P(t.anel)}" fill="#1C48A4" fill-opacity="0.85" stroke="#163A85" stroke-width="${sw}"/>`);
        const tu = t.anel.map(uv), cu = tu.reduce((s, p) => s + p[0], 0) / tu.length, cv = tu.reduce((s, p) => s + p[1], 0) / tu.length;
        g.push(`<text x="${cu}" y="${-cv - 0.5 * fz}" text-anchor="middle" font-size="${1.8 * fz}" fill="#fff" font-weight="600">${n0(r.predio.andares)} andares</text><text x="${cu}" y="${-cv + 1.9 * fz}" text-anchor="middle" font-size="${1.45 * fz}" fill="#fff">${n1(t.largura)} × ${n1(t.profundidade)} m</text>`);
      }
    }
    // medidas e distâncias por lado
    r.lote.pts.forEach((p, i) => {
      const q = r.lote.pts[(i + 1) % r.lote.pts.length], a = uv(p), b = uv(q), Lc = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (Lc < 4 || r.lote.tipos[i] === "chanfro") return;
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, nx = -(b[1] - a[1]) / Lc, ny = (b[0] - a[0]) / Lc; // normal para dentro
      const d = r.distancias && r.distancias[i];
      const ang = Math.atan2(-(b[1] - a[1]), b[0] - a[0]) * 180 / Math.PI;
      const rot = ang > 90 || ang < -90 ? ang + 180 : ang;
      const ox = mx - nx * 1.5 * fz, oy = my - ny * 1.5 * fz;
      g.push(`<text transform="translate(${ox.toFixed(2)},${(-oy).toFixed(2)}) rotate(${rot.toFixed(1)})" text-anchor="middle" dominant-baseline="middle" font-size="${1.45 * fz}" fill="#1D1C1A">${n1(Lc)} m</text>`);
      if (d && r.permitido) {
        const ix = mx + nx * 1.8 * fz, iy = my + ny * 1.8 * fz;
        g.push(`<text transform="translate(${ix.toFixed(2)},${(-iy).toFixed(2)}) rotate(${rot.toFixed(1)})" text-anchor="middle" dominant-baseline="middle" font-size="${1.25 * fz}" fill="#1C48A4">${esc(M.NOME_TIPO[r.lote.tipos[i]].split(" ")[0].toLowerCase())} ${n1(d.terreo)} / ${n1(d.torre)} m</text>`);
      }
    });
    // escala de 10 m
    const ex = u0, ey = -(v1 + mg * 0.45);
    g.push(`<g><line x1="${ex}" x2="${ex + 10}" y1="${ey}" y2="${ey}" stroke="#1D1C1A" stroke-width="${sw * 1.4}"/><line x1="${ex}" x2="${ex}" y1="${ey - 0.5 * fz}" y2="${ey + 0.5 * fz}" stroke="#1D1C1A" stroke-width="${sw}"/><line x1="${ex + 10}" x2="${ex + 10}" y1="${ey - 0.5 * fz}" y2="${ey + 0.5 * fz}" stroke="#1D1C1A" stroke-width="${sw}"/><text x="${ex + 5}" y="${ey - 0.9 * fz}" text-anchor="middle" font-size="${1.3 * fz}" fill="#67655F">10 m</text></g>`);
    return `<svg viewBox="${vbx} ${vby} ${vbw} ${vbh}" ${paraImpressao ? 'width="100%" style="max-height:120mm"' : 'preserveAspectRatio="xMidYMid meet"'} role="img" aria-label="Planta do lote" font-family="IBM Plex Sans, Arial, sans-serif">${g.join("")}</svg>`;
  }
  function pintarPlanta() { if (UI.vista === "planta") $("#planta").innerHTML = r && r.lote ? plantaSVG(false) : ""; }

  // ------------------------------------------------------------ vista
  function mostrarMsg(html) { const m = $("#vmsg"); if (!html) { m.hidden = true; return; } m.innerHTML = html; m.hidden = false; }
  function mostrarVista() {
    $("#map").hidden = UI.vista !== "mapa"; $("#v3d").hidden = UI.vista !== "3d"; $("#planta").hidden = UI.vista !== "planta";
    $("#bDesenhar").style.display = UI.vista === "mapa" ? "" : "none";
    $("#fBusca").style.display = UI.vista === "mapa" ? "" : "none";
    $("#pmcChip").style.display = UI.vista === "mapa" ? "" : "none";
    if (UI.vista === "mapa" && map) setTimeout(() => map.invalidateSize(), 0);
    if (UI.vista !== "mapa" && desenho) cancelarDesenho();
  }
  function pintarVista() {
    seg($("#segVista"), [["mapa", "Mapa"], ["3d", "3D"], ["planta", "Planta"]], UI.vista, "vista");
    mostrarMsg(null);
    if (UI.vista === "mapa") pintarMapa();
    if (UI.vista === "3d") pintar3D();
    if (UI.vista === "planta") pintarPlanta();
    if (S.forma === "mapa" && !S.mapa && UI.vista !== "mapa") mostrarMsg("<b>Sem lote desenhado</b>Desenhe o lote no mapa ou use o retângulo na aba Lote.");
    const sw = (c, b) => `<span class="sw" style="background:${c};${b ? `border:1px ${b}` : ""}"></span>`;
    const leg = UI.vista === "mapa" ? [[sw("#fff", "solid #1D1C1A"), "Lote"], [sw("#1C48A4"), "Frente"], [sw("#EDF1FA", "dashed #1C48A4"), "Pode construir acima de 10 m"], [sw("rgba(28,72,164,.55)"), "Torre ilustrativa"]]
      : UI.vista === "3d" ? [[`<label class="chk" style="padding:0"><input type="checkbox" data-ui="camEnv" ${UI.camEnv ? "checked" : ""}><span>Envelope máximo</span></label>`, ""], [`<label class="chk" style="padding:0"><input type="checkbox" data-ui="camPred" ${UI.camPred ? "checked" : ""}><span>Prédio ilustrativo</span></label>`, ""]].concat(r && r.envelope && r.envelope.teto ? [[sw("#EB6D4E"), `Teto ${n1(r.envelope.teto)} m`]] : [])
        : [[sw("#fff", "dashed #99968E"), "Térreo (recuos)"], [sw("#EDF1FA", "dashed #1C48A4"), "Acima de 10 m"], [sw("#1C48A4"), "Torre ilustrativa"], ["", "<span style='color:var(--mut)'>Medidas: térreo / acima de 10 m</span>"]];
    $("#vleg").className = "vleg v-" + UI.vista;
    $("#vleg").innerHTML = leg.map(l => `<div class="lgi">${l[0]}${l[1] ? `<span>${l[1]}</span>` : ""}</div>`).join("");
  }

  // ------------------------------------------------------------ estudos salvos
  function lista() { const l = ls.get(CHAVE_LISTA); return Array.isArray(l) ? l : []; }
  function salvarNaLista() {
    const l = lista().filter(x => x && x.id !== S.id);
    const ok = r && !r.erro && r.permitido;
    l.unshift({ id: S.id, nome: S.nome, salvo: Date.now(), estado: JSON.parse(JSON.stringify(S)), resumo: { zona: S.zona, area: r && r.lote ? r.lote.area : null, uh: ok ? r.uh : null, manda: ok ? r.manda : null, regime: S.regime, cenario: S.cenario, vgv: ok ? r.dinheiro.vgv : null, terrenoMaxUH: ok ? r.dinheiro.terrenoMaxUH : null } });
    if (ls.set(CHAVE_LISTA, l)) aviso("Estudo salvo neste navegador."); else aviso("Não consegui salvar (armazenamento do navegador bloqueado ou cheio). Use Exportar.");
  }
  function abrirEstudo(estado) { S = sanear(estado); UI.tab = S.zona ? "resumo" : "lote"; enquadrou = false; fecharPainel(); pintarAbaInteira(); calcular(); }
  function baixar(nome, obj) {
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  const nomeArquivo = (s) => "estudo-" + (s || "terreno").normalize("NFD").replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-").toLowerCase().slice(0, 40) + ".json";
  function painelEstudos() {
    const l = lista();
    const linhas = l.map(x => {
      const z = x.resumo || {};
      return `<tr><td><b>${esc(x.nome)}</b><span class="src">${esc(z.zona || "sem zona")} · ${z.area ? n0(z.area) + " m²" : "—"} · ${new Date(x.salvo).toLocaleDateString("pt-BR")}</span></td><td class="r">${z.uh != null ? n0(z.uh) : "—"}<span class="src">${z.manda ? esc(MANDA[z.manda]) : ""}</span></td><td class="r">${z.terrenoMaxUH != null ? brl(z.terrenoMaxUH) : "—"}</td><td class="r" style="white-space:nowrap"><button class="btn sm" data-abrir="${esc(x.id)}">Abrir</button> <button class="iconbtn" data-dup="${esc(x.id)}" title="Duplicar" aria-label="Duplicar">${icon(ICON.copia)}</button> <button class="iconbtn" data-exp="${esc(x.id)}" title="Exportar" aria-label="Exportar">${icon(ICON.baixar)}</button> <button class="iconbtn" data-del="${esc(x.id)}" title="Excluir" aria-label="Excluir">${icon(ICON.lixo)}</button></td></tr>`;
    }).join("");
    abrirPainel("Estudos", `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px"><button class="btn pri sm" data-act="salvar">Salvar o atual</button><button class="btn sm" data-act="novo">Novo estudo</button><button class="btn sm" data-act="exemplo">Abrir o exemplo</button><span style="flex:1"></span><button class="btn sm" data-act="exportarTodos">${icon(ICON.baixar)}Exportar todos</button><button class="btn sm" data-act="importar">${icon(ICON.subir)}Importar</button></div>` +
      (l.length ? `<div class="tbox"><table class="t"><thead><tr><th>Estudo</th><th class="r">Aptos</th><th class="r">Terreno/apto</th><th></th></tr></thead><tbody>${linhas}</tbody></table></div>` : `<div class="vazio">Nenhum estudo salvo neste navegador ainda. Use <b>Salvar</b> no topo do estudo.</div>`) +
      `<p class="note">Os estudos ficam só neste navegador (localStorage). Limpar os dados do site apaga tudo: exporte o JSON para guardar. O JSON tem dados do lote; não suba para o GitHub.</p>`);
  }
  function importar(texto) {
    let d; try { d = JSON.parse(texto); } catch (e) { aviso("Arquivo inválido: não é JSON."); return; }
    const itens = Array.isArray(d && d.estudos) ? d.estudos : (d && d.estado ? [d] : [{ estado: d }]);
    const l = lista(); let n = 0;
    itens.slice(0, 500).forEach(it => {
      const est = sanear(it && it.estado ? it.estado : it);
      if (!est) return;
      const i = l.findIndex(x => x.id === est.id); if (i >= 0) l.splice(i, 1);
      l.unshift({ id: est.id, nome: est.nome, salvo: Date.now(), estado: est, resumo: Object.assign({ zona: est.zona }, (it && it.resumo) || {}) }); n++;
    });
    ls.set(CHAVE_LISTA, l);
    aviso(`${n} estudo${n === 1 ? "" : "s"} importado${n === 1 ? "" : "s"}.`);
    painelEstudos();
  }
  function abrirPainel(t, html) { $("#painelT").textContent = t; $("#painelB").innerHTML = html; $("#painel").classList.add("on"); }
  function fecharPainel() { $("#painel").classList.remove("on"); }
  let tAviso = null;
  function aviso(txt) {
    let el = $("#aviso");
    if (!el) { el = document.createElement("div"); el.id = "aviso"; el.setAttribute("role", "status"); el.style.cssText = "position:fixed;left:50%;bottom:20px;transform:translateX(-50%);background:#1D1C1A;color:#fff;padding:8px 14px;border-radius:4px;font-size:12.5px;z-index:3000;max-width:calc(100% - 32px);box-shadow:0 4px 14px rgba(0,0,0,.2)"; document.body.appendChild(el); }
    el.textContent = txt; el.hidden = false; clearTimeout(tAviso); tAviso = setTimeout(() => { el.hidden = true; }, 3200);
  }
  function ajuda() {
    abrirPainel("Como usar", `<p><b>1. Lote.</b> Digite frente e profundidade (retângulo) ou desenhe o lote no mapa, tocando nos cantos a partir dos dois da frente. Marque esquina e rua nos fundos.</p>
    <p><b>2. Zona.</b> Escolha a zona e o CA básico da <b>Ficha Informativa</b> ou do Zoneamento On-Line. Aberto pelo <b>abrir_terrenos.bat</b>, basta tocar num lote do mapa: a zona, o código e o desenho vêm do Zoneamento On-Line (só de internet no Brasil).</p>
    <p><b>3. Resultado.</b> O número grande é o máximo de apartamentos. "Quem manda" mostra os limites: CA, densidade, altura e recuos, vagas e a sua planta-tipo. Toque num limite para ver a conta e o artigo da lei.</p>
    <p><b>4. Regime e lei.</b> No topo da gaveta troque o regime (Mercado, EHIS, Cohab B, Cohab A, EHMP) e o cenário (lei vigente ou PLC 98/2026, que ainda não é lei).</p>
    <p><b>5. Premissas.</b> Área do apartamento, aptos por andar, subsolos, preço e custo. O ponto laranja avisa o que está fora do padrão.</p>
    <p><b>6. Guardar.</b> Salvar guarda neste navegador. Em Estudos você exporta o JSON. PDF imprime o relatório.</p>
    <p class="note">Ferramenta interna de estudo. Os números saem das regras escritas em código, com a fonte de cada uma. Leituras da lei ainda em dúvida aparecem como lacunas em Conferir. Não substitui a análise da Prefeitura nem o projeto do arquiteto.</p>
    <p class="note">${esc(R.versao)}</p>`);
  }

  // ------------------------------------------------------------ impressão
  function imprimir() {
    if (!r || r.erro) { aviso("Complete o lote antes de imprimir."); return; }
    const ok = r.permitido;
    const lin = (a, b) => `<tr><td>${a}</td><td class="r">${b}</td></tr>`;
    const tb = (rows) => `<table class="t">${rows.join("")}</table>`;
    let h = `<div style="display:flex;align-items:center;gap:12px;border-bottom:2px solid var(--brand);padding:6px 0 8px"><b style="font-size:16px;color:var(--brand)">AGEO</b><span style="font-size:15px;font-weight:600">${esc(S.nome)}</span><span style="margin-left:auto;color:var(--mut)">${new Date().toLocaleDateString("pt-BR")}</span></div>`;
    h += `<div class="pg"><h2>Terreno</h2>${tb([lin("Zona", `${esc(S.zona)} (${esc(FONTE_ZONA[S.fonteZona])})`), lin("Área", n0(r.lote.area) + " m²"), lin("Testada", n1(r.lote.testada) + " m"), lin("Esquina", r.lote.esquina ? "sim" : "não"), lin("Regime / lei", `${esc(R.regimes[S.regime].nome)} · ${S.cenario === "plc98" ? "PLC 98/2026 (cenário)" : "lei vigente"}`)])}</div>`;
    if (!ok) { h += `<div class="pg"><h2>Resultado</h2><p>Prédio não permitido: ${esc(r.motivo)}</p></div>`; }
    else {
      h += `<div class="pg"><h2>Resultado: ${n0(r.uh)} apartamentos, limitado por ${esc(MANDA[r.manda])}</h2>${tb(r.limites.map(l => lin(`${esc(l.nome)}<div style="font-family:var(--mono);font-size:10px;white-space:pre-wrap;color:var(--mut)">${esc(l.conta)}</div><div class="src">${esc(fonteTx(l.fonte))}</div>`, isFinite(l.uh) ? n0(l.uh) : "livre")))}</div>`;
      h += `<div class="pg"><h2>Planta</h2>${plantaSVG(true)}</div>`;
      h += `<div class="pg"><h2>Parâmetros legais</h2>${tb(r.parametros.map(p => lin(`${esc(p.nome)}<span class="src">${esc(fonteTx(p.fonte))}</span>`, esc(p.valor))))}</div>`;
      h += `<div class="pg"><h2>Produto e áreas</h2>${tb([lin("Andares", `${n0(r.predio.andares)} (${n1(r.predio.altura)} m)`), lin("Área privativa", n0(r.areas.privTotal) + " m²"), lin("Computável", n0(r.areas.compUsado) + " m²"), lin("Construída total", n0(r.areas.construida) + " m²"), lin("Vagas exigidas / que cabem", `${n0(r.vagas.exigidas)} / ${n0(r.vagas.cabem)}`)])}</div>`;
      const D = r.dinheiro;
      h += `<div class="pg"><h2>Dinheiro (premissas ilustrativas)</h2>${tb([lin("VGV", brlC(D.vgv)), lin("Obra", brlC(D.obra)), lin("Outorga", r.outorga.isento ? "isento" : brlC(D.outorga)), lin("Contribuição social", r.cs.isento ? "isento" : r.cs.eiv ? "EIV" : brlC(D.cs)), lin("Lucro" + (D.semTerreno ? " antes do terreno" : ""), brlC(D.lucro)), lin("Margem", pct(D.margem)), lin(`Terreno: até (margem ${pct(valor("economia.margemAlvo"), 0)})`, brlC(D.terrenoMax))])}</div>`;
    }
    h += `<div class="pg"><h2>Conferência</h2>${tb((r.verificacoes || []).map(v => lin(`${esc(v.texto)}<span class="src">${esc(fonteTx(v.fonte))}</span>`, esc(STATUS[v.status] || ""))))}</div>`;
    if (r.lacunas.length) h += `<div class="pg"><h2>Lacunas</h2>${r.lacunas.map(k => `<p><b>${esc(k)}</b> ${esc(R.lacunas[k] || "")}</p>`).join("")}</div>`;
    h += `<p class="note">${esc(R.versao)} Estudo interno; não substitui a análise da Prefeitura.</p>`;
    $("#print").innerHTML = h;
    window.print();
  }

  // ------------------------------------------------------------ eventos
  function lerNumero(el) { const v = el.value.trim().replace(",", "."); if (v === "") return null; const n = parseFloat(v); return isFinite(n) ? n : null; }
  function aplicarCampo(el, final) {
    const k = el.dataset.k;
    if (!k) return;
    if (el.type === "checkbox") { setP(S, k, el.checked); }
    else if (k === "zona") { S.zona = el.value; if (S.fonteZona === "exemplo") S.fonteZona = "nao"; pintarAbaInteira(); }
    else if (k === "fonteZona" || k === "codigo" || k === "endereco" || k === "notas") { S[k] = k === "codigo" ? el.value.replace(/\D/g, "").slice(0, 14) : el.value; if (k !== "notas") pintarTopo(); }
    else if (k === "economia.fpAPG") { const v = el.value; if (v === "") delete S.economia.fpAPG; else S.economia.fpAPG = +v; }
    else if (el.type === "number" || el.type === "range") {
      const e = +(el.dataset.esc || 1);
      let v = lerNumero(el);
      if (v != null) v = v / e;
      if (/^(programa|economia)\./.test(k) || k === "opcoes.pePiso") { if (v == null) setP(S, k, undefined); else setP(S, k, v); }
      else if (k === "opcoes.tetoViracopos" || k === "areaMatricula") setP(S, k, v != null && v > 0 ? v : null);
      else if (v != null) setP(S, k, v);
      else if (!final) return;
    }
    if (k === "programa.subsolos" && el.type === "range") { const b = el.parentElement.querySelector("b"); if (b) b.textContent = el.value; }
    if (/^(programa|economia|opcoes\.pePiso)/.test(k) && final) { pintarAbas(); }
    if (k === "notas") { salvarAtual(); return; }
    if (k === "codigo") { TABF.lote.out(); salvarAtual(); return; }
    if (k === "endereco" || k === "fonteZona") { salvarAtual(); return; }
    agendar(final ? 0 : 160);
  }
  document.addEventListener("input", e => {
    const el = e.target;
    if (el.id === "nome") { S.nome = el.value.slice(0, 120) || "Estudo sem nome"; salvarAtual(); return; }
    if (el.dataset.k && el.type !== "checkbox" && el.tagName !== "SELECT") aplicarCampo(el, false);
  });
  document.addEventListener("change", e => {
    const el = e.target;
    if (el.dataset.k) {
      aplicarCampo(el, true);
      // repinta os controles (pontos de "fora do padrão") sem perder o campo que recebeu o foco
      if (el.type === "number" && /^(programa|economia|opcoes\.pePiso)/.test(el.dataset.k) && UI.tab !== "lote") setTimeout(() => { const a = document.activeElement, k = a && a.dataset ? a.dataset.k : null; pintarAbaInteira(); if (k) { const f = $(`[data-k="${k}"]`); if (f) f.focus(); } }, 0);
      return;
    }
    if (el.dataset.lado != null) { const g = geometria(S); const t = g.tipos.slice(); t[+el.dataset.lado] = el.value; S.mapa.tipos = t; calcular(); return; }
    if (el.dataset.ui) { UI[el.dataset.ui] = el.checked; if (el.dataset.ui === "cmpCen") calcular(); else pintarVista(); return; }
    if (el.dataset.conf != null) { if (el.checked) S.conferidos[el.dataset.conf] = true; else delete S.conferidos[el.dataset.conf]; salvarAtual(); pintarSaida(); return; }
    if (el.id === "fImport" && el.files && el.files[0]) { const f = el.files[0]; if (f.size > 5e6) { aviso("Arquivo grande demais."); return; } f.text().then(importar); el.value = ""; }
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") { if (desenho) cancelarDesenho(); else fecharPainel(); }
    if ((e.key === "Enter" || e.key === " ") && e.target.dataset && e.target.dataset.lim) { e.preventDefault(); e.target.click(); }
  });
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-act],[data-tab],[data-reg],[data-cen],[data-vista],[data-lim],[data-forma],[data-esq],[data-corte],[data-reset],[data-abrir],[data-dup],[data-exp],[data-del]");
    if (!b) { if (e.target.id === "painel") fecharPainel(); return; }
    const d = b.dataset;
    if (d.tab) { UI.tab = d.tab; fecharPainel(); pintarAbaInteira(); pintarAbas(); if (d.tab === "resumo" && !cmp) calcular(); $("#dbody").scrollTop = 0; return; }
    if (d.reg) { S.regime = d.reg; UI.limSel = null; if (UI.tab === "premissas" || UI.tab === "vagas") pintarAbaInteira(); calcular(); return; }
    if (d.cen) { S.cenario = d.cen; calcular(); return; }
    if (d.vista) { UI.vista = d.vista; mostrarVista(); pintarVista(); return; }
    if (d.lim) { UI.limSel = d.lim; pintarSaida(); return; }
    if (d.forma) { if (d.forma === "mapa" && !S.mapa) { S.forma = "mapa"; pintarAbaInteira(); iniciarDesenho(); calcular(); return; } S.forma = d.forma; enquadrou = false; pintarAbaInteira(); calcular(); return; }
    if (d.esq) { S.ret.esquina = d.esq; pintarAbaInteira(); calcular(); return; }
    if (d.corte) { UI.corte = d.corte; pintarSaida(); return; }
    if (d.reset) { setP(S, d.reset, undefined); pintarAbaInteira(); pintarAbas(); calcular(); return; }
    if (d.abrir) { const x = lista().find(y => y.id === d.abrir); if (x) abrirEstudo(x.estado); return; }
    if (d.dup) { const x = lista().find(y => y.id === d.dup); if (x) { const c = sanear(x.estado); c.id = uid(); c.nome = c.nome + " (cópia)"; const l = lista(); l.unshift({ id: c.id, nome: c.nome, salvo: Date.now(), estado: c, resumo: x.resumo }); ls.set(CHAVE_LISTA, l); painelEstudos(); } return; }
    if (d.exp) { const x = lista().find(y => y.id === d.exp); if (x) baixar(nomeArquivo(x.nome), { formato: "ageo-terrenos", versao: 1, estudos: [x] }); return; }
    if (d.del) { const x = lista().find(y => y.id === d.del); if (x && confirm(`Excluir "${x.nome}" deste navegador?`)) { ls.set(CHAVE_LISTA, lista().filter(y => y.id !== d.del)); painelEstudos(); } return; }
    switch (d.act) {
      case "salvar": salvarNaLista(); if ($("#painel").classList.contains("on")) painelEstudos(); break;
      case "novo": {
        const salvo = lista().some(x => x.id === S.id);
        if (!salvo && !confirm("O estudo atual não está na lista de estudos salvos. Começar um novo mesmo assim?")) break;
        const c = map ? map.getCenter() : null;
        S = novoEstado(false); if (c) S.ret.centro = [c.lat, c.lng];
        UI.tab = "lote"; enquadrou = false; fecharPainel(); pintarAbaInteira(); calcular(); break;
      }
      case "exemplo": S = novoEstado(true); UI.tab = "resumo"; enquadrou = false; fecharPainel(); pintarAbaInteira(); calcular(); break;
      case "estudo": fecharPainel(); break;
      case "estudos": painelEstudos(); break;
      case "imprimir": imprimir(); break;
      case "ajuda": ajuda(); break;
      case "fechar": fecharPainel(); break;
      case "exportarTodos": baixar("estudos-ageo-terrenos.json", { formato: "ageo-terrenos", versao: 1, estudos: lista() }); break;
      case "importar": $("#fImport").click(); break;
      case "desenhar": iniciarDesenho(); break;
      case "desfazer": if (desenho) { desenho.ll.pop(); pintarDesenho(); } break;
      case "cancelarDesenho": cancelarDesenho(); if (S.forma === "mapa" && !S.mapa) { S.forma = "ret"; pintarAbaInteira(); calcular(); } break;
      case "fecharDesenho": fecharDesenho(); break;
      case "reclassificar": if (S.mapa) { S.mapa.tipos = M.classificar(geometria(Object.assign({}, S, { mapa: { ll: S.mapa.ll, tipos: null } })).pts); calcular(); } break;
      case "centralizar": if (map) { const c = map.getCenter(); S.ret.centro = [c.lat, c.lng]; calcular(); } break;
      case "aqui":
        if (!navigator.geolocation) { aviso("Este navegador não dá a localização."); break; }
        navigator.geolocation.getCurrentPosition(p => { UI.vista = "mapa"; mostrarVista(); pintarVista(); map && map.setView([p.coords.latitude, p.coords.longitude], 19); }, () => aviso("Não consegui a localização."), { enableHighAccuracy: true, timeout: 10000 });
        break;
      case "premissasPadrao": S.programa = {}; S.economia = {}; delete S.opcoes.pePiso; pintarAbaInteira(); pintarAbas(); calcular(); break;
    }
  });
  // busca de endereço ou coordenada
  $("#fBusca").addEventListener("submit", async e => {
    e.preventDefault();
    const q = $("#busca").value.trim(); if (!q || !map) return;
    const m = q.match(/^\s*(-?\d{1,2}[.,]\d+)\s*[,; ]\s*(-?\d{1,3}[.,]\d+)\s*$/);
    if (m) { map.setView([+m[1].replace(",", "."), +m[2].replace(",", ".")], 19); return; }
    if (/^\d{12}$/.test(q.replace(/\D/g, "")) && q.replace(/[\d.\-\s]/g, "") === "") {
      const cod = q.replace(/\D/g, "");
      if (PMC.on) {
        try {
          const d = await pmc("codigo", { cod });
          const lat = parseFloat(txt(d && d.latitude).replace(",", ".")), lng = parseFloat(txt(d && d.longitude).replace(",", "."));
          if (isFinite(lat) && isFinite(lng) && lat > -24 && lat < -22 && lng > -48 && lng < -46) {
            map.setView([lat, lng], 19); consultarLotePMC(L.latLng(lat, lng)); return;
          }
          aviso(txt(d && d.erro) ? "Prefeitura: " + txt(d.erro) : "A Prefeitura não achou este código.");
        } catch (err) { aviso("A Prefeitura não respondeu: " + err.message); }
        return;
      }
      S.codigo = cod; UI.tab = "lote"; pintarAbaInteira(); pintarTopo(); salvarAtual(); aviso("Código cartográfico guardado na aba Lote."); return;
    }
    // Nominatim primeiro; se falhar (ele pode recusar páginas abertas do computador), Photon. Os dois usam dados do OpenStreetMap.
    const nominatim = async () => {
      const u = "https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=br&viewbox=-47.30,-22.65,-46.80,-23.10&bounded=1&q=" + encodeURIComponent(q + ", Campinas, SP");
      const res = await fetch(u, { headers: { "Accept-Language": "pt-BR" } }); if (!res.ok) throw new Error(res.status);
      const j = await res.json(); return j.length ? [+j[0].lat, +j[0].lon] : null;
    };
    const photon = async () => {
      const u = "https://photon.komoot.io/api/?limit=1&bbox=-47.30,-23.10,-46.80,-22.65&q=" + encodeURIComponent(q + ", Campinas");
      const res = await fetch(u); if (!res.ok) throw new Error(res.status);
      const j = await res.json(); const f = j.features && j.features[0];
      return f ? [+f.geometry.coordinates[1], +f.geometry.coordinates[0]] : null;
    };
    let pos = null, respondeu = false;
    for (const busca of [nominatim, photon]) {
      try { pos = await busca(); respondeu = true; if (pos) break; } catch (err) { /* tenta o próximo */ }
    }
    if (!respondeu) { aviso("A busca de endereço não respondeu. Navegue no mapa ou digite a coordenada (ex.: -22.90, -47.06)."); return; }
    if (!pos || !isFinite(pos[0]) || !isFinite(pos[1])) { aviso("Endereço não encontrado em Campinas."); return; }
    map.setView(pos, 19);
    if (!S.endereco) { S.endereco = q; salvarAtual(); }
    if (S.forma === "ret") aviso("Achei. Para mover o lote para cá, use \"Trazer para o centro do mapa\" na aba Lote.");
  });

  // ------------------------------------------------------------ início
  try { iniciarMapa(); } catch (e) { console.warn(e); }
  if (!map) mostrarMsg("<b>Mapa indisponível</b>Use a planta ou o 3D.");
  mostrarVista();
  pintarAbaInteira();
  calcular();
  ligarPMC();
  window.addEventListener("resize", () => { if (map) map.invalidateSize(); });
  // para testes no navegador
  window.__estudo = { get estado() { return S; }, get resultado() { return r; }, get mapa() { return map; }, calcular };
})();
