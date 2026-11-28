"""Página da paginação do piso intertravado da garagem: planta bloco a bloco de cada pavimento (canvas com zoom),
contagens, premissas e camadas."""
from __future__ import annotations

import html
import json

from .piso_garagem import dados_3d


def pagina(dados, destino):
    gar = dados.get("garagem") or {}
    piso = gar.get("piso")
    if not piso:
        return False
    pavs = []
    for vid, pg in piso["pavimentos"].items():
        vg = [[v["numero"], *[c for p in v["xy"] for c in p]] for v in gar.get("vagas", []) if v["vista"] == vid]
        pavs.append({"nome": pg["pavimento"].replace("Pavimento ", ""), "d": dados_3d(pg), "vagas": vg,
                     "cob": [c for p in (gar.get("cobertas") or {}).get(vid, []) for c in p],
                     "cont": [[c["tipo"], c["onde"], *[x for p in c["pts"] for x in p]] for c in pg["contencao"] if c.get("pts")],
                     "q": {k: pg.get(k) for k in ("area_m2", "coberta_m2", "descoberta_m2", "n_inteiros", "n_borda", "n_cortes",
                                                  "n_pequenas", "area_blocos_m2", "enchimento_m2")}})
    pavs.sort(key=lambda p: p["nome"] != "Sub-Solo")
    payload = {"pavs": pavs, "prem": piso["premissas"], "tot": piso["totais"]}
    destino.write_text(MODELO.replace("__DADOS__", json.dumps(payload, ensure_ascii=False, separators=(",", ":")))
                       .replace("__OBRA__", html.escape(dados["obra"])), encoding="utf-8")
    return True


MODELO = r"""<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Piso da Garagem</title>
<style>
:root{--bg:#FAFAF7;--card:#fff;--elev:#F1EFE8;--bd:rgba(0,0,0,.1);--tx:#1A1A1A;--mut:#5F5E5A;--acc:#0F6E56;--bloco:#C9C3B8;--borda:#A99F90;--corte:#2A9D8F;--ench:#9A9893;--junta:#5E5850;--vaga:#D9A400;--cob:#2F6DB5;--guia:#C0392B;--fundo:#fff}
@media (prefers-color-scheme:dark){:root:not([data-theme=light]){--bg:#1A1A1A;--card:#242422;--elev:#2C2C2A;--bd:rgba(255,255,255,.12);--tx:#F5F5F2;--mut:#B4B2A9;--acc:#5DCAA5;--fundo:#2C2C2A}}
:root[data-theme=dark]{--bg:#1A1A1A;--card:#242422;--elev:#2C2C2A;--bd:rgba(255,255,255,.12);--tx:#F5F5F2;--mut:#B4B2A9;--acc:#5DCAA5;--fundo:#2C2C2A}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--tx);font:14px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif}
.wrap{max-width:1320px;margin:0 auto;padding:16px}h1{font-size:18px;margin:0 0 2px;font-weight:600}.sub{color:var(--mut);font-size:12px;margin-bottom:12px}
.seg{display:inline-flex;border:1px solid var(--bd);border-radius:8px;overflow:hidden;margin:0 8px 10px 0;vertical-align:middle}
.seg button{border:0;background:var(--card);color:var(--tx);padding:6px 14px;font:inherit;font-size:13px;cursor:pointer;min-height:34px}
.seg button[aria-pressed=true]{background:var(--acc);color:#fff}
.grid{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:12px;align-items:start}
.card{background:var(--card);border:1px solid var(--bd);border-radius:12px;overflow:hidden}
.pad{padding:12px}h2{font-size:13px;margin:0 0 8px;color:var(--mut);text-transform:uppercase;letter-spacing:.4px}
.plan{position:relative;background:var(--fundo);touch-action:none}.plan canvas{display:block;width:100%;height:62vh;cursor:grab}
.zoom{position:absolute;right:10px;top:10px;display:flex;flex-direction:column;gap:6px}
.zoom button{width:36px;height:36px;border:1px solid var(--bd);border-radius:8px;background:var(--card);color:var(--tx);font-size:18px;cursor:pointer}
table{width:100%;border-collapse:collapse;font-size:13px}td{padding:5px 0;border-bottom:1px solid var(--bd);vertical-align:top}td.k{color:var(--mut);width:52%}
td.n{text-align:right;font-variant-numeric:tabular-nums}
.leg{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12px;color:var(--mut);padding:10px 12px;border-top:1px solid var(--bd)}
.leg i{display:inline-block;width:12px;height:12px;border-radius:2px;margin-right:5px;vertical-align:-2px}
ul{margin:0;padding-left:18px;font-size:13px}li{margin:3px 0}.nota{font-size:12px;color:var(--mut);margin-top:8px}
@media (max-width:900px){.grid{grid-template-columns:minmax(0,1fr)}.plan canvas{height:56vh}}
</style></head><body><div class="wrap">
<h1>Piso intertravado da garagem</h1>
<div class="sub">__OBRA__ · paginação bloco a bloco: espinha de peixe a 90° com fiada de borda · arraste para mover, roda ou botões para aproximar</div>
<div class="seg" id="pavs" role="group" aria-label="Pavimento"></div>
<div class="seg" id="cam" role="group" aria-label="Camadas"><button data-k="vagas" aria-pressed="true">Vagas</button><button data-k="cob" aria-pressed="true">Área coberta</button></div>
<div class="grid">
 <div class="card"><div class="plan"><canvas id="cv" aria-label="Planta de paginação do piso"></canvas>
  <div class="zoom"><button id="zm" aria-label="Aproximar">+</button><button id="zn" aria-label="Afastar">−</button><button id="zf" aria-label="Enquadrar" style="font-size:13px">⤢</button></div></div>
  <div class="leg"><span><i style="background:var(--bloco)"></i>bloco inteiro (campo)</span><span><i style="background:var(--borda)"></i>fiada de borda</span>
   <span><i style="background:var(--corte)"></i>peça cortada</span><span><i style="background:var(--ench)"></i>enchimento de concreto (peça &lt; 1/4)</span>
   <span><i style="background:#3E4650"></i>caixa de inspeção</span><span><i style="background:var(--guia)"></i>guia de contenção</span>
   <span><i style="border:2px solid var(--vaga)"></i>vaga</span><span><i style="border:2px dashed var(--cob)"></i>projeção do pavimento-tipo (coberto)</span></div></div>
 <div>
  <div class="card pad" id="q"></div>
  <div class="card pad" style="margin-top:12px"><h2>Como assentar</h2><ul id="prem"></ul>
   <div class="nota">O projeto de arquitetura não especifica o piso, o caimento nem a drenagem da garagem: premissas do modelo, para confirmar.</div></div>
 </div>
</div></div>
<script>
const D=__DADOS__;
const nf=(x,d=0)=>Number(x).toLocaleString("pt-BR",{minimumFractionDigits:d,maximumFractionDigits:d});
const css=k=>getComputedStyle(document.documentElement).getPropertyValue(k).trim();
const cv=document.getElementById("cv"),ctx=cv.getContext("2d");
let ip=0,vis={vagas:true,cob:true},T={s:1,x:0,y:0};
const PR={bloco:"Bloco",padrao:"Paginação",borda:"Borda",assentamento:"Assentamento",base:"Base",subleito:"Subleito",contencao:"Contenção",corte_minimo:"Corte mínimo"};
document.getElementById("prem").innerHTML=Object.entries(D.prem).map(([k,v])=>`<li><b>${PR[k]||k}:</b> ${v}</li>`).join("");
document.getElementById("pavs").innerHTML=D.pavs.map((p,i)=>`<button data-i="${i}" aria-pressed="${i===0}">${p.nome}</button>`).join("");
function quadro(){const p=D.pavs[ip],q=p.q;
 document.getElementById("q").innerHTML=`<h2>${p.nome}</h2><table>
 <tr><td class="k">Área do piso</td><td class="n">${nf(q.area_m2,2)} m²</td></tr>
 <tr><td class="k">… coberta / descoberta</td><td class="n">${nf(q.coberta_m2||0,1)} / ${nf(q.descoberta_m2||0,1)} m²</td></tr>
 <tr><td class="k">Blocos inteiros no campo</td><td class="n">${nf(q.n_inteiros)}</td></tr>
 <tr><td class="k">Blocos inteiros na borda</td><td class="n">${nf(q.n_borda)}</td></tr>
 <tr><td class="k">Peças cortadas</td><td class="n">${nf(q.n_cortes)}</td></tr>
 <tr><td class="k">Enchimento (peças &lt; 1/4)</td><td class="n">${nf(q.n_pequenas)} · ${nf(q.enchimento_m2,2)} m²</td></tr>
 <tr><td class="k">Caixas de inspeção</td><td class="n">${p.d.k.length}</td></tr>
 ${p.cont.map(c=>`<tr><td class="k">${c[0]==="guia"?"Guia de contenção":"Soleira"}</td><td class="n">${c[1]}</td></tr>`).join("")}
 </table><div class="nota">As duas garagens: ${nf(D.tot.blocos_un)} blocos a comprar (${nf(D.tot.blocos_m2,1)} m²): inteiros + um bloco por peça cortada + 2% de quebra.</div>`}
function caixa(){const p=D.pavs[ip],s=p.d.s;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(let k=0;k<s.length;k+=2){x0=Math.min(x0,s[k]);x1=Math.max(x1,s[k]);y0=Math.min(y0,s[k+1]);y1=Math.max(y1,s[k+1])}return [x0,y0,x1,y1]}
function enquadrar(){const W=cv.clientWidth,H=cv.clientHeight,[x0,y0,x1,y1]=caixa(),s=Math.min(W/(x1-x0+0.8),H/(y1-y0+0.8));T={s,x:W/2-s*(x0+x1)/2,y:H/2-s*(y0+y1)/2};desenhar()}
// o y do modelo cresce para baixo, como na folha do projeto: a planta fica na mesma posição do PDF
const X=x=>T.x+T.s*x,Y=y=>T.y+T.s*y;
function poli(f,fill,stroke,w){ctx.beginPath();for(let k=0;k<f.length;k+=2){const a=X(f[k]),b=Y(f[k+1]);k?ctx.lineTo(a,b):ctx.moveTo(a,b)}ctx.closePath();
 if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=w||1;ctx.stroke()}}
function desenhar(){const dpr=window.devicePixelRatio||1,W=cv.clientWidth,H=cv.clientHeight;cv.width=W*dpr;cv.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
 ctx.fillStyle=css("--fundo");ctx.fillRect(0,0,W,H);const p=D.pavs[ip],d=p.d,L=d.L,C=d.C,j=Math.min(1,T.s*0.003);
 poli(d.s,css("--junta"));
 const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(X(x)+j/2,Y(y)+j/2,Math.max(T.s*w-j,0.5),Math.max(T.s*h-j,0.5))};
 const cb=css("--bloco");
 d.r.forEach(([b,a0,n,m])=>{for(let a=a0;a<a0+n;a++){const px=d.o[0]+a*2*L+b*L,py=d.o[1]+a*2*L-b*L;if(m&1)rect(px,py,C,L,cb);if(m&2)rect(px+L,py+L,L,C,cb)}});
 const cbo=css("--borda");d.b.forEach(([x,y,an])=>{const u=[Math.cos(an),Math.sin(an)],n=[-u[1],u[0]],f=[];
  [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([su,sn])=>f.push(x+su*u[0]*L/2+sn*n[0]*C/2,y+su*u[1]*L/2+sn*n[1]*C/2));poli(f,cbo,T.s>60?css("--junta"):null,j)});
 const cc=css("--corte"),ce=css("--ench");d.c.forEach(c=>poli(c.slice(1),c[0]?ce:cc,T.s>60?css("--junta"):null,j));
 d.k.forEach(f=>{poli(f,ce);const xs=f.filter((_,k)=>k%2===0),ys=f.filter((_,k)=>k%2===1);
  poli([Math.min(...xs)+.1,Math.min(...ys)+.1,Math.max(...xs)-.1,Math.min(...ys)+.1,Math.max(...xs)-.1,Math.max(...ys)-.1,Math.min(...xs)+.1,Math.max(...ys)-.1],"#3E4650")});
 p.cont.forEach(c=>{if(c[0]!=="guia")return;ctx.strokeStyle=css("--guia");ctx.lineWidth=Math.max(3,T.s*0.15);ctx.beginPath();ctx.moveTo(X(c[2]),Y(c[3]));ctx.lineTo(X(c[4]),Y(c[5]));ctx.stroke()});
 if(vis.cob&&p.cob.length){ctx.setLineDash([8,6]);poli(p.cob,null,css("--cob"),2);ctx.setLineDash([])}
 if(vis.vagas){ctx.font=`600 ${Math.max(10,Math.min(16,T.s*0.35))}px system-ui,sans-serif`;ctx.textAlign="center";ctx.textBaseline="middle";
  p.vagas.forEach(v=>{const f=v.slice(1);poli(f,null,css("--vaga"),2);const cx=(f[0]+f[4])/2,cy=(f[1]+f[5])/2;
   const t="Vaga "+v[0],w=ctx.measureText(t).width+8;ctx.fillStyle="rgba(242,194,0,.9)";ctx.fillRect(X(cx)-w/2,Y(cy)-10,w,20);ctx.fillStyle="#1A1A1A";ctx.fillText(t,X(cx),Y(cy))})}}
function zoom(f,px,py){const W=cv.clientWidth,H=cv.clientHeight;px=px??W/2;py=py??H/2;T.x=px-(px-T.x)*f;T.y=py-(py-T.y)*f;T.s*=f;desenhar()}
document.getElementById("zm").onclick=()=>zoom(1.5);document.getElementById("zn").onclick=()=>zoom(1/1.5);document.getElementById("zf").onclick=enquadrar;
cv.addEventListener("wheel",e=>{e.preventDefault();const r=cv.getBoundingClientRect();zoom(e.deltaY<0?1.2:1/1.2,e.clientX-r.left,e.clientY-r.top)},{passive:false});
let arr=null,pts=new Map();
cv.addEventListener("pointerdown",e=>{cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);arr={x:e.clientX,y:e.clientY,d:null}});
cv.addEventListener("pointermove",e=>{if(!pts.has(e.pointerId))return;const ant=pts.get(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);
 if(pts.size===2){const [a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(arr.d){const r=cv.getBoundingClientRect();zoom(d/arr.d,(a[0]+b[0])/2-r.left,(a[1]+b[1])/2-r.top)}arr.d=d;return}
 T.x+=e.clientX-ant[0];T.y+=e.clientY-ant[1];desenhar()});
const fim=e=>{pts.delete(e.pointerId);if(pts.size<2&&arr)arr.d=null};cv.addEventListener("pointerup",fim);cv.addEventListener("pointercancel",fim);
document.getElementById("pavs").onclick=e=>{const b=e.target.closest("button");if(!b)return;ip=+b.dataset.i;
 document.querySelectorAll("#pavs button").forEach(x=>x.setAttribute("aria-pressed",x===b));quadro();enquadrar()};
document.getElementById("cam").onclick=e=>{const b=e.target.closest("button");if(!b)return;vis[b.dataset.k]=!vis[b.dataset.k];b.setAttribute("aria-pressed",vis[b.dataset.k]);desenhar()};
window.addEventListener("resize",enquadrar);
quadro();enquadrar();
</script></body></html>
"""
