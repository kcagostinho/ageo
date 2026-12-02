// Vista 3D do estudo: lote, envelope máximo (faixas de andares) e prédio ilustrativo.
// Usa o three.js do vendor (window.THREE, window.OrbitControls). Desenha só quando algo muda.
(function (root) {
  "use strict";
  const COR = { lote: 0xF3F2EF, loteBorda: 0x67655F, rua: 0xD5D2CB, env: 0x1C48A4, torre: 0xFFFFFF, torreBorda: 0x163A85, terreo: 0xD6DFF2, teto: 0xEB6D4E, chao: 0xE8E6E1 };

  function criar(el) {
    const T = root.THREE;
    if (!T || !root.OrbitControls) throw new Error("three.js não carregou");
    const renderer = new T.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(2, root.devicePixelRatio || 1));
    renderer.setClearColor(0xEEEDEA, 1);
    el.appendChild(renderer.domElement);
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(35, 1, 0.5, 5000);
    const controls = new root.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = false;
    controls.maxPolarAngle = Math.PI * 0.495;
    scene.add(new T.AmbientLight(0xffffff, 0.75));
    const sol = new T.DirectionalLight(0xffffff, 0.85); sol.position.set(60, 120, 80); scene.add(sol);
    const chao = new T.Mesh(new T.PlaneGeometry(4000, 4000), new T.MeshLambertMaterial({ color: COR.chao }));
    chao.rotation.x = -Math.PI / 2; chao.position.y = -0.05; scene.add(chao);
    let grupo = new T.Group(); scene.add(grupo);
    let enquadrado = null;

    const render = () => renderer.render(scene, camera);
    controls.addEventListener("change", render);

    function tamanho() {
      const w = el.clientWidth || 1, h = el.clientHeight || 1;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = "100%"; renderer.domElement.style.height = "100%";
      camera.aspect = w / h; camera.updateProjectionMatrix(); render();
    }
    const ro = root.ResizeObserver ? new ResizeObserver(tamanho) : null;
    if (ro) ro.observe(el); else root.addEventListener("resize", tamanho);

    // Polígono (anéis em metros, x leste, y norte) → forma do three no plano XY.
    function forma(poly, cx, cy) {
      const anel = (r) => r.map(p => new T.Vector2(p[0] - cx, p[1] - cy));
      const ext = poly[0].slice(0, poly[0][0][0] === poly[0][poly[0].length - 1][0] && poly[0][0][1] === poly[0][poly[0].length - 1][1] ? -1 : undefined);
      const s = new T.Shape(anel(ext));
      poly.slice(1).forEach(h => s.holes.push(new T.Path(anel(h))));
      return s;
    }
    // Extrusão vertical de "de" até "ate" (y do three = altura; z do three = −norte).
    function bloco(shape, de, ate, mat, borda) {
      const g = new T.ExtrudeGeometry(shape, { depth: Math.max(0.05, ate - de), bevelEnabled: false });
      g.rotateX(-Math.PI / 2); g.translate(0, de, 0);
      const m = new T.Mesh(g, mat);
      const out = new T.Group(); out.add(m);
      if (borda) out.add(new T.LineSegments(new T.EdgesGeometry(g, 20), borda));
      return out;
    }
    function contorno(anel, y, cx, cy, mat) {
      const pts = anel.map(p => new T.Vector3(p[0] - cx, y, -(p[1] - cy)));
      pts.push(pts[0].clone());
      return new T.Line(new T.BufferGeometry().setFromPoints(pts), mat);
    }

    // r = resultado do motor; o = { envelope: bool, predio: bool }
    function atualizar(r, o) {
      o = o || {};
      scene.remove(grupo); grupo.traverse(x => { if (x.geometry) x.geometry.dispose(); if (x.material && x.material.dispose) x.material.dispose(); });
      grupo = new T.Group(); scene.add(grupo);
      if (!r || !r.lote) { render(); return; }
      const pts = r.lote.pts, tipos = r.lote.tipos;
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
      const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
      const span = Math.max(20, Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));

      // lote
      grupo.add(bloco(forma([pts.concat([pts[0]])], cx, cy), 0, 0.12, new T.MeshLambertMaterial({ color: COR.lote }), new T.LineBasicMaterial({ color: COR.loteBorda })));
      // ruas: faixa cinza de 8 m para fora de cada lado de rua
      pts.forEach((a, i) => {
        if (!/^(frente|rua_)/.test(tipos[i])) return;
        const b = pts[(i + 1) % pts.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.5) return;
        const nx = (b[1] - a[1]) / L, ny = -(b[0] - a[0]) / L; // normal para fora (lote anti-horário)
        const w = 8, ring = [a, b, [b[0] + nx * w, b[1] + ny * w], [a[0] + nx * w, a[1] + ny * w], a];
        grupo.add(bloco(forma([ring], cx, cy), 0, 0.04, new T.MeshLambertMaterial({ color: COR.rua }), null));
      });

      const H = (r.envelope && r.envelope.H) || 30;
      if (o.envelope !== false && r.envelope && r.envelope.faixas) {
        const mat = new T.MeshLambertMaterial({ color: COR.env, transparent: true, opacity: 0.10, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 });
        const lin = new T.LineBasicMaterial({ color: COR.env, transparent: true, opacity: 0.45 });
        r.envelope.faixas.forEach(f => f.mp.forEach(poly => grupo.add(bloco(forma(poly, cx, cy), f.de, f.ate, mat, lin))));
      }
      if (o.predio !== false && r.predio && r.predio.torre && r.predio.andares > 0) {
        const t = r.predio.torre.anel, n = r.predio.andares, pe = r.premissas.op.pePiso;
        const sh = forma([t.concat([t[0]])], cx, cy);
        const borda = new T.LineBasicMaterial({ color: COR.torreBorda });
        const terreoSem = r.envelope && r.envelope.terreoSemApto;
        if (terreoSem) grupo.add(bloco(sh, 0, pe, new T.MeshLambertMaterial({ color: COR.terreo }), borda));
        grupo.add(bloco(sh, terreoSem ? pe : 0, n * pe, new T.MeshLambertMaterial({ color: COR.torre }), borda));
        const lajes = new T.LineBasicMaterial({ color: COR.torreBorda, transparent: true, opacity: 0.35 });
        for (let k = 1; k < n; k++) grupo.add(contorno(t, k * pe, cx, cy, lajes));
      }
      if (r.envelope && r.envelope.teto) {
        const tm = new T.LineDashedMaterial({ color: COR.teto, dashSize: 1.2, gapSize: 0.8 });
        const l = contorno(pts, r.envelope.teto, cx, cy, tm); l.computeLineDistances(); grupo.add(l);
      }
      // enquadra só quando o lote muda de tamanho
      const chave = Math.round(span) + "|" + Math.round(H);
      if (chave !== enquadrado) {
        enquadrado = chave;
        const d = Math.max(span * 2.3, H * 2.4);
        camera.position.set(d * 0.75, Math.max(H * 0.8, d * 0.55), d * 0.95);
        controls.target.set(0, Math.min(H, 60) * 0.32, 0);
        camera.far = d * 20; camera.updateProjectionMatrix();
        controls.update();
      }
      tamanho();
    }
    function destruir() { if (ro) ro.disconnect(); renderer.dispose(); el.innerHTML = ""; }
    tamanho();
    return { atualizar, tamanho, destruir };
  }
  root.Volume3D = { criar };
})(typeof globalThis !== "undefined" ? globalThis : this);
