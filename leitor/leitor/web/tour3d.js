// ===================== Tour 3D (sobre a cena da obra: cena3d.js) =====================
// A cena da obra monta os andares (lajes, escada, cobertura, garagem). Aqui: o que é técnico some, as paredes ganham
// acabamento por face (pintura, cerâmica, fachada), os pisos e tetos ganham material, as portas abrem, o entorno
// aparece, e a navegação vira de visita: vista de cima (casa de bonecas), andar em primeira pessoa e percurso guiado.
const T=D.tour, el=id=>document.getElementById(id);
const mob=matchMedia("(hover:none),(pointer:coarse)").matches;
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,mob?1.5:2));
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.localClippingEnabled=false;

// ---------- materiais (texturas desenhadas aqui: nada para baixar)
function textura(w,h,desenha,rx,ry){const c=document.createElement("canvas");c.width=w;c.height=h;desenha(c.getContext("2d"),w,h);
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.colorSpace=THREE.SRGBColorSpace;
 t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t}
const ruido=(g,w,h,base,amp,n)=>{g.fillStyle=base;g.fillRect(0,0,w,h);for(let i=0;i<n;i++){const v=(Math.random()-0.5)*amp;
 g.fillStyle=`rgba(${v>0?255:0},${v>0?255:0},${v>0?255:0},${Math.abs(v)})`;g.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*2,1+Math.random()*2)}};
const ladrilho=(base,rejunte,lx,ly,amp=0.05)=>textura(256,Math.round(256*ly/lx),(g,w,h)=>{ruido(g,w,h,base,amp,1800);g.strokeStyle=rejunte;g.lineWidth=3;g.strokeRect(0,0,w,h)},1/lx,1/ly);
const MAT={
 pintura:new THREE.MeshStandardMaterial({color:0xF1EFEA,roughness:0.93}),
 teto:new THREE.MeshStandardMaterial({color:0xF7F6F3,roughness:0.95,side:THREE.BackSide}),
 fachada:new THREE.MeshStandardMaterial({color:0xE6E2DA,roughness:0.9}),
 muro:new THREE.MeshStandardMaterial({color:0xCFCBC3,roughness:0.95}),
 concreto:new THREE.MeshStandardMaterial({color:0xBDB9AF,roughness:0.95}),
 contrapiso:new THREE.MeshStandardMaterial({map:textura(256,256,(g,w,h)=>ruido(g,w,h,"#B9B4AA",0.10,5000),1/1.5,1/1.5),roughness:0.97}),
 ceramicaPiso:new THREE.MeshStandardMaterial({map:ladrilho("#E4DED2","#C9C2B4",0.45,0.45),roughness:0.55}),
 ceramicaParede:new THREE.MeshStandardMaterial({map:ladrilho("#F4F2EE","#D9D5CD",0.60,0.30,0.03),roughness:0.35}),
 madeira:new THREE.MeshStandardMaterial({color:0xC9A47C,roughness:0.6}),
 aluminio:new THREE.MeshStandardMaterial({color:0xF2F2F0,roughness:0.4,metalness:0.2}),
 vidro:new THREE.MeshStandardMaterial({color:0xC7DCE8,roughness:0.05,metalness:0.1,transparent:true,opacity:0.22,depthWrite:false}),
 inox:new THREE.MeshStandardMaterial({color:0xB8BEC4,roughness:0.3,metalness:0.7}),
 portao:new THREE.MeshStandardMaterial({color:0x3E4246,roughness:0.6,metalness:0.4}),
 calcada:new THREE.MeshStandardMaterial({map:ladrilho("#C9C6BF","#AEA9A0",0.40,0.40,0.06),roughness:0.95}),
 asfalto:new THREE.MeshStandardMaterial({map:textura(256,256,(g,w,h)=>ruido(g,w,h,"#55575A",0.18,6000),1/3,1/3),roughness:0.95}),
 terreno:new THREE.MeshStandardMaterial({map:textura(256,256,(g,w,h)=>ruido(g,w,h,"#8FA06C",0.16,6000),1/4,1/4),roughness:1}),
 faixa:new THREE.MeshStandardMaterial({color:0xF1F1EE,roughness:0.8}),
};
["pintura","fachada","muro","concreto","ceramicaParede"].forEach(k=>MAT[k].side=THREE.DoubleSide);
// acabamento da face de parede por tipo de ambiente (como entregue: padrão econômico, docs/plano-tour-3d.md)
function acabParede(amb,z){
 if(!amb)return "fachada";
 if(amb.tipo==="externa")return "fachada";
 if(amb.tipo==="garagem")return "muro";
 if(amb.tipo==="molhada"){if(/Banheiro/.test(amb.nome))return "ceramicaParede";return z<1.5?"ceramicaParede":"pintura"}
 return "pintura"}
function acabPiso(amb){
 if(amb.tipo==="garagem")return null;                    // a garagem já tem o piso intertravado
 if(amb.tipo==="técnico")return "concreto";
 if(amb.tipo==="seca"&&amb.unidade)return "contrapiso";  // sala e quartos: piso regularizado sem revestimento
 return "ceramicaPiso"}

// ---------- o que é técnico some; materiais da obra viram PBR
const lambertParaPBR=m=>{const n=new THREE.MeshStandardMaterial({color:m.color,map:m.map,vertexColors:m.vertexColors,transparent:m.transparent,
 opacity:m.opacity,depthWrite:m.depthWrite,side:m.side,roughness:0.9});return n};
andares.forEach(F=>{
 F.g.position.y=F.A.z;
 [F.ambs,F.paredes,F.pecas,F.juntaM,F.grauteM,F.esq,F.hidM,F.eleM,F.incM].forEach(l=>(l||[]).forEach(m=>{m.visible=false;m.userData.tourOff=true}));
 if(F.vagM&&F.vagM[0])F.vagM[0].visible=false,F.vagM[0].userData.tourOff=true;
 F.g.traverse(o=>{if(o.isMesh&&!o.userData.tourOff&&o.material&&o.material.isMeshLambertMaterial){o.material=lambertParaPBR(o.material);o.castShadow=o.receiveShadow=true}});
});

// ---------- paredes por face, pisos, tetos e esquadrias (por andar)
const Y=new THREE.Vector3(0,1,0);
function juntaQuads(lista){// lista de quads [p0,p1,p2,p3] (cada p = [x,y,z]) e uv por quad -> BufferGeometry
 const pos=[],uv=[];lista.forEach(([P,U])=>{for(const k of [0,1,2,0,2,3]){pos.push(...P[k]);uv.push(...U[k])}});
 const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
 g.computeVertexNormals();return g}
const tour=andares.map(F=>({F,col:[],portas:[],extra:new THREE.Group()}));
andares.forEach((F,ia)=>{
 const A=F.A,TA=tour[ia],porMat={};const quad=(k,P,U)=>(porMat[k]=porMat[k]||[]).push([P,U]);
 A.paredes.forEach((p,ip)=>{
  const [x0,z0]=p.a,[x1,z1]=p.b,L=Math.hypot(x1-x0,z1-z0)||1e-6,ax=(x1-x0)/L,az=(z1-z0)/L,nx=-az,nz=ax,t=Math.max(p.t||0.1,0.05),H=p.h||A.pd;
  const P=(u,z,s)=>[x0+ax*u+nx*s*t/2,z,z0+az*u+nz*s*t/2];
  const pcs=pedacos(L,H,p.vaos);
  pcs.forEach(([u0,u1,zb,zt])=>{
   [1,-1].forEach((s,si)=>{(p.sl?p.sl[si]:[[0,L,-1]]).forEach(([iu0,iu1,ai])=>{const a=Math.max(u0,iu0),b=Math.min(u1,iu1);if(b-a<0.004)return;
     const amb=ai>=0?A.ambientes[ai]:null;
     const faixa=(za,zb_)=>{if(zb_-za<0.004)return;const k=acabParede(amb,(za+zb_)/2);
      const Q=s>0?[P(a,za,s),P(b,za,s),P(b,zb_,s),P(a,zb_,s)]:[P(b,za,s),P(a,za,s),P(a,zb_,s),P(b,zb_,s)];
      const U=s>0?[[a,za],[b,za],[b,zb_],[a,zb_]]:[[b,za],[a,za],[a,zb_],[b,zb_]];quad(k,Q,U)};
     if(amb&&amb.tipo==="molhada"&&!/Banheiro/.test(amb.nome)&&zb<1.5&&zt>1.5){faixa(zb,1.5);faixa(1.5,zt)}else faixa(zb,zt)})});
   // espessura: cabeça da parede, peitoril e verga
   const ends=[[u0,-1],[u1,1]];ends.forEach(([u,d])=>{const Q=[P(u,zb,-d),P(u,zb,d),P(u,zt,d),P(u,zt,-d)];quad("pintura",Q,[[0,zb],[t,zb],[t,zt],[0,zt]])});
   if(zt<H-0.004)quad("pintura",[P(u0,zt,1),P(u1,zt,1),P(u1,zt,-1),P(u0,zt,-1)],[[u0,0],[u1,0],[u1,t],[u0,t]]);
   if(zb>0.004)quad("pintura",[P(u0,zb,-1),P(u1,zb,-1),P(u1,zb,1),P(u0,zb,1)],[[u0,0],[u1,0],[u1,t],[u0,t]]);
   quad("concreto",[P(u0,H,1),P(u1,H,1),P(u1,H,-1),P(u0,H,-1)],[[u0,0],[u1,0],[u1,t],[u0,t]]);
  });
  // colisão: trechos sólidos da parede (portas, passagens e portões abertos não contam)
  const livres=p.vaos.filter(v=>v[3]<0.1&&["madeira","vidro","portao"].includes(v[5])).map(v=>[v[1],v[1]+v[2]]).sort((a,b)=>a[0]-b[0]);
  let u=0;livres.forEach(([a,b])=>{if(a>u+0.02)TA.col.push([x0+ax*u,z0+az*u,x0+ax*a,z0+az*a,t/2]);u=Math.max(u,b)});
  if(L>u+0.02)TA.col.push([x0+ax*u,z0+az*u,x1,z1,t/2]);
 });
 Object.entries(porMat).forEach(([k,lista])=>{const me=new THREE.Mesh(juntaQuads(lista),MAT[k]);me.castShadow=me.receiveShadow=true;me.userData.tour="parede";TA.extra.add(me)});
 // pisos e tetos por ambiente
 const pisos={};
 A.ambientes.forEach(a=>{if(!a.poly||a.poly.length<3)return;const s=new THREE.Shape(a.poly.map(p=>new THREE.Vector2(p[0],-p[1])));
  (a.furos||[]).forEach(h=>s.holes.push(new THREE.Path(h.map(p=>new THREE.Vector2(p[0],-p[1])))));
  const k=acabPiso(a,F);if(k){const g=new THREE.ShapeGeometry(s);g.rotateX(-Math.PI/2);const me=new THREE.Mesh(g,MAT[k]);me.position.y=0.004;me.receiveShadow=true;
   me.userData={tour:"piso",a};TA.extra.add(me);(pisos[a.unidade||""]=pisos[a.unidade||""]||[]).push(me)}
  if(a.tipo!=="garagem"){const g=new THREE.ShapeGeometry(s);g.rotateX(-Math.PI/2);       // teto: visto só de baixo (BackSide)
   const me=new THREE.Mesh(g,MAT.teto);me.position.y=A.pd-0.003;me.userData={tour:"teto"};TA.extra.add(me)}});
 // esquadrias: janelas e portas de vidro, portas abertas, portão aberto, porta do elevador, gradil das varandas
 const caixaE=new THREE.BoxGeometry(1,1,1),it={vidro:[],aluminio:[],madeira:[],inox:[],portao:[]};
 const areaAmb=i=>i>=0?(A.ambientes[i].area||99):999;
 A.paredes.forEach((p,ip)=>{if(!p.vaos.length)return;const [x0,z0]=p.a,[x1,z1]=p.b,LL=Math.hypot(x1-x0,z1-z0)||1e-6,ax=(x1-x0)/LL,az=(z1-z0)/LL,ang=Math.atan2(-az,ax),nx=-az,nz=ax,t=Math.max(p.t||0.1,0.05);
  const put=(k,u,y,w,h,d,off=0,a=ang)=>it[k].push([x0+ax*u+nx*off,y,z0+az*u+nz*off,a,w,h,d]);
  const lado=(u,s)=>{const tr=(p.sl||[[],[]])[s>0?0:1].find(q=>q[0]<=u&&u<=q[1]);return tr?tr[2]:-1};
  p.vaos.forEach(([tipo,u0,w,b0,b1,kind])=>{const uc=u0+w/2,h=b1-b0,yc=(b0+b1)/2;
   if(kind==="janela"||(kind==="vidro"&&b0>0.1)){put("vidro",uc,yc,w-0.06,h-0.06,0.012);
    put("aluminio",uc,b1-0.025,w,0.05,0.06);put("aluminio",uc,b0+0.025,w,0.05,0.06);put("aluminio",u0+0.025,yc,0.05,h,0.06);put("aluminio",u0+w-0.025,yc,0.05,h,0.06);
    if(w>=1.0)put("aluminio",uc,yc,0.04,h,0.05)}
   else if(kind==="vidro"){// porta de correr da varanda: uma folha fixa, a outra aberta por cima dela
    const fw=w/2+0.03;[[u0+fw/2,0.03],[u0+fw/2+0.02,-0.03]].forEach(([uu,off])=>{put("vidro",uu,h/2,fw-0.06,h-0.06,0.012,off);
     put("aluminio",uu,h-0.025,fw,0.05,0.04,off);put("aluminio",uu,0.025,fw,0.05,0.04,off);put("aluminio",uu-fw/2+0.025,h/2,0.05,h,0.04,off);put("aluminio",uu+fw/2-0.025,h/2,0.05,h,0.04,off)})}
   else if(kind==="madeira"){// folha aberta a 90°: para fora da circulação (hall, escada); entre cômodos, para o menor
    const la=lado(uc,1),lb=lado(uc,-1),circ=i=>i<0||["circulação","técnico"].includes(A.ambientes[i].tipo);
    const s=circ(la)!==circ(lb)?(circ(la)?-1:1):(areaAmb(la)<=areaAmb(lb)?1:-1);
    const folhas=w>1.1?[[u0+0.04,1],[u0+w-0.04,-1]]:[[u0+0.04,1]],lw=(w>1.1?w/2:w)-0.06;
    folhas.forEach(([uh,sentido])=>{const hx=x0+ax*uh+nx*s*t/2,hz=z0+az*uh+nz*s*t/2;
     it.madeira.push([hx+nx*s*lw/2+ax*sentido*0.02,(h-0.03)/2,hz+nz*s*lw/2+az*sentido*0.02,ang+Math.PI/2,lw,h-0.03,0.035])});
    put("madeira",u0+0.02,h/2,0.04,h,t+0.02);put("madeira",u0+w-0.02,h/2,0.04,h,t+0.02);put("madeira",uc,h-0.02,w,0.04,t+0.02);
    TA.portas.push([x0+ax*uc,z0+az*uc])}
   else if(kind==="portao"){put("portao",uc+w*0.95,h/2,w,h,0.05,(t/2+0.06)*(lado(uc,1)<0?1:-1))}
   else if(kind==="elevador"){const s=lado(uc,1)>=0&&A.ambientes[lado(uc,1)].nome!=="Elevador"?1:-1;
    put("inox",uc-w/4,h/2,w/2-0.005,h,0.03,s*(t/2-0.02));put("inox",uc+w/4,h/2,w/2-0.005,h,0.03,s*(t/2-0.02));
    put("aluminio",uc,h+0.05,w+0.1,0.1,0.04,s*(t/2+0.01))}
   else if(kind==="gradil"){const yt=1.10;put("aluminio",uc,yt,w,0.05,0.05);put("aluminio",uc,b0+0.03,w,0.04,0.04);
    const n=Math.max(2,Math.round(w/0.11));for(let i=1;i<n;i++)put("aluminio",u0+i*w/n,(b0+yt)/2,0.02,yt-b0,0.02)}})});
 const M=new THREE.Matrix4(),q=new THREE.Quaternion();
 Object.entries(it).forEach(([k,arr])=>{if(!arr.length)return;const me=new THREE.InstancedMesh(caixaE,MAT[k],arr.length);
  arr.forEach(([x,y,z,a,w,h,d],i)=>{q.setFromAxisAngle(Y,a);M.compose(new THREE.Vector3(x,y,z),q,new THREE.Vector3(Math.max(w,0.01),Math.max(h,0.01),d));me.setMatrixAt(i,M)});
  me.instanceMatrix.needsUpdate=true;me.computeBoundingSphere();me.castShadow=k!=="vidro";me.receiveShadow=true;TA.extra.add(me)});
 F.g.add(TA.extra);
});

// ---------- entorno: céu, terreno, calçada e as duas ruas (lote de esquina)
const caixaLote=new THREE.Box2();
andares.slice(0,2).forEach(F=>F.A.ambientes.forEach(a=>(a.poly||[]).forEach(p=>caixaLote.expandByPoint(new THREE.Vector2(p[0],p[1])))));
{const b=caixaLote,m=0.15,x0=b.min.x-m,x1=b.max.x+m,z0=b.min.y-m,z1=b.max.y+m,R=220;
 const s=new THREE.Shape([new THREE.Vector2(-R,R),new THREE.Vector2(R,R),new THREE.Vector2(R,-R),new THREE.Vector2(-R,-R)]);
 s.holes.push(new THREE.Path([new THREE.Vector2(x0,-z0),new THREE.Vector2(x0,-z1),new THREE.Vector2(x1,-z1),new THREE.Vector2(x1,-z0)]));
 const g=new THREE.ShapeGeometry(s);g.rotateX(-Math.PI/2);const chao=new THREE.Mesh(g,MAT.terreno);chao.position.y=-0.02;chao.receiveShadow=true;scene.add(chao);
 const faixa=(mat,xa,za,xb,zb,y)=>{const me=new THREE.Mesh(new THREE.PlaneGeometry(xb-xa,zb-za),mat);me.rotation.x=-Math.PI/2;me.position.set((xa+xb)/2,y,(za+zb)/2);me.receiveShadow=true;scene.add(me);return me};
 // calçada (2,5 m) e ruas (9 m) ao sul (Rua Ernesto Carlos Reimann) e a oeste
 faixa(MAT.calcada,x0-2.5,z1,x1+2.5,z1+2.5,0.0);faixa(MAT.asfalto,x0-30,z1+2.5,x1+30,z1+11.5,-0.01);
 faixa(MAT.calcada,x0-2.5,z0-2.5,x0,z1,0.0);faixa(MAT.asfalto,x0-11.5,z0-30,x0-2.5,z1+2.5,-0.01);
 for(let x=x0-28;x<x1+28;x+=6)faixa(MAT.faixa,x,z1+6.9,x+3,z1+7.1,-0.005);
}
// céu: degradê (e o mesmo céu vira o reflexo do vidro e do inox)
const ceu=(()=>{const g=new THREE.SphereGeometry(400,32,16),c=[],cTop=new THREE.Color(0x6E9BD0),cHor=new THREE.Color(0xDCE6EE),cBai=new THREE.Color(0xB9B3A8);
 const p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i)/400,col=y>0?cHor.clone().lerp(cTop,Math.pow(y,0.6)):cHor.clone().lerp(cBai,Math.min(1,-y*4));c.push(col.r,col.g,col.b)}
 g.setAttribute("color",new THREE.Float32BufferAttribute(c,3));return new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,depthWrite:false,fog:false}))})();
scene.add(ceu);scene.background=null;
// o reflexo do céu só no vidro e nos metais (nos pisos e paredes internos ele azulava tudo: dentro de casa não há céu)
{const pm=new THREE.PMREMGenerator(renderer),cena=new THREE.Scene(),c2=ceu.clone();c2.scale.setScalar(0.2);cena.add(c2);const env=pm.fromScene(cena,0.02).texture;pm.dispose();
 ["vidro","inox","aluminio","portao"].forEach(k=>{MAT[k].envMap=env;MAT[k].envMapIntensity=1})}
scene.traverse(o=>{if(o.isHemisphereLight){o.color.set(0xF4F1EC);o.groundColor.set(0xDCD5CA);o.intensity=1.15}});
const ambiente=new THREE.AmbientLight(0xFFFFFF,0.35);scene.add(ambiente);
renderer.toneMappingExposure=1.08;
sol.intensity=2.6;sol.color.set(0xFFF3E0);sol.castShadow=true;sol.shadow.mapSize.set(mob?1024:2048,mob?1024:2048);
{const b=caixaLote,cx=(b.min.x+b.max.x)/2,cz=(b.min.y+b.max.y)/2,r=Math.max(b.max.x-b.min.x,b.max.y-b.min.y)*0.75+6;
 sol.position.set(cx+22,40,cz+18);sol.target.position.set(cx,0,cz);scene.add(sol.target);
 Object.assign(sol.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:1,far:120});sol.shadow.camera.updateProjectionMatrix();sol.shadow.bias=-0.0004;sol.shadow.normalBias=0.03}

// ---------- peças "como entregue" e móveis do decorado
// estilos do decorado (docs/plano-tour-3d.md, seção 4): 60% neutro (paredes e piso), 30% móveis, 10% detalhe
const ESTILOS={
 natural:{nome:"Natural aconchegante",piso:"#C9A57F",tecido:"#D8CFC1",armario:"#E8DFD2",madeira:"#B88A5E",destaque:"#C46F4E",tapete:"#E2D6C4",
  parede_destaque:"#A9B8C2",cortina:"#EEE7DC",tecido_kids:"#E7B8A0",kids:["#C46F4E","#9CB59A","#E8C36A"]},
 neutro:{nome:"Contemporâneo neutro",piso:"#A88462",tecido:"#CDBFAE",armario:"#F1EEE8",madeira:"#9A7550",destaque:"#7E8C5E",tapete:"#D7CDBE",
  parede_destaque:"#B9A58F",cortina:"#ECE6DC",tecido_kids:"#B9C7CF",kids:["#7E8C5E","#8FA3B3","#D9C29A"]},
 urbano:{nome:"Urbano",piso:"#8F8A84",tecido:"#9A9DA0",armario:"#A3A7AB",madeira:"#6E5440",destaque:"#D9A21B",tapete:"#BFBEBC",
  parede_destaque:"#3F4246",cortina:"#E4E3E0",tecido_kids:"#F0C24B",kids:["#D9A21B","#4F7CA8","#E06C4A"]}};
const E_={estilo:"natural",decorado:true};
const matCor={};const mc=(cor,rough=0.85,metal=0,extra={})=>{const k=cor+"|"+rough+"|"+metal+JSON.stringify(extra);
 return matCor[k]=matCor[k]||new THREE.MeshStandardMaterial(Object.assign({color:new THREE.Color(cor),roughness:rough,metalness:metal},extra))};
const PAPEL={louca:()=>mc("#F7F7F5",0.25),granito:()=>mc("#5E5B58",0.35),inox:()=>mc("#CDD2D6",0.32,0.35),branco:()=>mc("#F4F4F2",0.5),
 vidro:()=>MAT.vidro,verde:()=>mc("#5E7F48",0.9),espelho:()=>mc("#D9E2E6",0.03,1),preto:()=>mc("#1F2124",0.4),
 tecido:()=>mc(ESTILOS[E_.estilo].tecido,0.95),armario:()=>mc(ESTILOS[E_.estilo].armario,0.6),madeira:()=>mc(ESTILOS[E_.estilo].madeira,0.6),
 destaque:()=>mc(ESTILOS[E_.estilo].destaque,0.85),tapete:()=>mc(ESTILOS[E_.estilo].tapete,1),cortina:()=>mc(ESTILOS[E_.estilo].cortina,1,0,{transparent:true,opacity:0.92}),
 parede_destaque:()=>mc(ESTILOS[E_.estilo].parede_destaque,0.92),tecido_kids:()=>mc(ESTILOS[E_.estilo].tecido_kids,0.95)};
const CX=new THREE.BoxGeometry(1,1,1),CIL=new THREE.CylinderGeometry(0.5,0.5,1,24);
function bloco(g,mat,x,y,z,w,h,d,geo=CX){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(w,h,d);m.castShadow=m.receiveShadow=true;g.add(m);return m}
// quadro abstrato (como nos decorados: as cores do quadro se repetem nas almofadas)
function texQuadro(){const e=ESTILOS[E_.estilo];return textura(256,170,(g,w,h)=>{g.fillStyle="#EFE9DF";g.fillRect(0,0,w,h);
 g.fillStyle=e.destaque;g.beginPath();g.arc(w*0.35,h*0.55,h*0.34,0,7);g.fill();g.fillStyle=e.parede_destaque;g.fillRect(w*0.52,h*0.18,w*0.3,h*0.64);
 g.fillStyle=e.madeira;g.fillRect(w*0.1,h*0.78,w*0.5,h*0.06)},1,1)}
function texFolhas(){return textura(128,128,(g,w,h)=>{g.fillStyle="#3E5A32";g.fillRect(0,0,w,h);for(let i=0;i<220;i++){g.fillStyle=["#5E7F48","#76985A","#4C6B3C","#8DAF6A"][i%4];
 g.beginPath();g.ellipse(Math.random()*w,Math.random()*h,6+Math.random()*7,3+Math.random()*3,Math.random()*3,0,7);g.fill()}},1,1)}
function peca(it,A){const [tipo,x,z,ang,w,d,h,papel]=it,g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ang;const P=k=>PAPEL[k]();
 const pd=A.pd;
 switch(tipo){
 case"bancada":bloco(g,P("granito"),0,0.885,0,w,0.03,d);bloco(g,P("inox"),0,0.82,0.02,0.48,0.12,0.36);bloco(g,P("inox"),0,1.0,-d/2+0.06,0.03,0.22,0.03);
  bloco(g,P("louca"),0,1.12,-d/2+0.11,0.025,0.025,0.12);if(!E_.decorado){[-w/2+0.1,w/2-0.1].forEach(u=>bloco(g,mc("#8A8F96",0.5,0.6),u,0.78,-d/2+0.15,0.03,0.2,0.25))}break;
 case"tanque":bloco(g,P("louca"),0,0.76,0,w,0.18,d);bloco(g,mc("#E9E9E6",0.3),0,0.79,0.02,w-0.1,0.13,d-0.12);bloco(g,P("louca"),0,0.34,-0.05,0.2,0.68,0.24);break;
 case"lavatorio":bloco(g,P("louca"),0,0.80,0.02,w,0.12,d-0.04);bloco(g,mc("#E9E9E6",0.3),0,0.83,0.03,w-0.1,0.08,d-0.14);
  if(!E_.decorado)bloco(g,P("louca"),0,0.37,-0.03,0.16,0.74,0.2);bloco(g,P("inox"),0,0.93,-d/2+0.05,0.02,0.12,0.02);break;
 case"vaso":bloco(g,P("louca"),0,0.2,0.06,0.36,0.4,0.48,CIL);bloco(g,P("louca"),0,0.42,0.06,0.38,0.04,0.5,CIL);bloco(g,P("louca"),0,0.62,-d/2+0.09,0.38,0.36,0.17);break;
 case"chuveiro":bloco(g,P("inox"),0,2.05,0.12,0.16,0.03,0.16,CIL);bloco(g,P("inox"),0,2.08,0.0,0.02,0.02,0.25);break;
 case"cama_casal":case"cama_solteiro":{const solt=tipo==="cama_solteiro";const L=solt?w:d,W=solt?d:w;
  const eixo=(u,v,lu,lv,y,hy,m)=>solt?bloco(g,m,u,y,v,lu,hy,lv):bloco(g,m,v,y,u,lv,hy,lu);                   // u ao longo do comprimento
  eixo(0,0,L,W,0.17,0.3,P(solt?"armario":"madeira"));eixo(0,0,L-0.04,W-0.04,0.42,0.2,P("branco"));
  eixo(0.25,0,L-0.5,W+0.02,0.535,0.05,P(solt?"tecido_kids":"tecido"));
  const cab=solt?-L/2+0.25:-L/2+0.25;[-W/4,W/4].forEach(v=>{if(solt&&v>0)return;eixo(cab,solt?0:v,0.32,solt?0.5:W/2-0.08,0.6,0.12,P("branco"))});
  if(!solt){eixo(-L/2-0.03,0,0.06,W+0.12,0.62,1.05,P("tecido"));eixo(-L/2+0.4,W/4-0.1,0.2,0.4,0.6,0.1,P("destaque"))}
  else{bloco(g,P("armario"),0,0.12,W/2-0.01,L-0.1,0.18,0.02)}                                               // bicama: frente da gaveta
  break}
 case"criado":bloco(g,P("madeira"),0,0.28,0,w,0.5,d);bloco(g,P("armario"),0,0.38,d/2+0.003,w-0.04,0.12,0.005);
  bloco(g,P("branco"),0.08,0.62,-0.02,0.1,0.12,0.1,CIL);bloco(g,mc("#F3EBDD",0.9,0,{emissive:new THREE.Color("#FFE7B8"),emissiveIntensity:0}),0.08,0.75,-0.02,0.2,0.16,0.2,CIL).userData.abajur=true;break;
 case"guarda_roupa":bloco(g,P("armario"),0,h/2,0,w,h,d);bloco(g,mc("#C9C2B6",0.6),0,h/2,d/2+0.002,0.01,h-0.06,0.004);
  [-w/4,w/4].forEach(u=>bloco(g,mc("#8A8F96",0.4,0.6),u+(u<0?w/4-0.06:-w/4+0.06),1.1,d/2+0.015,0.015,0.35,0.015));break;
 case"estante_kids":{bloco(g,P("armario"),0,h/2,0,w,h,d);const k=ESTILOS[E_.estilo].kids;[-0.27,0,0.27].forEach((u,i)=>{bloco(g,mc(k[i%3],0.8),u,0.25,0.02,0.22,0.2,d-0.06);bloco(g,mc(k[(i+1)%3],0.8),u,0.62,0.02,0.18,0.18,d-0.08)});break}
 case"tapete_redondo":bloco(g,P("destaque"),0,0.008,0,w,0.008,w,CIL);break;
 case"tapete":bloco(g,P("tapete"),0,0.008,0,w,0.008,d);break;
 case"ar":bloco(g,P("branco"),0,2.18,0,w,h,d);bloco(g,mc("#DADAD6",0.6),0,2.07,d/2-0.01,w-0.1,0.02,0.02);break;
 case"rack_tv":{bloco(g,P("madeira"),0,0.25,0,w,0.4,d);bloco(g,mc("#2B2B2E",0.6),0,0.25,d/2+0.003,w-0.1,0.02,0.004);
  // painel ripado atrás da TV (marca dos decorados) e a TV de 43"
  const rip=Math.round(1.8/0.06);for(let i=0;i<rip;i++)bloco(g,P("madeira"),-0.9+0.03+i*0.06,1.25,-d/2+0.015,0.035,2.3,0.025);
  bloco(g,P("preto"),0,1.2,-d/2+0.05,0.97,0.56,0.035);bloco(g,mc("#0E1013",0.15,0.2),0,1.2,-d/2+0.07,0.94,0.53,0.004);break}
 case"sofa":bloco(g,P("tecido"),0,0.22,0.03,w,0.24,d-0.06);bloco(g,P("tecido"),0,0.55,-d/2+0.12,w,0.45,0.22);
  [-w/4,w/4].forEach(u=>bloco(g,P("tecido"),u,0.39,0.06,w/2-0.03,0.11,d-0.3));[-w/2+0.3,w/2-0.3].forEach((u,i)=>bloco(g,P(i?"destaque":"branco"),u,0.6,-d/2+0.3,0.38,0.34,0.12));
  [-w/2+0.08,w/2-0.08].forEach(u=>[-d/2+0.1,d/2-0.1].forEach(v=>bloco(g,P("preto"),u,0.05,v,0.03,0.1,0.03)));break;
 case"mesa_jantar":bloco(g,P("madeira"),0,0.735,0,w,0.03,d);[-1,1].forEach(a=>[-1,1].forEach(b=>bloco(g,P("madeira"),a*(w/2-0.06),0.36,b*(d/2-0.06),0.04,0.72,0.04)));
  bloco(g,mc("#E9E4DA",0.5),0,0.82,0,0.18,0.14,0.18,CIL);bloco(g,P("verde"),0,0.93,0,0.2,0.12,0.2,new THREE.SphereGeometry(0.5,12,8));break;
 case"cadeira":bloco(g,P("madeira"),0,0.45,0,w,0.05,d);bloco(g,P("tecido"),0,0.48,0,w-0.04,0.03,d-0.04);bloco(g,P("madeira"),0,0.68,-d/2+0.03,w,0.4,0.03);
  [-1,1].forEach(a=>[-1,1].forEach(b=>bloco(g,P("madeira"),a*(w/2-0.03),0.22,b*(d/2-0.03),0.025,0.44,0.025)));break;
 case"quadro":{const m=new THREE.MeshStandardMaterial({map:texQuadro(),roughness:0.9});bloco(g,P("madeira"),0,1.45,0.015,w+0.04,h+0.04,0.03);bloco(g,m,0,1.45,0.032,w,h,0.003);break}
 case"armario_baixo":bloco(g,P("armario"),0,0.43,0,w,0.86,d);bloco(g,mc("#C9C2B6",0.6),0,0.43,d/2+0.002,0.006,0.8,0.004);break;
 case"aereo":bloco(g,P("armario"),0,1.85,0,w,h,d);for(let u=-w/2+0.5;u<w/2-0.1;u+=0.5)bloco(g,mc("#C9C2B6",0.6),u,1.85,d/2+0.002,0.006,h-0.04,0.004);break;
 case"fogao":bloco(g,P("inox"),0,0.43,0,w,0.86,d);bloco(g,P("preto"),0,0.865,0,w-0.02,0.01,d-0.02);
  [[-0.13,-0.12],[0.13,-0.12],[-0.13,0.12],[0.13,0.12]].forEach(([a,b])=>bloco(g,mc("#3A3C40",0.5,0.5),a,0.875,b,0.1,0.01,0.1,CIL));bloco(g,P("preto"),0,0.45,d/2+0.003,w-0.08,0.35,0.004);break;
 case"geladeira":bloco(g,P("inox"),0,h/2,0,w,h,d);bloco(g,mc("#9AA1A7",0.4,0.6),0,h*0.66,d/2+0.003,w-0.02,0.008,0.004);bloco(g,mc("#7F868C",0.3,0.8),w/2-0.06,h*0.72,d/2+0.02,0.02,0.3,0.02);break;
 case"maquina":bloco(g,P("branco"),0,h/2,0,w,h,d);bloco(g,mc("#BAC2C8",0.1,0.3),0,0.45,d/2+0.01,0.34,0.02,0.34,CIL).rotation.x=Math.PI/2;break;
 case"gabinete":bloco(g,P("armario"),0,0.37,0.0,w,0.74,d);break;
 case"espelho":bloco(g,P("espelho"),0,1.5,0,w,h,d);break;
 case"box":bloco(g,P("vidro"),0,0.97,0,w,h,0.008);bloco(g,P("inox"),0,1.93,0,w,0.02,0.02);bloco(g,P("inox"),w/2-0.01,0.97,0,0.02,h,0.03);break;
 case"banco":bloco(g,P("madeira"),0,0.21,0,w,0.42,d);bloco(g,P("tecido"),0,0.45,0,w-0.04,0.06,d-0.04);
  [-w/2+0.25,0,w/2-0.25].forEach((u,i)=>bloco(g,P(["destaque","verde","branco"][i]==="verde"?"tecido":["destaque","verde","branco"][i]),u,0.62,-d/2+0.1,0.36,0.3,0.1));break;
 case"jardim_vertical":{const m=new THREE.MeshStandardMaterial({map:texFolhas(),roughness:1});bloco(g,m,0,1.4,0.03,w,h,0.06);break}
 case"cortina":{const n=Math.max(6,Math.round(w/0.12));for(let i=0;i<n;i++){const u=-w/2+(i+0.5)*w/n;bloco(g,P("cortina"),u,h/2+0.02,(i%2?0.02:-0.01),w/n+0.01,h,0.02)}
  bloco(g,P("inox"),0,h+0.04,0,0.022,w+0.1,0.022,CIL).rotation.z=Math.PI/2;break}
 case"parede_destaque":{bloco(g,P("parede_destaque"),0,h/2,0,w,h,0.006);break}
 default:bloco(g,P("branco"),0,h/2,0,w,h,d)}
 g.userData={peca:tipo,papel};return g}
const pecasTour=[];
function montaPecas(){pecasTour.forEach(({g,F})=>F.g.remove(g));pecasTour.length=0;
 andares.forEach(F=>{const A=F.A,g=new THREE.Group();
  (A.fix||[]).forEach(it=>g.add(peca(it,A)));
  if(E_.decorado&&A.mov){A.mov.forEach(it=>g.add(peca(it,A)));
   (A.luz||[]).forEach(([x,y,z,t])=>{const P0=new THREE.Vector2(x,z);if(!(A.ambientes.some(a=>a.unidade===T.decorado.unidade&&dentroPoly(a.poly,x,z))))return;
    if(t==="luminaria"){const p=new THREE.Mesh(CX,mc("#FFFFFF",0.5,0,{emissive:new THREE.Color("#FFF4DD"),emissiveIntensity:0.15}));p.scale.set(0.3,0.03,0.3);p.position.set(x,A.pd-0.02,z);g.add(p)}})}
  F.g.add(g);pecasTour.push({g,F})});
 aplicaPisoDecorado()}
function dentroPoly(poly,x,z){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [xi,zi]=poly[i],[xj,zj]=poly[j];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))c=!c}return c}
// piso do decorado: vinílico amadeirado na sala e nos quartos (como entregue: contrapiso)
const texMadeira=cor=>textura(512,128,(g,w,h)=>{g.fillStyle=cor;g.fillRect(0,0,w,h);for(let r=0;r<4;r++){const y=r*h/4;g.fillStyle="rgba(0,0,0,0.12)";g.fillRect(0,y,w,1.5);
 const off=(r*137)%w;g.fillRect(off,y,1.5,h/4);for(let i=0;i<60;i++){g.strokeStyle=`rgba(${Math.random()<0.5?"60,40,20":"255,240,220"},${0.06+Math.random()*0.08})`;g.beginPath();const yy=y+Math.random()*h/4;g.moveTo(0,yy);g.bezierCurveTo(w*0.3,yy+3,w*0.6,yy-3,w,yy+1);g.stroke()}}},1/1.2,1/0.8);
function aplicaPisoDecorado(){const e=ESTILOS[E_.estilo];const m=new THREE.MeshStandardMaterial({map:texMadeira(e.piso),roughness:0.55});
 tour.forEach((TA,i)=>TA.extra.children.forEach(o=>{if(o.userData.tour!=="piso")return;const a=o.userData.a;
  const dec=E_.decorado&&i===T.decorado.andar&&a.unidade===T.decorado.unidade&&a.tipo==="seca";
  o.material=dec?m:MAT[acabPiso(a)]}))}
// ---------- estado e andares
const S={modo:"casa",andar:-1,parada:-1,pos:new THREE.Vector3(),yaw:0,pitch:0,anim:null};
const iDec=T.decorado.andar;
const nomeCurto=n=>n==="Sub-Solo"?"S":n==="Pavimento Térreo"?"T":n==="Cobertura"?"Cob":n.replace("ºPavimento","º");
el("andares").innerHTML=`<button data-a="-1" aria-pressed="true" title="Prédio inteiro">Prédio</button>`+
 D.andares.map((A,i)=>({A,i})).reverse().map(({A,i})=>`<button data-a="${i}" class="${i===iDec?"dec":""}" aria-pressed="false" title="${esc(A.nome)}">${nomeCurto(A.nome)}</button>`).join("");
function mostraAndares(){
 const iCob=D.andares.findIndex(A=>A.nome==="Cobertura");
 andares.forEach((F,i)=>{let v;if(S.modo==="pessoa")v=true;else v=S.andar<0||i<=S.andar;
  F.g.visible=v;F.g.traverse(o=>{if(o.userData&&o.userData.cobv&&S.modo==="casa"&&S.andar>=0&&S.andar!==iCob)o.visible=false;else if(o.userData&&o.userData.cobv)o.visible=true})});
 document.querySelectorAll("#andares button").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.a===S.andar));
 el("sub").textContent=S.andar<0?"Prédio · vista de fora":(D.andares[S.andar].nome.replace("Pavimento ","").replace("ºPavimento","º andar"))+(S.andar===iDec?" · apartamento decorado":"");
}
function caixaAndar(i){const b=new THREE.Box2();(i<0?D.andares:[D.andares[i]]).forEach(A=>A.ambientes.forEach(a=>(a.poly||[]).forEach(p=>b.expandByPoint(new THREE.Vector2(p[0],p[1])))));return b}

// ---------- câmera: animação suave entre vistas
const ease=t=>t<0.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
function voa(pos,alvo,ms=900,fim){S.anim={t0:performance.now(),ms,p0:camera.position.clone(),a0:controls.target.clone(),p1:pos.clone(),a1:alvo.clone(),fim}}
function vistaCasa(i,ms=900){S.modo="casa";document.body.className="casa";controls.enabled=true;marcaModo();camera.fov=45;camera.updateProjectionMatrix();
 S.andar=i;mostraAndares();const b=caixaAndar(i),c=new THREE.Vector2();b.getCenter(c);const s=new THREE.Vector2();b.getSize(s);
 const y=i<0?6:D.andares[i].z,R=Math.max(s.x,s.y)*(i<0?1.05:0.95)+4;
 voa(new THREE.Vector3(c.x-R*0.55,y+R*0.85,c.y+R*0.75),new THREE.Vector3(c.x,y,c.y),ms)}
el("andares").onclick=e=>{const b=e.target.closest("button");if(!b)return;const i=+b.dataset.a;
 if(S.modo==="pessoa"&&i>=0){vaiPara(i,null);return}vistaCasa(i)};
el("modo").onclick=e=>{const b=e.target.closest("button");if(!b)return;
 if(b.dataset.m==="casa")vistaCasa(S.andar>=0?S.andar:iDec);else entraPessoa()};
const marcaModo=()=>document.querySelectorAll("#modo button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.m===S.modo));

// ---------- primeira pessoa: olhar arrastando, andar com WASD/setas ou o joystick, colisão com as paredes
const OLHO=1.55,RAIO=0.22,VEL=1.5;
function olhaPara(x,z){S.yaw=Math.atan2(-(x-S.pos.x),-(z-S.pos.z));S.pitch=-0.06}
function entraPessoa(i,pos,olhar){
 S.modo="pessoa";document.body.className="pessoa";controls.enabled=false;camera.fov=70;camera.updateProjectionMatrix();marcaModo();
 if(i==null){const p=(T.percurso||[]).find(q=>q.a===(S.andar>=0?S.andar:iDec))||(T.percurso||[])[0];i=p?p.a:iDec;pos=p?p.p:[0,0];olhar=p?p.o:[0,1]}
 S.andar=i;mostraAndares();const y=(D.andares[i]&&D.andares[i].z||0);
 const de=camera.position.clone();S.pos.set(pos[0],y+OLHO,pos[1]);olhaPara(olhar[0],olhar[1]);
 const alvo=S.pos.clone().add(dirOlhar());S.anim={t0:performance.now(),ms:1100,p0:de,a0:controls.target.clone(),p1:S.pos.clone(),a1:alvo,pessoa:true};
 if(!entraPessoa.viu){entraPessoa.viu=true;ajuda()}}
const dirOlhar=()=>new THREE.Vector3(-Math.sin(S.yaw)*Math.cos(S.pitch),Math.sin(S.pitch),-Math.cos(S.yaw)*Math.cos(S.pitch));
function vaiPara(i,pos){// elevador: mesmo ponto no outro andar (na frente da porta do elevador)
 const pe=(T.portas[i]||[]).find(d=>d[6]==="elevador");let p=pos;
 if(!p&&pe){const A=D.andares[i],ai=[pe[7],pe[8]].find(k=>k>=0&&A.ambientes[k].nome!=="Elevador");const s=ai===pe[7]?1:-1;p=[pe[0]-pe[3]*s*1.2,pe[1]+pe[2]*s*1.2];
  entraPessoa(i,p,[pe[0]-pe[3]*s*3,pe[1]+pe[2]*s*3]);return}
 entraPessoa(i,p||[0,0],[0,1])}
const tecla={};addEventListener("keydown",e=>{if(e.target.closest&&e.target.closest("input,select"))return;tecla[e.code]=true;if(S.modo==="pessoa"&&/Arrow|KeyW|KeyA|KeyS|KeyD/.test(e.code))e.preventDefault()});
addEventListener("keyup",e=>{tecla[e.code]=false});addEventListener("blur",()=>{for(const k in tecla)tecla[k]=false});
const joy={x:0,y:0,id:null};
{const j=el("joy"),k=j.querySelector("i");const set=(e)=>{const r=j.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=(e.clientX-cx)/(r.width/2),dy=(e.clientY-cy)/(r.height/2);
  const m=Math.hypot(dx,dy);if(m>1){dx/=m;dy/=m}joy.x=dx;joy.y=dy;k.style.transform=`translate(${dx*34}px,${dy*34}px)`};
 j.addEventListener("pointerdown",e=>{joy.id=e.pointerId;j.setPointerCapture(e.pointerId);set(e)});
 j.addEventListener("pointermove",e=>{if(e.pointerId===joy.id)set(e)});
 const fim=e=>{if(e.pointerId!==joy.id)return;joy.id=null;joy.x=joy.y=0;k.style.transform=""};j.addEventListener("pointerup",fim);j.addEventListener("pointercancel",fim)}
{let arr=null;canvas.addEventListener("pointerdown",e=>{if(S.modo!=="pessoa")return;arr={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)});
 canvas.addEventListener("pointermove",e=>{if(!arr||e.pointerId!==arr.id||S.modo!=="pessoa")return;const k=mob?0.005:0.0035;
  S.yaw+=(e.clientX-arr.x)*k;S.pitch=Math.max(-1.2,Math.min(1.2,S.pitch+(e.clientY-arr.y)*k));arr.x=e.clientX;arr.y=e.clientY});
 const fim=e=>{if(arr&&e.pointerId===arr.id)arr=null};canvas.addEventListener("pointerup",fim);canvas.addEventListener("pointercancel",fim)}
function colide(i){const col=tour[i]?tour[i].col:[];const p=S.pos;
 for(let it=0;it<3;it++)for(const [ax_,az_,bx,bz,ht] of col){const dx=bx-ax_,dz=bz-az_,L2=dx*dx+dz*dz||1e-9;let t=((p.x-ax_)*dx+(p.z-az_)*dz)/L2;t=Math.max(0,Math.min(1,t));
  const cx=ax_+dx*t,cz=az_+dz*t,ex=p.x-cx,ez=p.z-cz,d=Math.hypot(ex,ez),m=ht+RAIO;if(d<m){const k=d>1e-6?(m-d)/d:0;p.x+=ex*k;p.z+=ez*k}}}
function anda(dt){if(S.modo!=="pessoa"||S.anim)return;
 let f=(tecla.KeyW||tecla.ArrowUp?1:0)-(tecla.KeyS||tecla.ArrowDown?1:0)-joy.y,lat=(tecla.KeyD?1:0)-(tecla.KeyA?1:0)+joy.x;
 S.yaw+=((tecla.ArrowLeft?1:0)-(tecla.ArrowRight?1:0))*1.8*dt;
 const m=Math.hypot(f,lat);if(m>1){f/=m;lat/=m}
 if(m>0.02){const v=VEL*(tecla.ShiftLeft?1.8:1)*dt;S.pos.x+=(-Math.sin(S.yaw)*f+Math.cos(S.yaw)*lat)*v;S.pos.z+=(-Math.cos(S.yaw)*f-Math.sin(S.yaw)*lat)*v;colide(S.andar)}
 camera.position.copy(S.pos);camera.lookAt(S.pos.clone().add(dirOlhar()))}
function ajuda(){el("ajudaL").innerHTML=(mob?["Arraste o dedo na tela para olhar em volta.","Use o círculo no canto para andar.","Toque em › para ir à próxima parada do percurso."]:
 ["Arraste com o mouse para olhar em volta.","W A S D ou as setas para andar (Shift: mais rápido).","› e ‹ levam às paradas do percurso; os números à direita trocam de andar pelo elevador."]).map(t=>`<li>${t}</li>`).join("");el("ajuda").classList.add("on")}
el("ajudaOk").onclick=()=>el("ajuda").classList.remove("on");

// ---------- percurso guiado
const P=T.percurso||[];
el("pontos").innerHTML=P.map(()=>"<i></i>").join("");
function parada(k){if(!P.length)return;S.parada=Math.max(0,Math.min(P.length-1,k));const p=P[S.parada];
 el("pt").textContent=p.t;el("px").textContent=p.x||"";[...el("pontos").children].forEach((x,i)=>x.classList.toggle("on",i===S.parada));
 el("ant").disabled=S.parada<=0;el("prox").disabled=S.parada>=P.length-1;entraPessoa(p.a,p.p,p.o)}
el("prox").onclick=()=>parada(S.parada+1);el("ant").onclick=()=>parada(S.parada-1);el("ant").disabled=true;

// ---------- laço
function redim(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
addEventListener("resize",redim);redim();
camera.near=0.05;camera.far=900;camera.updateProjectionMatrix();
let tAnt=performance.now();
(function loop(){requestAnimationFrame(loop);if(document.hidden)return;const t=performance.now(),dt=Math.min(0.05,(t-tAnt)/1000);tAnt=t;
 if(S.anim){const a=S.anim,u=Math.min(1,(t-a.t0)/a.ms),e=ease(u);camera.position.lerpVectors(a.p0,a.p1,e);const alvo=a.a0.clone().lerp(a.a1,e);
  if(a.pessoa)camera.lookAt(alvo);else{controls.target.copy(alvo);controls.update()}
  if(u>=1){S.anim=null;if(!a.pessoa)controls.update();a.fim&&a.fim()}}
 else if(S.modo==="casa")controls.update();else anda(dt);
 renderer.render(scene,camera)})();
// ---------- luz: o sol de Campinas na data de hoje, no horário escolhido; à noite, as luminárias do projeto elétrico
const NORTE=new THREE.Vector3(T.norte[0],0,T.norte[1]).normalize(),LESTE=new THREE.Vector3(-NORTE.z,0,NORTE.x);
const luzes=[];
function montaLuzes(){luzes.forEach(l=>l.parent&&l.parent.remove(l));luzes.length=0;
 const F=andares[T.decorado.andar],A=F.A;
 (A.luz||[]).forEach(([x,y,z,t])=>{if(!A.ambientes.some(a=>a.unidade===T.decorado.unidade&&dentroPoly(a.poly,x,z)))return;
  const l=new THREE.PointLight(0xFFD9A8,t==="arandela"?6:14,0,2);l.position.set(x,t==="arandela"?y-0.05:A.pd-0.12,z);l.visible=false;F.g.add(l);luzes.push(l)})}
function posSol(hora){const lat=THREE.MathUtils.degToRad(T.local.lat),hoje=new Date(),n=Math.floor((hoje-new Date(hoje.getFullYear(),0,0))/864e5);
 const dec=THREE.MathUtils.degToRad(23.44*Math.sin(2*Math.PI*(284+n)/365)),H=THREE.MathUtils.degToRad(15*(hora-12.1));
 const sh=Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(H),h=Math.asin(sh);
 const az=Math.atan2(-Math.sin(H)*Math.cos(dec),Math.sin(dec)*Math.cos(lat)-Math.cos(dec)*Math.sin(lat)*Math.cos(H));
 const dir=NORTE.clone().multiplyScalar(Math.cos(az)).add(LESTE.clone().multiplyScalar(Math.sin(az))).multiplyScalar(Math.cos(h));dir.y=Math.sin(h);return {dir,h}}
const corCeu=(cTop,cHor,cBai)=>{const g=ceu.geometry,p=g.attributes.position,c=g.attributes.color;const T_=new THREE.Color(cTop),Hh=new THREE.Color(cHor),B=new THREE.Color(cBai);
 for(let i=0;i<p.count;i++){const y=p.getY(i)/400,col=y>0?Hh.clone().lerp(T_,Math.pow(y,0.6)):Hh.clone().lerp(B,Math.min(1,-y*4));c.setXYZ(i,col.r,col.g,col.b)}c.needsUpdate=true};
let hemi=null;scene.traverse(o=>{if(o.isHemisphereLight)hemi=o});
function horario(hora){const {dir,h}=posSol(hora),graus=THREE.MathUtils.radToDeg(h);
 const b=caixaLote,cx=(b.min.x+b.max.x)/2,cz=(b.min.y+b.max.y)/2;sol.target.position.set(cx,0,cz);sol.position.set(cx+dir.x*60,Math.max(dir.y,0.02)*60,cz+dir.z*60);
 const dia=THREE.MathUtils.smoothstep(graus,-4,10),ouro=1-THREE.MathUtils.smoothstep(graus,4,22);
 sol.intensity=2.8*THREE.MathUtils.smoothstep(graus,-1,8);sol.color.setRGB(1,0.93-0.25*ouro,0.85-0.45*ouro);
 hemi.intensity=0.25+0.9*dia;hemi.color.setRGB(0.55+0.4*dia,0.6+0.35*dia,0.75+0.18*dia);
 const noite=graus<2;luzes.forEach(l=>l.visible=noite);
 MAT.vidro.emissive.set(noite?0xFFC98A:0x000000);MAT.vidro.emissiveIntensity=noite?0.9:0;MAT.vidro.opacity=noite?0.55:0.22;
 ambiente.intensity=0.08+0.27*dia;
 scene.traverse(o=>{if(o.isMesh&&o.userData.abajur){o.material.emissiveIntensity=noite?1.2:0}});
 renderer.toneMappingExposure=noite?1.25:1.08;
 if(graus>12)corCeu(0x6E9BD0,0xDCE6EE,0xB9B3A8);else if(graus>-2){const k=THREE.MathUtils.smoothstep(graus,-2,12);
  corCeu(new THREE.Color(0x2E4A7A).lerp(new THREE.Color(0x6E9BD0),k),new THREE.Color(0xF2A35E).lerp(new THREE.Color(0xDCE6EE),k),0x8A8076)}
 else corCeu(0x0B1430,0x1E2A4A,0x2A2A30);
 const hh=Math.floor(hora),mm=Math.round((hora-hh)*60);el("horaV").textContent=`${hh}:${String(mm).padStart(2,"0")}`;el("horaI").textContent=noite?"☾":"☀"}
el("hora").addEventListener("input",e=>horario(+e.target.value));
// ---------- como entregue × decorado, e o estilo do decorado
el("estilo").innerHTML=Object.entries(ESTILOS).map(([k,e])=>`<button data-e="${k}" aria-pressed="${k===E_.estilo}">${e.nome.split(" ")[0]}</button>`).join("");
function marcaAcab(){document.querySelectorAll("#acab button").forEach(b=>b.setAttribute("aria-pressed",(b.dataset.v==="decorado")===E_.decorado));
 document.querySelectorAll("#estilo button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.e===E_.estilo));
 el("estilo").hidden=!E_.decorado;const av=el("aviso");av.hidden=!E_.decorado;
 av.textContent=E_.decorado?`Decorado (${ESTILOS[E_.estilo].nome}), no apartamento ${T.decorado.unidade.replace("Unidade ","")} do ${D.andares[T.decorado.andar].nome.replace("ºPavimento","º andar")}: imagem ilustrativa. Móveis, decoração e revestimentos do decorado não fazem parte do contrato.`:""}
el("acab").onclick=e=>{const b=e.target.closest("button");if(!b)return;E_.decorado=b.dataset.v==="decorado";montaPecas();marcaAcab();horario(+el("hora").value)};
el("estilo").onclick=e=>{const b=e.target.closest("button");if(!b)return;E_.estilo=b.dataset.e;montaPecas();marcaAcab();horario(+el("hora").value)};
montaPecas();montaLuzes();marcaAcab();horario(10);mostraAndares();vistaCasa(-1,10);
