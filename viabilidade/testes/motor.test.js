// Testes do motor (T1: fórmulas à mão; T5: casos-limite). Rodar: node --test viabilidade/testes/
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const M = require("../web/motor.js");
const R = require("../web/regras.js");

const perto = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= (tol == null ? 1e-6 : tol), `${msg || ""} esperado ${b}, veio ${a}`);
const lim = (r, id) => r.limites.find(l => l.id === id).uh;
const ZM2 = (extra) => Object.assign({}, M.retangulo(30, 50), { zona: "ZM2" }, extra || {});

test("T1 · fórmulas do Código de Obras (tabela da reanálise, §2.1)", () => {
  perto(M.faixaA(8), 3); perto(M.faixaA(14), 3); perto(M.faixaA(15), 3.35); perto(M.faixaA(17), 4.05); perto(M.faixaA(20), 5.1);
  perto(M.espacoI(8), 3); perto(M.espacoI(10), 4.4); perto(M.espacoI(12), 5.8); perto(M.espacoI(14), 7.2); perto(M.espacoI(17), 9.3); perto(M.espacoI(20), 11.4);
});

test("T1 · afastamentos da LC 208 crescem acima de 37 m e 58 m", () => {
  const ctx = { zona: R.zonas.ZM4, reg: R.regimes.mercado, op: Object.assign({}, M.PADRAO_OP, { faixaA: false }), esquina: false };
  // andar 14 (h = 40,32 m) num prédio de 14 andares: 3 + (40,32 − 37)/2,6 × 0,35
  perto(M.distLado("divisa_lateral", 14, 14 * 2.88, ctx), 3.45, 0.006, "lateral 14 andares");
  perto(M.distLado("divisa_lateral", 3, 14 * 2.88, ctx), 0, 1e-9, "embasamento até 10 m");
  perto(M.distLado("divisa_fundo", 12, 12 * 2.88, ctx), 6, 1e-9, "fundo até 58 m");
  perto(M.distLado("frente", 30, 30 * 2.88, ctx), 5, 1e-9, "frente até 100 m");
});

test("T1 · lote 30 × 50 em ZM2, mercado: CA manda com 61 aptos (reanálise, §2.2)", () => {
  const r = M.analisar(ZM2());
  assert.equal(r.permitido, true);
  perto(r.lote.area, 1500);
  assert.equal(lim(r, "ca"), 61);        // 3.000 ÷ (45 × 1,08) = 61,7
  assert.equal(lim(r, "dens"), 66);      // 440 × 0,15
  assert.equal(r.uh, 61);
  assert.equal(r.manda, "ca");
  // envelope: 30 × 45 até 10 m; 24 × 39 acima (3 m laterais, 6 m fundo)
  const env = r.envelope.andares;
  perto(env[1].area, 1350, 0.5, "andar 2"); perto(env[3].area, 936, 0.5, "andar 4"); perto(env[11].area, 936, 0.5, "andar 12");
  assert.equal(r.envelope.n, 12);        // 37 m ÷ 2,88
});

test("T1 · apartamento de 38 m²: a densidade passa a mandar (66)", () => {
  const r = M.analisar(ZM2({ programa: { areaPriv: 38 } }));
  assert.equal(lim(r, "ca"), 73);
  assert.equal(r.uh, 66);
  assert.equal(r.manda, "dens");
});

test("T1 · PLC 98: densidade da ZM2 vai a 600 (90 aptos)", () => {
  const r = M.analisar(ZM2({ cenario: "plc98", programa: { areaPriv: 38 } }));
  assert.equal(lim(r, "dens"), 90);
  assert.equal(r.manda, "vagas");        // com 1 subsolo, as vagas mandam antes do CA (73)
  const r2 = M.analisar(ZM2({ cenario: "plc98", programa: { areaPriv: 38, subsolos: 2 } }));
  assert.equal(r2.uh, 73);
  assert.equal(r2.manda, "ca");
});

test("T1 · Cohab B: CA 3, 1.500 UH/ha, torre de 24 × 42 desde o térreo (C1)", () => {
  const r = M.analisar(ZM2({ regime: "cohabB" }));
  assert.equal(lim(r, "ca"), 92);        // 4.500 ÷ 48,6
  assert.equal(lim(r, "dens"), 225);
  perto(r.envelope.andares[0].area, 24 * 42, 0.5);
  assert.ok(r.lacunas.includes("C1") && r.lacunas.includes("C2") && r.lacunas.includes("C4"));
  assert.equal(r.contrapartida, Math.ceil(r.uh * 0.02));
});

test("T1 · outorga: lei vigente × PLC 98 (Campo Grande e Taquaral)", () => {
  const base = { economia: { vmt: 500 } };
  const v = M.analisar(ZM2(base));
  const exc = v.outorga.excessoM2;
  perto(exc, 61 * 45 * 1.08 - 1500, 1e-6);
  perto(v.outorga.valor, exc * 500 * 1 * 0.40, 1e-6, "vigente");
  const cg = M.analisar(ZM2({ cenario: "plc98", economia: { vmt: 500, fpAPG: 0.05 } }));
  perto(cg.outorga.valor, exc * 500 * (0.05 + 0.05), 1e-6, "Campo Grande");
  const tq = M.analisar(ZM2({ cenario: "plc98", economia: { vmt: 500, fpAPG: 0.10 } }));
  perto(tq.outorga.valor, exc * 500 * (0.10 + 0.05), 1e-6, "Taquaral");
  // exemplo da reanálise: do CA 1 ao CA 2 em 1.500 m² → R$ 300 mil hoje, R$ 75 mil no PLC 98 (Campo Grande)
  perto(1500 * 500 * 0.40, 300000); perto(1500 * 500 * 0.10, 75000);
  // EHIS-Cohab A é isento
  assert.equal(M.analisar(ZM2({ regime: "cohabA" })).outorga.valor, 0);
});

test("T1 · PLC 98: lote com CA básico 2 na Ficha perde o benefício", () => {
  const r = M.analisar(ZM2({ cenario: "plc98", opcoes: { caBas: 2 } }));
  assert.equal(r.outorga.caBas, 1);
  assert.ok(r.alertas.some(a => /baixa o CA básico/.test(a.texto)));
  const v = M.analisar(ZM2({ opcoes: { caBas: 2 } }));
  assert.equal(v.outorga.excessoM2, Math.max(0, 61 * 45 * 1.08 - 3000));
});

test("T1 · contribuição social: 0,5% até 50, 0,8% de 51 a 200, EIV acima de 200", () => {
  const a = M.analisar(Object.assign(M.retangulo(25, 45), { zona: "ZM2", programa: { aptosPorAndar: 0 } }));
  assert.ok(a.uh <= 50, `uh ${a.uh}`); assert.equal(a.cs.aliq, 0.005);
  const b = M.analisar(ZM2());
  assert.equal(b.cs.aliq, 0.008);
  perto(b.cs.valor, b.areas.construida * (b.predio.andares <= 8 ? 2100 : 2200) * 0.008, 1e-6);
  const c = M.analisar(Object.assign(M.retangulo(60, 100), { zona: "ZM4", programa: { aptosPorAndar: 0, subsolos: 3 } }));
  assert.ok(c.uh > 200, `uh ${c.uh}`); assert.equal(c.cs.eiv, true); assert.equal(c.cs.valor, 0);
  assert.equal(M.analisar(ZM2({ regime: "cohabA" })).cs.valor, 0);
});

test("T1 · vagas: 1 por apto + rotativa 1 a cada 20", () => {
  const r = M.analisar(ZM2({ programa: { subsolos: 0 } }));
  const v = r.vagas;
  assert.equal(r.manda, "vagas");
  assert.ok(r.uh + Math.ceil(r.uh / 20) <= v.cabem);
  assert.ok((r.uh + 1) + Math.ceil((r.uh + 1) / 20) > v.cabem);
  assert.ok(r.alertas.some(a => /Com 1 subsolo, cabem/.test(a.texto)));
});

test("T5 · esquina 40 × 40: chanfro de 3,50 m, rua lateral 2 m, fundo vira lateral", () => {
  const r = M.analisar(Object.assign(M.retangulo(40, 40, { esquina: "direita" }), { zona: "ZM2" }));
  assert.equal(r.lote.chanfros, 1);
  const t = 3.5 / (2 * Math.sin(Math.PI / 4));
  perto(r.lote.area, 1600 - t * t / 2, 1e-6);
  const d = Object.fromEntries(r.distancias.map(x => [x.tipo, x]));
  assert.equal(d.rua_lateral.terreo, 2);
  assert.equal(d.divisa_fundo.torre, 3);
  assert.equal(r.lote.esquina, true);
});

test("T5 · lote estreito 16 × 60 (960 m²): fora da área mínima, a não ser que seja antigo", () => {
  const novo = M.analisar(Object.assign(M.retangulo(16, 60), { zona: "ZM2" }));
  assert.ok(novo.verificacoes.some(v => v.status === "ajustar" && /Área do lote/.test(v.texto)));
  const antigo = M.analisar(Object.assign(M.retangulo(16, 60), { zona: "ZM2", opcoes: { loteAntigo: true } }));
  assert.ok(!antigo.verificacoes.some(v => v.status === "ajustar"));
  assert.ok(antigo.uh > 0);
});

test("T5 · lote irregular e lote desenhado no sentido horário dão o mesmo resultado", () => {
  const pts = [[0, 0], [35, 0], [42, 48], [-5, 40]], tipos = ["frente", "divisa_lateral", "divisa_fundo", "divisa_lateral"];
  const a = M.analisar({ pts, tipos, zona: "ZM2" });
  const ptsH = pts.slice().reverse(); // horário: lado k vai de ptsH[k] a ptsH[k+1]
  const tiposH = ptsH.map((_, k) => tipos[(pts.length - 2 - k + pts.length) % pts.length]);
  const b = M.analisar({ pts: ptsH, tipos: tiposH, zona: "ZM2" });
  perto(a.lote.area, b.lote.area, 1e-6);
  perto(a.lote.testada, 35, 1e-6); perto(b.lote.testada, 35, 1e-6);
  assert.equal(a.uh, b.uh);
});

test("T5 · gleba de 6.000 m²: redutor 0,6 no CA e na densidade", () => {
  const r = M.analisar(Object.assign(M.retangulo(60, 100), { zona: "ZM2", opcoes: { gleba: true } }));
  assert.equal(lim(r, "ca"), Math.floor(2 * 6000 * 0.6 / 48.6 + 1e-9));
  assert.equal(lim(r, "dens"), Math.floor(440 * 0.6 * 0.6 + 1e-9));
});

test("T5 · zonas sem prédio e zonas especiais", () => {
  const zr = M.analisar(Object.assign(M.retangulo(30, 50), { zona: "ZR" }));
  assert.equal(zr.permitido, false);
  const zc4 = M.analisar(Object.assign(M.retangulo(30, 50), { zona: "ZC4" }));
  assert.equal(lim(zc4, "vagas"), Infinity);
  assert.equal(zc4.vagas.exigidas, 0);
  const apa = M.analisar(Object.assign(M.retangulo(30, 50), { zona: "APA" }));
  assert.ok(apa.predio.andares <= 2);
  assert.equal(apa.vagas.subsolos, 0);
  for (const z of R.ordemZonas) {
    const x = M.analisar(Object.assign(M.retangulo(30, 50), { zona: z }));
    assert.ok(!x.erro, `${z}: ${x.erro}`);
  }
});

test("T5 · todos os regimes nos dois cenários, sem erro e com resultado coerente", () => {
  for (const cenario of ["vigente", "plc98"]) {
    const rs = M.comparar(ZM2({ cenario }));
    assert.equal(rs.length, 5);
    for (const { r } of rs) {
      assert.ok(!r.erro);
      assert.ok(r.uh > 0);
      assert.equal(r.uh, Math.min(...r.limites.map(l => l.uh)));
      assert.ok(r.predio.altura <= 37 + 1e-9);
      assert.ok(r.predio.andares >= 2);
    }
  }
});

test("Planta-tipo é premissa: com mais aptos por andar o Cohab B chega ao CA", () => {
  const r8 = M.analisar(ZM2({ regime: "cohabB" }));
  assert.equal(r8.manda, "planta");
  assert.ok(r8.alertas.some(a => /aptos por andar, cabem/.test(a.texto)));
  const r9 = M.analisar(ZM2({ regime: "cohabB", programa: { aptosPorAndar: 9 } }));
  assert.equal(r9.uh, 92);
  assert.equal(r9.manda, "ca");
});

test("Espaço I: com torre colada nos 3 m laterais, quarto e sala nas laterais só até o 8º andar", () => {
  const r = M.analisar(ZM2({ regime: "cohabB" }));
  const lat = r.espacoI.filter(f => f.tipo === "divisa_lateral");
  assert.ok(lat.length === 2);
  lat.forEach(f => assert.equal(f.ateAndar, 8));
});

// ---- Lote do cadastro (lotes clicáveis): lados pela vizinhança, curva de esquina, área da matrícula
// Lote em V entre duas ruas com a esquina em curva, reconstruído de um caso real (frente de 12,1 m).
const LOTE_V = [[22.01, 5.88], [29.07, 15.71], [10.45, 28.65], [0, 15.64], [6.3, 2.49], [9.97, 0.14], [14.33, 0], [18.48, 2.08]];
const FORA_V = ["rua", "lote", "lote", "rua", "rua", "rua", "rua", "rua"];

test("Vizinhança: lote em V, a curva da esquina é rua lateral e a frente é o lado curto", () => {
  const t = M.tiposPorVizinhos(LOTE_V, FORA_V);
  assert.deepEqual(t, ["frente", "divisa_lateral", "divisa_fundo", "rua_lateral", "rua_lateral", "rua_lateral", "rua_lateral", "rua_lateral"]);
});

test("Vizinhança: meio de quadra, esquina, três ruas e rua nos fundos", () => {
  const ret = [[0, 0], [15, 0], [15, 40], [0, 40]];
  assert.deepEqual(M.tiposPorVizinhos(ret, ["rua", "lote", "lote", "lote"]), ["frente", "divisa_lateral", "divisa_fundo", "divisa_lateral"]);
  // esquina: frente é o lado curto que tem divisa oposta
  assert.deepEqual(M.tiposPorVizinhos(ret, ["rua", "lote", "lote", "rua"]), ["frente", "divisa_lateral", "divisa_fundo", "rua_lateral"]);
  // ruas na frente e nos fundos, separadas por divisas
  assert.deepEqual(M.tiposPorVizinhos(ret, ["rua", "lote", "rua", "lote"]), ["frente", "divisa_lateral", "rua_fundo", "divisa_lateral"]);
  // três ruas e uma divisa: a frente é a rua oposta à divisa; as outras duas são laterais
  assert.deepEqual(M.tiposPorVizinhos(ret, ["rua", "rua", "rua", "lote"]), ["rua_lateral", "frente", "rua_lateral", "divisa_fundo"]);
  // quadra inteira: a rua de trás vem depois de uma lateral, então é rua de fundo
  assert.deepEqual(M.tiposPorVizinhos(ret, ["rua", "rua", "rua", "rua"]), ["frente", "rua_lateral", "rua_fundo", "rua_lateral"]);
  assert.equal(M.tiposPorVizinhos(ret, ["lote", "lote", "lote", "lote"]), null);
});

test("Curva do cadastro: sem chanfro a mais, recuo de rua na curva e torre retangular", () => {
  const tipos = M.tiposPorVizinhos(LOTE_V, FORA_V);
  const r = M.analisar({ pts: LOTE_V, tipos, zona: "ZM2", programa: { subsolos: 2 } });
  assert.equal(r.lote.chanfros, 0);
  perto(r.lote.area, 488, 3, "área do desenho");
  assert.equal(lim(r, "ca"), 20);
  const t = r.predio.torre;
  assert.equal(t.anel.length, 4, "torre com 4 cantos");
  t.anel.forEach((p, i) => {
    const a = t.anel[(i + 3) % 4], b = t.anel[(i + 1) % 4], u = [a[0] - p[0], a[1] - p[1]], v = [b[0] - p[0], b[1] - p[1]];
    perto(u[0] * v[0] + u[1] * v[1], 0, 1e-6, "canto reto");
  });
  // a torre respeita o recuo de rua lateral (2 m) também na curva
  const dCurva = Math.min(...t.anel.map(p => Math.min(...[4, 5, 6].map(i => {
    const a = r.lote.pts[i], b = r.lote.pts[(i + 1) % r.lote.pts.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return ((p[0] - a[0]) * -(b[1] - a[1]) + (p[1] - a[1]) * (b[0] - a[0])) / L;
  }))));
  assert.ok(dCurva >= 2 - 1e-6, `torre a ${dCurva} m da curva`);
  // canto de 90° continua com chanfro
  const q = M.analisar(Object.assign({}, M.retangulo(30, 40, { esquina: "direita" }), { zona: "ZM2" }));
  assert.equal(q.lote.chanfros, 1);
});

test("Área da matrícula: CA e densidade com a matrícula, vagas com o desenho", () => {
  const tipos = M.tiposPorVizinhos(LOTE_V, FORA_V);
  const base = { pts: LOTE_V, tipos, zona: "ZM2", programa: { subsolos: 2 } };
  const a = M.analisar(base), b = M.analisar(Object.assign({}, base, { opcoes: { areaLegal: 511 } }));
  assert.equal(b.lote.areaLegal, 511);
  perto(b.lote.area, a.lote.area, 1e-9, "área do desenho não muda");
  assert.equal(lim(b, "ca"), Math.floor(2 * 511 / (45 * 1.08)));
  assert.equal(b.vagas.porNivel, a.vagas.porNivel);
});
