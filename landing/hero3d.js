/* v64.25 소개 화면(index.html) 히어로의 3D 무대 「콕냥의 마감 청소」 — 사용 전(밤 책상) → 쓱, 쓱, 쓱 → 사용 후(브리핑)
   index.html 이 vendor/three-r160.min.js 다음에 필요할 때만 불러온다. 실패하면 landing/hero-*.webp 가 그대로 남는다.
   window.kok3d = { root, low, after, ready(show), lit(on), fail() } · 금액은 전부 예시 */
(() => {
if (!window.THREE || !window.kok3d) return;
const UI = window.kok3d, root = UI.root, low = UI.low;
let dpr = Math.min(low ? 1.5 : innerWidth < 760 ? 1.75 : 2, devicePixelRatio);
/* 공통 도구: 색, 움직임, 종이 그림, 콕냥, 카메라 */
const C = { paper:'#f4f1ec', cream:'#eae6df', ink:'#1e1c18', brass:'#b89a6a', apricot:'#e7a17a', sage:'#93a98b', butter:'#f7e9d2', card:'#fffdf9', muted:'#6b665d' };
const V = (x,y,z) => new THREE.Vector3(x,y,z), Q = (x,y,z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x,y,z));
const nap = (ms=0) => new Promise(r=>setTimeout(r,ms));
let seed = 7; const rnd = (a=0,b=1) => { seed = (seed*16807)%2147483647; return a+(b-a)*(seed/2147483647); };
const pick = a => a[Math.floor(rnd(0,a.length))];
const JUA = 'Jua, "Apple SD Gothic Neo", sans-serif', PEN = 'Gaegu, Jua, cursive', GO = 'Pretendard, "Apple SD Gothic Neo", sans-serif';
// 예시 금액: 이익률 32%가 숫자와 맞도록 계산한 값
const BRIEF = [['오늘 매출',1284000,'카드 · 현금 · 배달 모두 더해서'],['오늘 순이익',412000,'매출 100원 중 32원이 남았어요'],['입금예정액',968500,'내일 통장에 들어올 돈']];
const won = n => Math.round(n).toLocaleString('ko-KR')+'원';

/* ---- 움직임 ---- */
const E = { io:k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2, out:k=>1-Math.pow(1-k,3), in:k=>k*k*k, lin:k=>k,
  back:k=>1+2.2*Math.pow(k-1,3)+1.2*Math.pow(k-1,2) };
// 용수철: 목표(t)로 튕기며 따라간다
const springs=[]; function spring(k=170,c=15) { const s={ x:0,v:0,t:0,k,c }; springs.push(s); return s; }
let clock = 0; const jobs = [];
function run(key, d, delay, fn, ease=E.io, begin) { jobs.push({ key, t0:clock+delay, d, fn, ease, begin }); }
const stop = key => { for (let i=jobs.length;i--;) if (jobs[i].key===key) jobs.splice(i,1); };
function to(o, vals, d, delay=0, ease=E.io) { let a; run(o,d,delay,k=>{ for (const n in vals) o[n]=a[n]+(vals[n]-a[n])*k; },ease,()=>{ a={}; for (const n in vals) a[n]=o[n]; }); }
function tint(col, hex, d, delay=0) { let a; const b=new THREE.Color(hex); run(col,d,delay,k=>col.copy(a).lerp(b,k),E.io,()=>a=col.clone()); }
// 휘어진 길을 따라 돌면서 날아가기
function fly(o, p, q, { via, d=.9, delay=0, spin=0, s=1, ease=E.io, hide=false }={}) {
  let p0,q0,s0,v; const ax=V(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize(), r=new THREE.Quaternion();
  run(o,d,delay,k=>{ const m=1-k;
    o.position.set(0,0,0).addScaledVector(p0,m*m).addScaledVector(v,2*m*k).addScaledVector(p,k*k);
    o.quaternion.slerpQuaternions(q0,q,k).premultiply(r.setFromAxisAngle(ax,spin*Math.PI*2*k)); o.scale.setScalar(s0+(s-s0)*k);
    if (hide&&k>=1) o.visible=false;
  },ease,()=>{ o.visible=true; p0=o.position.clone(); q0=o.quaternion.clone(); s0=o.scale.x; v=via||p0.clone().lerp(p,.5); });
}
function advance(dt) { clock+=dt; for (let i=0;i<4;i++) for (const s of springs) { s.v+=((s.t-s.x)*s.k-s.v*s.c)*dt/4; s.x+=s.v*dt/4; } for (const j of jobs.slice()) { if (clock<j.t0||!jobs.includes(j)) continue; if (j.begin) { j.begin(); j.begin=null; }
  const k=Math.min(1,(clock-j.t0)/j.d); j.fn(k>=1?1:j.ease(k)); if (k>=1) jobs.splice(jobs.indexOf(j),1); } }

/* ---- 무대와 카메라 ---- */
let renderer, scene, camera; const view = { x:0,y:0,z:0,w:6,h:4,yaw:0,pitch:.4 }, ptr = { x:0,y:0,dx:0,dy:0,down:false,moved:0 };
const stageEl = root.querySelector('.k3-scene'), ticks = [], taps = new Map();
// 부드러운 그림자: 물체에 가까우면 또렷하고 멀수록 번진다 (두 조명 모두 near 2, far 26)
{ const s=THREE.ShaderChunk, n='shadowmap_pars_fragment', a=s[n].indexOf('#if defined( SHADOWMAP_TYPE_PCF )'), b=s[n].indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )');
  if (a>0&&b>a) s[n]=s[n].slice(0,a)+`#if defined( SHADOWMAP_TYPE_PCF )
  { vec2 tx=shadowRadius/shadowMapSize; float an=6.2832*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))), bd=0., bn=0.;
    #define LIN(z) (52./(26.-(z)*24.))
    for (int i=0;i<8;i++) { float r=sqrt((float(i)+.5)/8.), t=float(i)*2.4+an, d=unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy+vec2(cos(t),sin(t))*r*tx*7.)); if (d<shadowCoord.z) { bd+=LIN(d); bn+=1.; } }
    if (bn>0.) { bd/=bn; float w=clamp((LIN(shadowCoord.z)-bd)/bd*26.,.9,9.); shadow=0.; for (int i=0;i<16;i++) { float r=sqrt((float(i)+.5)/16.), t=float(i)*2.4+an; shadow+=texture2DCompare(shadowMap,shadowCoord.xy+vec2(cos(t),sin(t))*r*tx*w,shadowCoord.z); } shadow/=16.; } }
`+s[n].slice(b); }
// 필름 톤: 대비와 채도를 조금 살린다
{ const s=THREE.ShaderChunk, n='tonemapping_pars_fragment'; s[n]=s[n].replace('color = AgXOutsetMatrix * color;','color=pow(max(color,vec3(0.)),vec3(1.22)); { float l=dot(color,vec3(.2126,.7152,.0722)); color=l+(color-l)*1.32; } color = AgXOutsetMatrix * color;'); }
function begin(fov=28) {
  renderer = new THREE.WebGLRenderer({ canvas:root.querySelector('canvas'), antialias:true, powerPreference:'high-performance' });
  renderer.setPixelRatio(dpr); renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFShadowMap; renderer.shadowMap.autoUpdate=true; renderer.toneMapping=THREE.AgXToneMapping;
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(fov,1,.1,300);
  const cv=renderer.domElement;
  cv.addEventListener('pointerdown',e=>{ ptr.down=true; ptr.moved=0; ptr.lx=e.clientX; ptr.ly=e.clientY; });
  addEventListener('pointermove',e=>{ ptr.x=e.clientX/innerWidth*2-1; ptr.y=e.clientY/innerHeight*2-1;
    if (ptr.down) { const a=e.clientX-ptr.lx,b=e.clientY-ptr.ly; ptr.dx=THREE.MathUtils.clamp(ptr.dx-a*.004,-.6,.6); ptr.dy=THREE.MathUtils.clamp(ptr.dy+b*.003,-.2,.3); ptr.moved+=Math.abs(a)+Math.abs(b); ptr.lx=e.clientX; ptr.ly=e.clientY; } });
  addEventListener('pointerup',e=>{ if (ptr.down&&ptr.moved<8&&e.target===cv) tap(e); ptr.down=false; }); addEventListener('pointercancel',()=>ptr.down=false);
}
function tap(e) { const b=renderer.domElement.getBoundingClientRect(), r=new THREE.Raycaster();
  r.setFromCamera(new THREE.Vector2((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2),camera);
  for (const h of r.intersectObjects(scene.children,true)) { let o=h.object; while (o) { if (taps.has(o)) return taps.get(o)(); o=o.parent; } if (h.object.material?.isMeshPhysicalMaterial) continue; return; } }
let px=0,py=0,W=0,H=0;
function place() {
  const cv=renderer.domElement, w=cv.clientWidth, h=cv.clientHeight; if (w!==W||h!==H) { W=w; H=h; renderer.setSize(w,h,false); }
  const c=cv.getBoundingClientRect(), s=stageEl.getBoundingClientRect(), t=Math.tan(camera.fov*Math.PI/360);
  const d=Math.max(view.h/2/t*(h/s.height), view.w/2/t/(w/h)*(w/s.width));
  if (!ptr.down) { ptr.dx*=.94; ptr.dy*=.94; }
  px+=(ptr.x-px)*.05; py+=(ptr.y-py)*.05;
  const yaw=view.yaw+px*.07+ptr.dx, pit=Math.max(.02,view.pitch-py*.03+ptr.dy);
  camera.position.set(view.x+Math.sin(yaw)*Math.cos(pit)*d, view.y+Math.sin(pit)*d, view.z+Math.cos(yaw)*Math.cos(pit)*d);
  camera.lookAt(view.x,view.y,view.z); camera.aspect=w/h;
  camera.setViewOffset(w,h,w/2-(s.left-c.left+s.width/2),h/2-(s.top-c.top+s.height/2),w,h);
}
let last=0, auto=true;
function frame(dt) { advance(dt); for (const f of ticks) f(clock,dt); place(); renderer.render(scene,camera); }
let slow=0, slowT=0, raf=0, seen=true, dead=false;
function loop(t) {
  raf=0; if (dead||!seen||document.hidden) { last=0; return; } raf=requestAnimationFrame(loop);
  const gap=last?t-last:0; if (last&&gap<(jobs.length||ptr.down?15:30)) return; // 쉬는 동안은 30fps 로 배터리를 아낀다
  if (gap&&jobs.length) { slow=slow*.9+Math.min(gap,400)*.1;
    if (slow>26&&dpr>1) { dpr=Math.max(1,dpr-.3); renderer.setPixelRatio(dpr); W=0; slow=16; }
    slowT=slow>90?slowT+gap:0; if (slowT>1500) return quit(); }
  last=t; frame(Math.min(.1,gap/1000));
}
const wake=()=>{ if (!raf&&!dead&&seen&&!document.hidden) { last=0; raf=requestAnimationFrame(loop); } };
function quit() { if (dead) return; dead=true; cancelAnimationFrame(raf); UI.fail(); try { renderer.dispose(); renderer.forceContextLoss(); } catch (e) {} }

/* ---- 화면 단추는 index.html 이 맡고, 여기서는 장면만 움직인다 ---- */
let after=false, show=()=>{}; const wire=f=>{ show=f; };
// 3D 가 준비되기 전에 이미 [사용 후]를 눌렀으면 끝 장면까지 그리지 않고 감아 둔다
function rewind(v) { after=v; show(v); for (let i=0;i<270;i++) { advance(1/30); for (const f of ticks) f(clock,1/30); } }

/* ---- 재질과 모양 ---- */
let toon=null, clay=(c,o={})=>toon?new THREE.MeshToonMaterial({ color:c, gradientMap:toon, ...o }):new THREE.MeshStandardMaterial({ color:c, roughness:.72, ...o });
function mesh(g,m,x=0,y=0,z=0,par) { const o=new THREE.Mesh(g,typeof m==='string'?clay(m):m); o.position.set(x,y,z); o.castShadow=o.receiveShadow=true; if (par) par.add(o); return o; }
function rrect(w,h,r) { const s=new THREE.Shape(),x=w/2,y=h/2; s.moveTo(-x+r,-y); s.lineTo(x-r,-y); s.absarc(x-r,-y+r,r,-Math.PI/2,0); s.lineTo(x,y-r); s.absarc(x-r,y-r,r,0,Math.PI/2); s.lineTo(-x+r,y); s.absarc(-x+r,y-r,r,Math.PI/2,Math.PI); s.lineTo(-x,-y+r); s.absarc(-x+r,-y+r,r,Math.PI,Math.PI*1.5); return s; }
function slab(w,h,d,r=.1,b=.03) { const g=new THREE.ExtrudeGeometry(rrect(w-2*b,h-2*b,Math.max(.01,r-b)),{ depth:d-2*b, bevelThickness:b, bevelSize:b, bevelSegments:4, curveSegments:10 }); g.translate(0,0,-(d-2*b)/2); return g; }
function plate(w,h,r) { const g=new THREE.ShapeGeometry(rrect(w,h,r),12), p=g.attributes.position, u=g.attributes.uv; for (let i=0;i<p.count;i++) u.setXY(i,p.getX(i)/w+.5,p.getY(i)/h+.5); return g; }
function canvas(w,h) { const c=document.createElement('canvas'); c.width=w; c.height=h; return [c,c.getContext('2d')]; }
function tex(c) { const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; return t; }

/* ---- 종이 그림 ---- */
const N = () => (Math.floor(rnd(3,98))*1000+pick([0,500,900])).toLocaleString('ko-KR');
function receiptArt(i) { const [c,g]=canvas(256,560); g.fillStyle='#fffdf8'; g.fillRect(0,0,256,560); g.fillStyle=C.ink; g.textAlign='center'; g.font='34px '+JUA; g.fillText(['영수증','카드전표','식자재마트','포장용기'][i%4],128,52);
  g.font='500 17px '+GO; g.fillText('12월 24일  21:'+(10+i*7),128,82); g.setLineDash([6,5]); g.strokeStyle=C.ink; g.lineWidth=2; const ln=y=>{ g.beginPath(); g.moveTo(18,y); g.lineTo(238,y); g.stroke(); }; ln(98);
  g.font='500 20px '+GO; const it=[['양파','대파','계란 30구','식용유','간장','밀가루'],['치즈버거','감자튀김','콜라','새우버거','수제청','커피'],['상추','토마토','고기 5kg','버터','피클','우유'],['포장 봉투','종이컵','냅킨','용기 100개','빨대','스티커']][i%4];
  it.forEach((t,k)=>{ g.textAlign='left'; g.fillText(t,20,134+k*36); g.textAlign='right'; g.fillText(N(),236,134+k*36); }); ln(342); g.font='28px '+JUA; g.textAlign='left'; g.fillText('합계',20,384); g.textAlign='right'; g.fillText(N(),236,384); ln(404);
  g.setLineDash([]); for (let x=34;x<222;) { const w=rnd(2,6); g.fillRect(x,430,w,66); x+=w+rnd(2,6); } g.textAlign='center'; g.font='500 16px '+GO; g.fillText('감사합니다',128,526); return c; }
function sheetArt(i) { const [c,g]=canvas(512,680), col=[C.apricot,C.sage,C.brass][i%3]; g.fillStyle='#fffdf9'; g.fillRect(0,0,512,680); g.fillStyle=col; g.fillRect(0,0,512,96); g.fillStyle=C.ink; g.font='46px '+JUA; g.fillText(['배달앱 정산표','카드 입금 내역','거래명세서'][i%3],28,64);
  g.font='500 21px '+GO; const h=[['날짜','주문','수수료','입금'],['날짜','카드','수수료','입금'],['품목','수량','단가','금액']][i%3]; h.forEach((t,k)=>g.fillText(t,28+k*122,138)); g.strokeStyle='#cfc9bd'; g.lineWidth=2;
  for (let r=0;r<13;r++) { const y=156+r*36; g.beginPath(); g.moveTo(20,y); g.lineTo(492,y); g.stroke(); g.fillStyle='#4b463e'; [i%3===2?pick(['양파','대파','고기','용기']):'12/'+(12+r),i%3===2?Math.floor(rnd(1,20)):N(),N(),N()].forEach((t,k)=>g.fillText(t,28+k*122,y+27)); }
  g.strokeStyle='#c4553a'; g.lineWidth=5; g.beginPath(); g.ellipse(390,156+36*(5+i)+18,72,24,-.05,0,7); g.stroke(); g.fillStyle='#c4553a'; g.font='44px '+PEN; g.fillText('이거 맞나??',300,156+36*(7+i)+22); return c; }
const NOTES=['월세 25일!','외상 3만원','양파 주문','입금 언제?','알바비 토요일','카드값 확인','세금 신고!!','가스비 냈나?'];
function noteArt(i) { const [c,g]=canvas(256,256); g.fillStyle=['#ffe08a','#f6b795','#c3d6b8','#f7d9e0'][i%4]; g.fillRect(0,0,256,256); g.fillStyle='rgba(30,28,24,.07)'; g.fillRect(0,0,256,34); g.fillStyle=C.ink; g.font='62px '+PEN; g.textAlign='center'; const w=NOTES[i%8].split(' '); w.forEach((t,k)=>g.fillText(t,128,w.length>1?120+k*66:152)); return c; }
function memoArt(i) { const [c,g]=canvas(400,520); g.fillStyle='#fdf6e6'; g.fillRect(0,0,400,520); g.strokeStyle='#d9cdb4'; g.lineWidth=2; for (let y=90;y<510;y+=46) { g.beginPath(); g.moveTo(0,y); g.lineTo(400,y); g.stroke(); } g.strokeStyle='#e7a17a'; g.beginPath(); g.moveTo(48,0); g.lineTo(48,520); g.stroke();
  g.fillStyle=C.ink; g.font='50px '+PEN; ['오늘 판 거','현금 31만','카드 ???','배달 다시 계산','- 재료비','- 수수료','남은 돈은..?'].forEach((t,k)=>g.fillText(t,64,82+k*62)); g.strokeStyle='#c4553a'; g.lineWidth=5; g.beginPath(); g.moveTo(60,190); g.lineTo(200,176); g.stroke(); return c; }
const PILE={ value:-9 }; // 이 x보다 왼쪽은 이미 치운 자리
function shade(m,frag) { m.onBeforeCompile=s=>{ s.uniforms.swept=PILE; s.vertexShader='varying vec3 vWP;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader=`varying vec3 vWP; uniform float swept; float hill(vec2 p,vec2 c,float R,float H){ return H*clamp((1.12-length((p-c)/vec2(1.,.8))/R)/.85,0.,1.); } float pileH(vec2 p){ return max(hill(p,vec2(-.15,-.3),1.35,1.25),max(hill(p,vec2(-1.95,.35),.9,.75),hill(p,vec2(1.65,.2),.95,.85))); } float pileK(float x){ return smoothstep(swept-.5,swept+.5,x); }\n`+s.fragmentShader.replace('#include <map_fragment>',frag); }; }
let ART, edge=0; const KIND={ receipt:[.5,1.09], sheet:[1.02,1.355], note:[.52,.52], memo:[.8,1.04] };
function makeArt() { const m=c=>{ if (edge) { const g=c.getContext('2d'); g.setLineDash([]); g.strokeStyle='#5a5145'; g.lineWidth=edge*c.width/256; g.strokeRect(0,0,c.width,c.height); } const x=clay('#ffffff',{ map:tex(c), side:THREE.DoubleSide, ...(toon?{}:{ roughness:.86, envMapIntensity:.5, emissive:'#ffb878', emissiveIntensity:.035 }) }); shade(x,'#include <map_fragment>\nif(!gl_FrontFacing) diffuseColor.rgb=vec3(.95,.85,.70);\ndiffuseColor.rgb*=mix(vec3(1.),mix(vec3(.30,.22,.17),vec3(1.),smoothstep(-.42,.04,vWP.y-pileH(vWP.xz))),pileK(vWP.x));'); return x; };
  ART={ receipt:[0,1,2,3].map(i=>m(receiptArt(i))), sheet:[0,1,2].map(i=>m(sheetArt(i))), note:[0,1,2,3,4,5,6,7].map(i=>m(noteArt(i))), memo:[m(memoArt(0))] };
  for (const k in KIND) { const [w,h]=KIND[k]; KIND[k].geo=[.0,.06,.14,-.08].map((b,j)=>{ const g=new THREE.PlaneGeometry(w,h,6,10), p=g.attributes.position; for (let i=0;i<p.count;i++) { const x=p.getX(i)/w,y=p.getY(i)/h; p.setZ(i,b*(k==='receipt'?Math.pow(Math.abs(y)*2,2.2)*1.3:(x*x+y*y)*2)+Math.sin(x*7+y*9+j)*.006); } g.computeVertexNormals(); return g; }); } }
function paper(kind,i,par=scene) { const o=mesh(KIND[kind].geo[i%4],ART[kind][i%ART[kind].length],0,0,0,par); return o; }

/* ---- 콕냥: 앱 아이콘처럼 머리 위 조종사 안경, 살구색 목도리 ---- */
function makeCat() {
  const [fc,fx]=canvas(256,256); { const d=fx.createImageData(256,256); for (let i=0;i<d.data.length;i+=4) { const v=110+Math.random()*145; d.data[i]=d.data[i+1]=d.data[i+2]=v; d.data[i+3]=255; } fx.putImageData(d,0,0); } const fb=new THREE.CanvasTexture(fc); fb.wrapS=fb.wrapT=THREE.RepeatWrapping; fb.repeat.set(3,2);
  const g=new THREE.Group(), fur=new THREE.MeshPhysicalMaterial({ color:'#f6ece0', roughness:.92, bumpMap:fb, bumpScale:.22, sheen:.6, sheenRoughness:.45, sheenColor:new THREE.Color('#ffe9d2') }), ink=C.ink, P={ root:g, run:0, wave:0, mood:0, look:0, lookX:0, sq:spring(260,13), happy:[], brows:[], cheeks:[] };
  const body=P.body=new THREE.Group(); g.add(body);
  const bg=new THREE.SphereGeometry(.31,32,24); bg.scale(1,1.12,.9); mesh(bg,fur,0,.4,0,body);
  const limb=(x,y,z,r,l)=>{ const p=new THREE.Group(); p.position.set(x,y,z); body.add(p); const c=new THREE.CapsuleGeometry(r,l,6,14); c.translate(0,-l/2,0); mesh(c,fur,0,0,0,p); return p; };
  P.legL=limb(-.15,.16,.04,.1,.06); P.legR=limb(.15,.16,.04,.1,.06); P.armL=limb(-.27,.54,.06,.08,.16); P.armR=limb(.27,.54,.06,.08,.16); P.armL.rotation.z=-.5; P.armR.rotation.z=.5;
  const tc=new THREE.CatmullRomCurve3([V(0,0,0),V(.12,.02,-.16),V(.34,.12,-.2),V(.44,.32,-.16),V(.34,.48,-.14),V(.24,.42,-.14)]); P.tail=new THREE.Group(); P.tail.position.set(.05,.24,-.2); body.add(P.tail); mesh(new THREE.TubeGeometry(tc,30,.06,12),fur,0,0,0,P.tail); mesh(new THREE.SphereGeometry(.06,12,10),fur,.24,.42,-.14,P.tail);
  const sc=new THREE.TorusGeometry(.225,.08,14,36); sc.rotateX(Math.PI/2); sc.scale(1.05,.9,1); mesh(sc,C.apricot,0,.68,0,body);
  P.scarf=new THREE.Group(); P.scarf.position.set(.16,.66,.2); body.add(P.scarf); const st=slab(.14,.3,.05,.04,.015); st.translate(0,-.15,0); mesh(st,C.apricot,0,0,.03,P.scarf).rotation.z=.25; const s2=slab(.12,.22,.05,.04,.015); s2.translate(0,-.11,0); mesh(s2,'#d98a60',.03,0,.0,P.scarf).rotation.z=.75;
  const hd=P.head=new THREE.Group(); hd.position.set(0,1.05,0); body.add(hd); const rx=.5,ry=.42,rz=.43, sz=(x,y)=>rz*Math.sqrt(Math.max(0,1-(x/rx)**2-(y/ry)**2));
  const hg=new THREE.SphereGeometry(1,40,30); hg.scale(rx,ry,rz); mesh(hg,fur,0,0,0,hd);
  for (const s of [-1,1]) {
    const eg=new THREE.LatheGeometry([[0,.3],[.035,.285],[.075,.22],[.16,.02],[.17,-.06],[0,-.08]].reverse().map(a=>new THREE.Vector2(...a)),24); eg.scale(1.05,1,.6); const e=mesh(eg,fur,s*.31,.33,0,hd); e.rotation.z=-s*.36;
    const ig=new THREE.ConeGeometry(.085,.17,20); ig.scale(1,1,.35); const n=mesh(ig,C.apricot,0,.1,.075,e); n.rotation.x=-.24; n.userData.noline=true;
    const eye=mesh(new THREE.SphereGeometry(.052,18,14),clay('#0d0a08',{ roughness:.3, envMapIntensity:.5 }),s*.165,-.05,sz(.165,-.05)-.008,hd); eye.scale.set(.9,1.15,.5); eye.userData.noline=true; (P.eyes??=[]).push(eye); const ha=mesh(new THREE.TorusGeometry(.05,.0135,8,20,Math.PI),ink,s*.165,-.07,sz(.165,-.05)+.004,hd); ha.rotation.y=s*.3; ha.visible=false; P.happy.push(ha); const bw=mesh(new THREE.CapsuleGeometry(.0105,.07,4,8),ink,s*.155,.035,sz(.155,.035)+.006,hd); bw.rotation.z=Math.PI/2+s*.38; bw.visible=false; P.brows.push(bw); const hl=mesh(new THREE.SphereGeometry(.017,10,8),new THREE.MeshBasicMaterial({ color:'#fff' }),.016,.02,.045,eye); hl.userData.noline=true;
    const bl=mesh(new THREE.CircleGeometry(.055,20),new THREE.MeshBasicMaterial({ color:'#f3b79a', transparent:true, opacity:.75, toneMapped:false }),s*.285,-.14,sz(.285,-.14)+.008,hd); bl.rotation.y=s*.68; bl.rotation.x=.3; bl.userData.noline=true; bl.castShadow=false; P.cheeks.push(bl);
    const m=mesh(new THREE.TorusGeometry(.034,.0095,8,16,Math.PI),ink,s*.034,-.148,sz(.034,-.16)+.002,hd); m.rotation.z=Math.PI; m.userData.noline=true;
    for (const k of [-1,0,1]) { const w=mesh(new THREE.CapsuleGeometry(.008,.2,4,6),ink,s*.52,-.09+k*.055,.17,hd); w.rotation.z=Math.PI/2+s*k*-.16; w.rotation.y=s*.5; w.userData.noline=true; }
  }
  const nose=mesh(new THREE.SphereGeometry(.024,12,10),'#d98a60',0,-.115,sz(0,-.115)+.004,hd); nose.scale.set(1.3,.8,.6); nose.userData.noline=true;
  const go=P.goggles=new THREE.Group(); hd.add(go); const gy=.2, k=Math.sqrt(1-(gy/ry)**2), sg=new THREE.TorusGeometry(1,.034,10,60); sg.rotateX(Math.PI/2); sg.scale(rx*k+.0,1.5,rz*k+.0); mesh(sg,ink,0,gy,0,go).userData.noline=true;
  for (const s of [-1,1]) { const p=new THREE.Group(); p.position.set(s*.155,gy,sz(.155,gy)+.035); p.rotation.set(-.42,s*.34,0,'YXZ'); go.add(p); const cup=new THREE.CylinderGeometry(.128,.135,.08,30); cup.rotateX(Math.PI/2); mesh(cup,ink,0,0,-.03,p); mesh(new THREE.TorusGeometry(.122,.027,12,36),clay('#c9a36a',{ metalness:.9, roughness:.24 }),0,0,.015,p); const l=new THREE.SphereGeometry(.118,24,16); l.scale(1,1,.3); mesh(l,new THREE.MeshPhysicalMaterial({ color:'#d99c4e', roughness:.12, clearcoat:1, clearcoatRoughness:.05 }),0,0,.012,p).userData.noline=true; const gl=mesh(new THREE.CircleGeometry(.024,14),new THREE.MeshBasicMaterial({ color:'#fff' }),-.04,.042,.05,p); gl.userData.noline=true; }
  const bz=mesh(new THREE.CapsuleGeometry(.02,.05,4,8),clay(C.brass),0,gy,sz(0,gy)+.045,go); bz.rotation.z=Math.PI/2;
  P.hop=()=>{ stop(P.body.position); const y=P.body.position; P.sq.v-=3; P.mood=2; run(y,.5,.1,k=>{ y.y=Math.sin(k*Math.PI)*.4; if (k>=1) P.sq.v-=4; },E.lin); run(y,.01,1.6,()=>P.mood=0); };
  P.tick=t=>{ const r=P.run, s=Math.sin(t*17), q=P.sq.x; body.scale.set(1-q*.55,1+q,1-q*.55); hd.rotation.y=P.look+Math.sin(t*.9)*.05; hd.rotation.x=P.lookX; P.happy.forEach(e=>e.visible=P.mood===2); P.brows.forEach(e=>e.visible=P.mood===1); P.eyes.forEach(e=>e.visible=P.mood!==2); P.cheeks.forEach(e=>e.material.opacity=P.mood===2?1:.6); P.legL.rotation.x=s*r*.9; P.legR.rotation.x=-s*r*.9; hd.rotation.z=Math.sin(t*1.7)*.045+s*r*.05; hd.position.y=1.05+Math.sin(t*2.3)*.008+Math.abs(s)*r*.03; P.tail.rotation.y=Math.sin(t*2.1)*.35; P.scarf.rotation.x=-.05+r*-.9+Math.sin(t*3)*.05;
    if (P.wave) P.armR.rotation.z=.5+P.wave*(2+Math.sin(t*9)*.28); const b=P.mood===1?.82:(t%3.7)<.13?.12:1.15; P.eyes.forEach(e=>e.scale.y=b); }; ticks.push(P.tick); return P; }

/* ---- 콕핏 브리핑 화면 ---- */
function rr(g,x,y,w,h,r,f) { g.beginPath(); g.roundRect(x,y,w,h,r); g.fillStyle=f; g.fill(); }
const logo=new Image(); logo.src='icons/kok-icon.svg';
async function boot(main) {
  const all='영수증카드전표식자재마트포장용기합계배달앱정산표입금내역거래명세서오늘의브리핑매출순이익예정액월세외상만원양파주문언제알바비토요일값확인신고가스냈나0123456789,.!?%';
  try { await Promise.race([Promise.all([...['40px Jua','40px Gaegu','500 20px Pretendard','600 20px Pretendard'].map(f=>document.fonts.load(f,all)),logo.decode()]),nap(4000)]); } catch (e) {}
  try {
    await main(); renderer.domElement.addEventListener('webglcontextlost',quit);
    if (UI.after) rewind(true); place(); if (renderer.extensions.has('KHR_parallel_shader_compile')) await renderer.compileAsync(scene,camera);
    if (UI.after!==after) rewind(UI.after); // 셰이더를 준비하는 사이에 눌렀을 때
    frame(0); new IntersectionObserver(e=>{ seen=e[e.length-1].isIntersecting; wake(); }).observe(root); document.addEventListener('visibilitychange',wake);
    UI.ready(v=>{ after=v; slow=16; slowT=0; show(v); wake(); }); wake();
  } catch (e) { console.warn('3D 무대를 띄우지 못해 정지 이미지로 보여 줍니다',e); if (renderer) quit(); else UI.fail(); }
}

/* ---- 장면 ---- */
boot(async()=>{
  const port=true, TAU=Math.PI*2, clamp=THREE.MathUtils.clamp; begin(24); renderer.toneMappingExposure=1.5; scene.background=new THREE.Color('#1b1511');
  // 반사용 환경: 큰 창과 조명판이 은은하게 비친다
  { const s=new THREE.Scene(), b=(c,x,y,z,w,h,d)=>{ const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({ color:new THREE.Color(...c), side:THREE.DoubleSide })); m.position.set(x,y,z); s.add(m); }; b([.5,.42,.34],0,0,0,24,16,24); b([7,6.2,5],-9,4,5,.2,6,2.6); b([7,6.2,5],-9,4,8.4,.2,6,2.6); b([2.4,2.1,1.8],8,3,3,.2,7,4); b([2,1.8,1.5],0,7.5,1,9,.2,5); b([.2,.13,.09],0,-6,0,24,.2,24); const pm=new THREE.PMREMGenerator(renderer); scene.environment=pm.fromScene(s,.02).texture; }
  const hemi=new THREE.HemisphereLight('#ffe6cc','#6b4a35',.09); scene.add(hemi);
  const spot=(c,i,ang,pen,p,t,map)=>{ const l=new THREE.SpotLight(c,i,0,ang,pen,1.5); l.position.copy(p); l.target.position.copy(t); l.castShadow=true; l.shadow.mapSize.setScalar(low?1024:2048); l.shadow.bias=-.0006; l.shadow.normalBias=.022; l.shadow.radius=3; l.shadow.camera.near=2; l.shadow.camera.far=26; if (map) l.map=map; scene.add(l,l.target); return l; };
  const lampL=spot('#ffcf96',72,.63,1,V(-1.7,4.9,1.1),V(.1,0,-.1));
  // 창문과 나뭇잎 그림자가 비치는 햇살
  const [gc,gg]=canvas(1024,1024); { gg.fillStyle='#4a4139'; gg.fillRect(0,0,1024,1024); gg.filter='blur(7px)'; gg.fillStyle='#fff'; for (let i=0;i<3;i++) for (let j=0;j<3;j++) gg.fillRect(150+i*250,130+j*262,226,238); gg.filter='blur(9px)'; gg.strokeStyle=gg.fillStyle='#4a423a'; gg.lineWidth=7;
    for (const [x,y,a,n] of [[40,300,-.45,9],[120,60,.45,8],[960,90,2.5,7]]) { gg.save(); gg.translate(x,y); gg.rotate(a); gg.beginPath(); gg.moveTo(0,0); gg.quadraticCurveTo(n*24,30,n*48,0); gg.stroke(); for (let k=1;k<n;k++) for (const s of [-1,1]) { gg.beginPath(); gg.ellipse(k*46,s*36+10,40,14,s*.75,0,7); gg.fill(); } gg.restore(); } gg.filter='none'; }
  const gt=new THREE.CanvasTexture(gc); gt.colorSpace=THREE.SRGBColorSpace; const S0=V(-8.6,3.4,8.6), S1=V(-6.4,7.2,8.2), sun=spot('#ffe3bd',0,.42,.3,S0,V(.2,.3,-.6),gt); sun.shadow.radius=2;
  const bulbL=new THREE.PointLight('#ffb870',3.2,9,1.7); scene.add(bulbL);
  await nap();
  // 벽과 바닥이 이어진 배경
  { const pts=[]; for (let z=16;z>-1.8;z-=2) pts.push([z,-2.05]); for (let a=0;a<=16;a++) { const t=a/16*Math.PI/2; pts.push([-1.8-Math.sin(t)*2,-.05-Math.cos(t)*2]); } pts.push([-3.8,6],[-3.8,16]); const g=new THREE.PlaneGeometry(1,1,1,pts.length-1), p=g.attributes.position; pts.forEach(([z,y],i)=>{ p.setXYZ(i*2,-34,y,z); p.setXYZ(i*2+1,34,y,z); }); g.setIndex([...Array(pts.length-1).keys()].flatMap(i=>[i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2])); g.computeVertexNormals(); const m=mesh(g,clay('#e9d8bf',{ roughness:1, side:THREE.DoubleSide, envMapIntensity:.35 }),0,0,0,scene); m.castShadow=false; }
  await nap();
  // 호두나무 결
  const [wc,wg]=canvas(2048,1024), [hc,hg]=canvas(2048,1024); { wg.fillStyle='#85583a'; wg.fillRect(0,0,2048,1024); hg.fillStyle='#8a8a8a'; hg.fillRect(0,0,2048,1024);
    for (let b=0;b<4;b++) { const y0=b*256, sh=rnd(-.05,.05); wg.fillStyle=sh>0?`rgba(255,205,150,${sh*2})`:`rgba(30,12,4,${-sh*2.6})`; wg.fillRect(0,y0,2048,256); const cy=y0+rnd(60,200), cx=rnd(300,1700); for (let i=0;i<150;i++) { const y=y0+i*256/150+rnd(-1,1), al=rnd(.04,.2); wg.beginPath(); for (let x=0;x<=2048;x+=32) { const d=(y-cy)/70, w=Math.exp(-(((x-cx)/420)**2)-d*d*.5)*34*Math.sign(d||1); const yy=clamp(y+w+Math.sin(x*.004+b*2+i*.02)*7+Math.sin(x*.013+i*.08)*1.6,y0,y0+256); x?wg.lineTo(x,yy):wg.moveTo(x,yy); } wg.strokeStyle=rnd()<.68?`rgba(48,22,9,${al})`:`rgba(226,166,110,${al*.75})`; wg.lineWidth=rnd(.6,2.6); wg.stroke(); }
      wg.fillStyle='rgba(28,12,5,.34)'; wg.fillRect(0,y0,2048,1.5); }
    for (let i=0;i<5200;i++) { const x=rnd(0,2048),y=rnd(0,1024),l=rnd(5,26); wg.fillStyle=`rgba(32,14,6,${rnd(.1,.34)})`; wg.fillRect(x,y,l,1.1); hg.fillStyle='rgba(225,225,225,.55)'; hg.fillRect(x,y,l,1.6); } }
  const wt=tex(wc), ht=new THREE.CanvasTexture(hc); for (const t of [wt,ht]) { t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(1/6.7,1/3.7); t.offset.set(.5,.5); }
  const wood=clay('#ffffff',{ map:wt, roughnessMap:ht, roughness:.82, bumpMap:ht, bumpScale:-.35, envMapIntensity:.55 }), wood2=clay('#d9c3b2',{ map:wt, roughness:.62, envMapIntensity:.5 });
  const topM=wood.clone(); shade(topM,'#include <map_fragment>\ndiffuseColor.rgb*=1.-.68*pileK(vWP.x)*smoothstep(0.,.42,pileH(vWP.xz))*step(-.02,vWP.y);');
  const top=slab(6.6,3.6,.13,.2,.045); top.rotateX(-Math.PI/2); mesh(top,topM,0,-.065,0,scene); mesh(slab(5.9,.46,.1,.05,.02),wood2,0,-.36,1.42,scene); mesh(slab(5.9,.46,.1,.05,.02),wood2,0,-.36,-1.4,scene);
  for (const x of [-1.47,1.47]) { mesh(slab(2.84,.38,.05,.035,.012),wood,x,-.355,1.485,scene); const p=mesh(new THREE.CapsuleGeometry(.021,.34,6,12),clay('#c8a067',{ metalness:.95, roughness:.28 }),x,-.33,1.56,scene); p.rotation.z=Math.PI/2; }
  for (const sx of [-1,1]) for (const sz of [-1,1]) { const l=mesh(new THREE.CylinderGeometry(.095,.048,1.72,20),wood2,sx*2.78,-1.23,sz*1.3,scene); l.rotation.set(sz*-.09,0,sx*.09); const f=mesh(new THREE.CylinderGeometry(.052,.046,.15,20),clay('#c8a067',{ metalness:.95, roughness:.3 }),sx*2.855,-1.98,sz*1.37,scene); f.rotation.copy(l.rotation); }
  await nap();
  // 닿는 곳 그늘
  const [cc,cg]=canvas(128,128), cr=cg.createRadialGradient(64,64,0,64,64,64); cr.addColorStop(0,'rgba(20,9,3,.75)'); cr.addColorStop(.45,'rgba(20,9,3,.38)'); cr.addColorStop(1,'rgba(20,9,3,0)'); cg.fillStyle=cr; cg.fillRect(0,0,128,128); const ctex=tex(cc);
  const contact=(w,d,par,o=1)=>{ const g=new THREE.PlaneGeometry(w,d); g.rotateX(-Math.PI/2); const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({ map:ctex, transparent:true, opacity:o, depthWrite:false, toneMapped:false })); m.position.y=.006; m.renderOrder=1; par.add(m); return m; };
  // 전등
  const brass=clay('#c8a067',{ metalness:.95, roughness:.26 }), enamel=new THREE.MeshPhysicalMaterial({ color:'#cf7f58', roughness:.42, clearcoat:.55, clearcoatRoughness:.25, side:THREE.DoubleSide });
  const lamp=new THREE.Group(); lamp.position.set(-2.6,0,-1.15); scene.add(lamp); mesh(new THREE.LatheGeometry([[0,.075],[.3,.07],[.345,.045],[.35,0]].reverse().map(a=>new THREE.Vector2(...a)),48),enamel,0,0,0,lamp); contact(1.1,1.1,lamp);
  const rod=(a,b,r=.022)=>{ const o=mesh(new THREE.CylinderGeometry(r,r,a.distanceTo(b),14),brass,0,0,0,lamp); o.position.copy(a).lerp(b,.5); o.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize()); }; rod(V(0,.06,0),V(-.28,1.32,0)); rod(V(-.28,1.32,0),V(.42,2.12,.12)); const jt=mesh(new THREE.CylinderGeometry(.055,.055,.1,24),brass,-.28,1.32,0,lamp); jt.rotation.x=Math.PI/2;
  const shadeG=new THREE.Group(); shadeG.position.set(.47,2.08,.15); shadeG.rotation.set(.22,0,.5); lamp.add(shadeG); const dome=[]; for (let i=0;i<=18;i++) { const a=i/18*Math.PI/2; dome.push(new THREE.Vector2(.05+Math.sin(a)*.39,Math.cos(a)*.34-.2)); } dome.push(new THREE.Vector2(.445,-.24)); const sh=mesh(new THREE.LatheGeometry(dome,56),enamel,0,0,0,shadeG); sh.castShadow=false; mesh(new THREE.CylinderGeometry(.055,.065,.12,24),brass,0,.17,0,shadeG);
  const inner=mesh(new THREE.LatheGeometry(dome.map(p=>new THREE.Vector2(p.x*.965,p.y-.012)),48),new THREE.MeshBasicMaterial({ color:'#ffdca8', side:THREE.BackSide }),0,0,0,shadeG); inner.castShadow=false; const bulb=mesh(new THREE.SphereGeometry(.12,24,18),new THREE.MeshBasicMaterial({ color:'#fff3da', toneMapped:false }),0,-.11,0,shadeG); bulb.castShadow=false;
  const [lc,lg]=canvas(256,256), lr=lg.createRadialGradient(128,128,0,128,128,128); for (let i=0;i<=10;i++) lr.addColorStop(i/10,`rgba(255,196,128,${Math.pow(1-i/10,3)*.9})`); lg.fillStyle=lr; lg.fillRect(0,0,256,256); const gtex=tex(lc), glowOf=(s,par,o)=>{ const g=new THREE.Sprite(new THREE.SpriteMaterial({ map:gtex, transparent:true, opacity:o, depthWrite:false, blending:THREE.AdditiveBlending, toneMapped:false })); g.scale.setScalar(s); par.add(g); return g; }; const glow=glowOf(3.6,shadeG,.42); glow.position.y=-.1;
  ticks.push(()=>{ shadeG.getWorldPosition(bulbL.position); bulbL.position.y-=.25; bulbL.position.z+=.25; });
  // 소품
  const cera=new THREE.MeshPhysicalMaterial({ color:'#8d9c84', roughness:.5, clearcoat:.35, clearcoatRoughness:.3 }), mug=new THREE.Group(); scene.add(mug); mesh(new THREE.LatheGeometry([[0,0],[.17,0],[.2,.02],[.215,.07],[.22,.44],[.212,.455],[.2,.44],[.19,.1],[0,.08]].map(a=>new THREE.Vector2(...a)),48),cera,0,0,0,mug); const cf=new THREE.CircleGeometry(.197,36); cf.rotateX(-Math.PI/2); mesh(cf,new THREE.MeshPhysicalMaterial({ color:'#2c170c', roughness:.15 }),0,.385,0,mug); mesh(new THREE.TorusGeometry(.115,.026,14,32),cera,.255,.24,0,mug); contact(.85,.85,mug);
  const calc=new THREE.Group(); scene.add(calc); const cb=slab(.66,.94,.1,.09,.03); cb.rotateX(-Math.PI/2); mesh(cb,clay('#2a2622',{ roughness:.5 }),0,.05,0,calc); const cs=slab(.52,.19,.02,.03,.006); cs.rotateX(-Math.PI/2); mesh(cs,clay('#aeb79a',{ roughness:.25 }),0,.103,-.3,calc); const kb=slab(.108,.1,.05,.03,.014); kb.rotateX(-Math.PI/2); const km=[clay('#e9dfcf',{ roughness:.6 }),clay('#cf7f58',{ roughness:.6 })]; for (let i=0;i<16;i++) mesh(kb,km[i%4===3?1:0],-.2+(i%4)*.133,.115,-.09+Math.floor(i/4)*.135,calc); contact(1.05,1.35,calc);
  const pen=new THREE.Group(); scene.add(pen); const pg=new THREE.CylinderGeometry(.03,.03,.78,6); pg.rotateZ(Math.PI/2); mesh(pg,clay('#a8442c',{ roughness:.45 }),0,.03,0,pen); const pt=new THREE.ConeGeometry(.03,.11,6); pt.rotateZ(Math.PI/2); mesh(pt,'#e8cfa8',-.445,.03,0,pen); const pf=new THREE.CylinderGeometry(.031,.031,.06,12); pf.rotateZ(Math.PI/2); mesh(pf,brass,.4,.03,0,pen); contact(1.05,.2,pen,.8);
  const props=[[mug,V(2.6,0,-1.1),Q(0,.5,0),V(2.35,0,-.95),Q(0,-.45,0)],[calc,V(2.4,0,1.05),Q(0,-.5,0),V(port?-1.05:-2.15,0,port?.95:.85),Q(0,.16,0)],[pen,V(-1.3,0,1.6),Q(0,.5,0),V(port?-1.0:-2.1,0,1.58),Q(0,.05,0)]]; for (const [o,p,q] of props) { o.position.copy(p); o.quaternion.copy(q); }
  await nap();
  // 종이 산더미
  makeArt(); const heap=[], hills=[[-.15,-.3,1.35,1.25],[-1.95,.35,.75,.9],[1.65,.2,.85,.95]];
  for (let i=0;i<140;i++) { const h=i<70?hills[0]:hills[1+i%2], a=rnd(0,TAU), k=i<70?i/70:(i-70)/70, r=h[3]*Math.sqrt(rnd())*(1.12-k*.85), x=clamp(h[0]+Math.cos(a)*r,-2.85,2.85), z=clamp(h[1]+Math.sin(a)*r*.8,-1.4,1.42);
    const o=paper(rnd()<.42?'receipt':rnd()<.5?'sheet':rnd()<.6?'note':'memo',i), tilt=.12+k*.24; o.position.set(x,.03+k*h[2],z); o.quaternion.copy(Q(-Math.PI/2+rnd(-tilt,tilt)+(z-h[1])*k*.55+.1*k,rnd(-tilt,tilt)+(x-h[0])*k*.45,rnd(-1.3,1.3))); heap.push(o); }
  [[-.95,1.45,0],[.55,1.52,3],[-2.55,1.25,5],[1.45,1.4,2]].forEach(([x,z,n])=>{ const o=paper('note',n); o.position.set(x,.1,z); o.quaternion.copy(Q(-1.25,rnd(-.1,.1),rnd(-.3,.3))); heap.push(o); });
  const home=heap.map(o=>[o.position.clone(),o.quaternion.clone()]), N0=heap.length; heap.forEach((o,i)=>taps.set(o,()=>{ if (!after) { const [p,q]=home[i]; stop(o); fly(o,p,q,{ via:p.clone().add(V(rnd(-.6,.6),2,.5)), d:.9, spin:1 }); } }));
  await nap();
  // 태블릿: 얇은 금속 몸체 + 검은 유리 + 화면
  const tw=port?2.45:3.5, th=port?3.05:2.36, tab=new THREE.Group(), tin=new THREE.Group(); scene.add(tab); tab.add(tin); tin.position.y=.1; mesh(slab(tw,th,.085,.19,.03),clay('#9b8d7c',{ metalness:.95, roughness:.3 }),0,th/2,0,tin); const glass=mesh(plate(tw-.035,th-.035,.175),new THREE.MeshPhysicalMaterial({ color:'#0d0b09', roughness:.12, clearcoat:1, clearcoatRoughness:.04 }),0,th/2,.0432,tin); glass.castShadow=false;
  const dw=tw-.17, dh=th-.17, [bc,bg]=canvas(port?1024:1440,Math.round((port?1024:1440)*dh/dw)), bt=tex(bc), scr=new THREE.Mesh(plate(dw,dh,.11),new THREE.MeshBasicMaterial({ map:bt, toneMapped:false })); scr.position.set(0,th/2,.0445); tin.add(scr);
  const sheen={ v:-1 }, gm=new THREE.ShaderMaterial({ transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, uniforms:{ p:{ value:0 }, s:{ value:-1 } }, vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader:'varying vec2 u;uniform float p,s;void main(){float d=u.x+u.y*.55-p;float a=smoothstep(.98,1.02,d)*(1.-smoothstep(1.0,1.75,d))*.07+smoothstep(.93,.95,d)*(1.-smoothstep(.955,.975,d))*.05;float q=u.x*.8+u.y*.5-s;a+=exp(-q*q*70.)*.3;gl_FragColor=vec4(vec3(1.,.96,.9)*a,1.);}' }), gl=new THREE.Mesh(plate(tw-.035,th-.035,.175),gm); gl.position.set(0,th/2,.047); tin.add(gl); ticks.push(()=>{ gm.uniforms.p.value=.12-px*.16-ptr.dx*.5; gm.uniforms.s.value=sheen.v; });
  const foot=slab(tw*.42,.62,.05,.12,.02); foot.rotateX(-Math.PI/2); mesh(foot,clay('#9b8d7c',{ metalness:.95, roughness:.34 }),0,.026,-.12,tab); mesh(slab(tw*.2,.8,.05,.06,.02),clay('#9b8d7c',{ metalness:.95, roughness:.34 }),0,.4,-.32,tab).rotation.x=.3; contact(tw*1.15,1.0,tab); tin.rotation.x=-.13; const halo=glowOf(port?6:7,tin,0); halo.position.set(0,th/2,-.25);
  // 화면 내용: 정리 중 -> 브리핑
  const st={ on:0, got:0, k:0, flash:0, rip:[] }; let sig='';
  const digits=(s,x,y,size,q)=>{ bg.font='600 '+size+'px '+GO; const w=[...s].map(c=>bg.measureText(c).width), tot=w.reduce((a,b)=>a+b,0), n=s.length; if (port) bg.textAlign='left'; else { x-=tot; bg.textAlign='left'; } [...s].forEach((c,i)=>{ const e=clamp(q*1.7-(n-i)*.055,0,1), o=1-Math.pow(1-e,4)*(1+0), bump=Math.sin(Math.min(1,Math.max(0,(e-.6)/.4))*Math.PI)*.05*(1-e); if (/\d/.test(c)) { const v=(+c)-(1-o)*(9+i*3)+bump*8, a=Math.floor(v), f=v-a; bg.save(); bg.beginPath(); bg.rect(x-4,y-size*.56,w[i]+8,size*1.1); bg.clip(); for (const [d,yy] of [[a,-f],[a+1,1-f]]) { bg.globalAlpha=clamp(1.15-Math.abs(yy)*1.3,0,1)*Math.min(1,q*5); bg.fillText(((d%10)+10)%10,x,y-yy*-size*1.02); } bg.restore(); } else { bg.globalAlpha=e; bg.fillText(c,x,y); bg.globalAlpha=1; } x+=w[i]; }); };
  function paint() { const w=bc.width,h=bc.height,u=port?w/760:h/800,g=bg; g.globalAlpha=1; g.fillStyle='#100d0b'; g.fillRect(0,0,w,h); g.textBaseline='middle';
    if (st.on>0&&st.k<.001) { const r=g.createRadialGradient(w/2,h*.45,0,w/2,h*.45,w*.75); r.addColorStop(0,`rgba(226,146,98,${.5*st.on})`); r.addColorStop(1,'rgba(60,30,16,0)'); g.fillStyle=r; g.fillRect(0,0,w,h); g.lineWidth=3*u; for (const p of st.rip) { const a=(clock-p.t)/.9; if (a>0&&a<1) { g.strokeStyle=`rgba(255,220,180,${(1-a)*.5})`; g.beginPath(); g.arc(w/2+p.x*w*.2,h*.45+p.y*h*.14,E.out(a)*w*.36,0,TAU); g.stroke(); } } g.globalAlpha=st.on; g.textAlign='center'; g.fillStyle='#fff3e2'; g.font='600 '+170*u+'px '+GO; g.fillText(st.got+'장',w/2,h*.45); g.font='500 '+38*u+'px '+GO; g.fillStyle='#f0cfb2'; g.fillText('서류 정리하는 중',w/2,h*.45+135*u); const bw=300*u; rr(g,w/2-bw/2,h*.45+190*u,bw,8*u,4*u,'rgba(255,255,255,.18)'); rr(g,w/2-bw/2,h*.45+190*u,Math.max(8*u,bw*st.got/N0),8*u,4*u,'#f2a77d'); g.globalAlpha=1; }
    if (st.k>.001) { const k=st.k,p=w*.062; g.globalAlpha=Math.min(1,k*9); g.fillStyle='#f5f0e8'; g.fillRect(0,0,w,h); g.globalAlpha=1; g.drawImage(logo,p-6*u,34*u,62*u,62*u); g.textAlign='left'; g.fillStyle='#1e1c18'; g.font='600 '+34*u+'px '+GO; g.fillText('오늘의 브리핑',p+70*u,67*u); g.textAlign='right'; g.fillStyle='#7a7266'; g.font='500 '+28*u+'px '+GO; g.fillText('12월 24일 마감',w-p,67*u);
      const top=122*u, gap=18*u, rh=(h-top-p*.95-gap*2)/3; BRIEF.forEach(([a,n,s],i)=>{ const q=clamp(k*1.75-i*.3,0,1), e=1-Math.pow(1-q,3)*Math.cos(q*7), y=top+i*(rh+gap)+(1-e)*70*u, dark=i===1; g.globalAlpha=Math.min(1,q*5); if (q<=0) return; g.save(); g.shadowColor='rgba(70,45,25,.10)'; g.shadowBlur=26*u; g.shadowOffsetY=9*u; rr(g,p,y,w-2*p,rh,32*u,dark?'#24201b':'#fffdf9'); g.restore(); const x=p+36*u; g.textAlign='left'; g.fillStyle=dark?'#e2d8c8':'#574f44'; g.font='600 '+36*u+'px '+GO; g.fillText(a,x,y+rh*(port?.21:.37)); g.fillStyle=dark?'#bfb4a3':'#7a7266'; g.font='500 '+29*u+'px '+GO; g.fillText(s,x,y+rh*(port?.83:.66)); g.fillStyle=dark?'#ffc79f':'#1e1c18'; g.globalAlpha=1; digits(won(n),port?x-4*u:w-x,y+rh*.52,(port?97:104)*u,q); g.globalAlpha=1; }); }
    if (st.flash>.001) { g.globalAlpha=st.flash; g.fillStyle='#fff8ec'; g.fillRect(0,0,w,h); g.globalAlpha=1; } bt.needsUpdate=true; }
  ticks.push(()=>{ st.rip=st.rip.filter(p=>clock-p.t<.9); const s=[st.on,st.got,st.k,st.flash,st.rip.length?clock:0].join(); if (s!==sig) { sig=s; paint(); } });
  // 태블릿 용수철: 종이를 삼킬 때마다 움찔
  const gulp=spring(320,15), sway=spring(120,8), T1=V(port?0:-.1,0,port?-.6:-.5), T0=V(T1.x,-3.6,-2.9); tab.position.copy(T0); tab.visible=false; ticks.push(()=>{ tin.scale.set(1+gulp.x*.5,1-gulp.x*.35,1); tin.rotation.x=-.13+sway.x; });
  const cen=V(T1.x,.1+th*.55,T1.z+.08);
  await nap();
  // 콕냥과 빗자루
  const cat=makeCat(), g=cat.root, SC=port?.84:1; g.scale.setScalar(SC); g.visible=false; scene.add(g); taps.set(g,cat.hop); const cs0=contact(1.15,.95,g,.9); ticks.push(()=>{ cs0.position.y=.006-g.position.y/SC; cs0.visible=g.position.y<1.2&&Math.abs(g.position.x)<3.2&&g.position.y>-.05; cs0.material.opacity=.9*clamp(1-g.position.y*1.3,0,1); });
  const broom=new THREE.Group(); cat.body.add(broom); mesh(new THREE.CylinderGeometry(.021,.024,1.3,14),clay('#b98a57',{ roughness:.55 }),0,.33,0,broom); mesh(new THREE.CylinderGeometry(.06,.105,.12,24),enamel,0,-.31,0,broom); const bl=new THREE.LatheGeometry([[.1,0],[.13,-.08],[.2,-.3],[.235,-.42],[0,-.42]].map(a=>new THREE.Vector2(...a)),30); { const p=bl.attributes.position; for (let i=0;i<p.count;i++) { const a=Math.atan2(p.getZ(i),p.getX(i)), r=1+Math.sin(a*15)*.05; p.setX(i,p.getX(i)*r); p.setZ(i,p.getZ(i)*r*.5); } bl.computeVertexNormals(); } const [sc,sg]=canvas(512,64); sg.fillStyle='#e3b566'; sg.fillRect(0,0,512,64); for (let i=0;i<260;i++) { sg.fillStyle=rnd()<.6?'rgba(120,70,20,.32)':'rgba(255,232,180,.5)'; sg.fillRect(rnd(0,512),0,rnd(1,3),64); } mesh(bl,clay('#ffffff',{ map:tex(sc), roughness:.95 }),0,-.35,0,broom);
  const sw={ a:0, hold:0 }; ticks.push(()=>{ const h=sw.hold; broom.position.set(.5-.2*h+Math.sin(sw.a)*.1*h,.76,.16+.3*h); broom.rotation.set(.1+.2*h,0,-.2*(1-h)+sw.a*h); cat.armR.rotation.x=-.5-.75*h; if (!cat.wave) cat.armR.rotation.z=.5-.3*h+sw.a*.25*h; cat.armL.rotation.x=-1.15*h; cat.armL.rotation.z=-.5+(cat.wave?-cat.wave*(1.9+Math.sin(clock*9)*.28):(.95+sw.a*.3)*h); cat.body.rotation.y=sw.a*.24*h; cat.body.rotation.z=-sw.a*.1*h; });
  { const f=cat.tick, i=ticks.indexOf(f); ticks.splice(i,1); ticks.unshift(t=>{ const w=cat.wave; cat.wave=0; f(t); cat.wave=w; }); } // 손 흔들기는 빈 왼손으로
  // 먼지: 빗자루질 먼지와 햇살 속 먼지
  const puffs=[]; for (let i=0;i<24;i++) { const p=new THREE.Sprite(new THREE.SpriteMaterial({ map:gtex, color:'#d8c3a6', transparent:true, opacity:0, depthWrite:false })); p.visible=false; scene.add(p); puffs.push(p); } const puff=(x,j)=>{ for (let i=0;i<8;i++) { const p=puffs[j*8+i], a=V(x+rnd(-.2,.5),.12,1.35+rnd(-.2,.3)), b=V(x+rnd(.4,1.5),rnd(.25,.85),1.35+rnd(-.5,.5)), s=rnd(.35,.8); stop(p); run(p,.8,i*.02,k=>{ p.position.lerpVectors(a,b,k); p.scale.setScalar(s*(.4+k)); p.material.opacity=.3*(1-k); p.visible=k<1; },E.out); } };
  const mg=new THREE.BufferGeometry(), mp=[]; for (let i=0;i<70;i++) mp.push(rnd(-4,3.5),rnd(.1,4.2),rnd(-2.5,2.6)); mg.setAttribute('position',new THREE.Float32BufferAttribute(mp,3)); const motes=new THREE.Points(mg,new THREE.PointsMaterial({ map:gtex, color:'#fff0d2', size:.055, transparent:true, opacity:0, depthWrite:false, blending:THREE.AdditiveBlending, toneMapped:false })); scene.add(motes); ticks.push(t=>{ motes.position.set(Math.sin(t*.13)*.3,Math.sin(t*.21)*.16,Math.cos(t*.1)*.2); motes.rotation.y=Math.sin(t*.05)*.08; });
  // 빨려 들어가기: 살짝 웅크렸다가, 붕 떴다가, 소용돌이 돌며 길쭉해져 쏙
  function suck(o,i,delay,d) { const c0=V(), q0=new THREE.Quaternion(), via=V(), tmp=V(), nxt=V(), up=V(0,1,0), qa=new THREE.Quaternion(), qr=new THREE.Quaternion(), ax=V(rnd(-1,1),rnd(-1,1),rnd(-.5,.5)).normalize(), ph=rnd(0,TAU), R=rnd(.35,.95), sp=rnd(.6,1.2); let s0=1;
    const at=(k,v)=>{ const m=1-k, r=R*Math.sin(Math.PI*Math.pow(k,1.25))*(1-k*.35), a=ph+k*k*TAU*1.15; return v.set(0,0,0).addScaledVector(c0,m*m).addScaledVector(via,2*m*k).addScaledVector(cen,k*k).add(up.set(Math.cos(a)*r,Math.sin(a)*r*.8,Math.sin(a+1)*r*.25)); };
    run(o,d,delay,t=>{ const k=t<.12?-.035*Math.sin(t/.12*Math.PI):Math.pow((t-.12)/.88,1.75); at(Math.max(0,k),tmp); if (k<0) { tmp.x+=k*4; } o.position.copy(tmp); const n=clamp((k-.45)/.5,0,1); qr.setFromAxisAngle(ax,k*TAU*sp); o.quaternion.copy(q0).premultiply(qr); at(Math.min(1,Math.max(0,k)+.02),nxt).sub(tmp); if (n>0&&nxt.lengthSq()>1e-7) { qa.setFromUnitVectors(V(0,1,0),nxt.normalize()); o.quaternion.slerp(qa,n); } const s=s0*(1-.93*Math.pow(clamp((k-.35)/.65,0,1),1.5)); o.scale.set(s*(1-.5*n),s*(1+.7*n),s);
      if (t>=1) { o.visible=false; o.scale.setScalar(.05); st.got++; gulp.v+=.34; if (i%16===0) st.rip.push({ t:clock, x:0, y:0 }); } },E.lin,()=>{ c0.copy(o.position); q0.copy(o.quaternion); s0=o.scale.x; via.set(c0.x+rnd(.5,1.5),rnd(2.3,3.7),rnd(.7,1.9)); }); }
  const end=port?V(1.06,0,1.18):V(1.72,0,.78), A=port?{ w:6,h:4.3,y:.45,z:0 }:{ w:7.3,h:4.7,y:.3,z:0 }, B=port?{ w:3.1,h:3.5,y:1.52,z:0,x:0 }:{ w:6.6,h:4.2,y:1,z:0,x:0 }; Object.assign(view,A,{ x:0,yaw:-.2,pitch:.4 });
  const lit=on=>{ stop(root); run(root,.01,on?2.75:.42,()=>UI.lit(on)); }, keys=[view,lampL,sun,sun.position,hemi,bulbL,glow.material,halo.material,motes.material,inner.material.color,tab,st,PILE,g,g.rotation,cat,sw,sheen,lamp.position,scene,renderer];
  // 쉬는 조명의 그림자는 다시 계산하지 않는다
  ticks.push(()=>{ const f=!after&&!jobs.length&&clock>1; lampL.shadow.autoUpdate=!f&&lampL.intensity>.5; sun.shadow.autoUpdate=sun.intensity>.5; });
  const envs=[]; scene.traverse(o=>{ const m=o.material; if (m?.isMeshStandardMaterial&&!envs.some(e=>e[0]===m)) envs.push([m,m.envMapIntensity]); }); const env={ v:.16 }; let ev=-1; keys.push(env); ticks.push(()=>{ if (ev!==env.v) { ev=env.v; for (const [m,i] of envs) m.envMapIntensity=i*ev; } });
  wire(on=>{ keys.forEach(stop); heap.forEach(stop); props.forEach(p=>stop(p[0])); lit(on);
    if (on) {
      // 등장
      st.k=0; st.flash=0; st.got=heap.filter(o=>!o.visible).length; const X=[-2.55,-1.0,.7,2.3], Z=1.36, SW=[.92,1.3,1.68]; let s;
      run(g,.62,.05,k=>{ g.position.lerpVectors(s,V(X[0],0,Z),k); g.position.y=-1.3*(1-k)*(1-k)+Math.sin(k*Math.PI)*1.75; cat.sq.t=Math.sin(k*Math.PI)*.1; if (k>=1) { cat.sq.t=0; cat.sq.v=-5.2; } },E.lin,()=>{ g.visible=true; cat.mood=0; s=V(-4.7,-1.3,2.3); g.position.copy(s); g.rotation.set(0,.3,0); });
      to(sw,{ hold:1 },.25,.45); to(sw,{ a:-.75 },.25,.62); run(cat,.01,.7,()=>cat.mood=1); to(cat,{ look:.12,lookX:.1,wave:0 },.3,.5);
      // 쓱, 쓱, 쓱
      SW.forEach((t,j)=>{ to(sw,{ a:.85 },.24,t,k=>1-Math.pow(1-k,2.6)); if (j<2) to(sw,{ a:-.75 },.14,t+.24); run(g,.36,t,k=>{ g.position.x=X[j]+(X[j+1]-X[j])*E.out(k); g.position.y=Math.sin(k*Math.PI)*.16; if (k>=1) { cat.sq.v-=1.8; } },E.lin,()=>puff(X[j]+.4,j)); });
      to(PILE,{ value:3.6 },1.25,.95,E.lin);
      heap.forEach((o,i)=>{ if (!o.visible) return; const x=home[i][0].x, j=x<-.95?0:x<.8?1:2, f=clamp((x-[-2.9,-.95,.8][j])/1.9,0,1), hi=home[i][0].y; suck(o,i,SW[j]+.03+f*.2+(1.2-Math.min(1.2,hi))*.13+rnd(0,.1),rnd(.86,1.08)); });
      // 태블릿이 책상 뒤에서 올라와 앉는다
      let t0; const tv=V(T1.x,2.3,-2.6); run(tab,.8,.42,k=>{ const m=1-k; tab.position.set(0,0,0).addScaledVector(t0,m*m).addScaledVector(tv,2*m*k).addScaledVector(T1,k*k); if (k>=1) { sway.v=-1.5; gulp.v+=1.2; } },k=>k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2,()=>{ tab.visible=true; t0=tab.position.clone(); }); to(st,{ on:1 },.35,1.05); to(halo.material,{ opacity:.4 },.5,1.1);
      props.forEach(([o,,,p,q],i)=>fly(o,p,q,{ via:p.clone().lerp(o.position,.5).add(V(0,1.3,0)), d:.62, delay:2.0+i*.12, ease:k=>k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2 }));
      // 제자리로 통통
      let r0; run(g,.6,2.25,k=>{ g.position.lerpVectors(r0,end,E.io(k)); g.position.y=Math.sin(k*Math.PI)*.85; g.rotation.y=.3+(-.2-.3)*E.io(k); cat.sq.t=Math.sin(k*Math.PI)*.09; if (k>=1) { cat.sq.t=0; cat.sq.v=-4.6; } },E.lin,()=>{ r0=g.position.clone(); cat.sq.v-=2; }); to(sw,{ hold:0,a:0 },.4,2.2); run(cat,.01,2.3,()=>cat.mood=0); to(cat,{ look:-.75,lookX:-.12 },.35,2.75,E.out);
      // 화면이 켜지고 햇살이 든다
      to(st,{ flash:.9 },.12,2.98,E.out); run(st,.01,3.1,()=>{ st.got=N0; st.k=.002; }); run(st,1.75,3.1,k=>{ st.k=Math.max(.002,k); st.flash=.9*Math.pow(1-Math.min(1,k*4),2); if (k>=1) st.on=0; },E.lin); to(sheen,{ v:1.7 },1.1,3.15); to(halo.material,{ opacity:0 },.9,3.0);
      to(sun,{ intensity:560 },1.25,2.45); sun.position.copy(sun.intensity<1?S0:sun.position); to(sun.position,{ x:S1.x,y:S1.y,z:S1.z },1.7,2.4,E.out); to(hemi,{ intensity:3.1 },1.2,2.45); to(renderer,{ toneMappingExposure:1.72 },1.2,2.45); to(env,{ v:.95 },1.2,2.45); to(lampL,{ intensity:0 },1.1,2.45); to(bulbL,{ intensity:.7 },1.1,2.45); to(glow.material,{ opacity:.05 },1,2.45); tint(inner.material.color,'#d9b48c',1,2.45); to(motes.material,{ opacity:.55 },1.5,3.2);
      to(cat,{ look:0,lookX:0 },.4,3.75,E.back); run(cat,.01,3.85,()=>{ cat.mood=2; cat.sq.v-=2.4; }); to(cat,{ wave:1 },.35,3.85,E.back); to(cat,{ wave:0 },.4,5.7); run(cat,.01,6.3,()=>cat.mood=0);
      to(lamp.position,{ x:-1.72,z:-1.5 },.9,1.7); to(view,{ ...A,w:A.w*.97,h:A.h*.97 },.5,.8); to(view,{ ...B,yaw:port?-.1:-.15,pitch:port?.15:.2 },1.9,1.55);
    } else {
      to(cat,{ wave:0,look:0,lookX:0 },.15); cat.mood=0; let r0; cat.sq.v-=2.5; run(g,.7,.12,k=>{ g.position.lerpVectors(r0,V(4.9,-3.6,2.6),k); g.position.y=-3.6*k*k+Math.sin(k*Math.PI)*1.5; if (k>=1) g.visible=false; },E.lin,()=>{ r0=g.position.clone(); g.rotation.y=1.2; }); to(sw,{ hold:0,a:0 },.2);
      st.flash=0; run(st,.3,0,k=>{ if (k>=1) { st.k=0; st.on=0; st.got=0; } }); let t0; const tv=V(T1.x,2.6,-2.8); run(tab,.65,1.0,k=>{ const m=1-k; tab.position.set(0,0,0).addScaledVector(t0,m*m).addScaledVector(tv,2*m*k).addScaledVector(T0,k*k); if (k>=1) tab.visible=false; },E.io,()=>t0=tab.position.clone()); sheen.v=-1; to(halo.material,{ opacity:0 },.3);
// 삼켰던 종이를 도로 쏟아낸다
      heap.forEach((o,i)=>{ const [p,q]=home[i], dl=.12+i/N0*.8; if (!o.visible) { o.position.set(cen.x+rnd(-.5,.5),cen.y+rnd(-.5,.5),cen.z+.05); o.quaternion.copy(Q(rnd(-1,1),rnd(-1,1),rnd(-2,2))); o.scale.setScalar(.05); } else o.scale.setScalar(o.scale.x); run(o,.01,dl-.01,()=>{ gulp.v-=.3; }); fly(o,p,q,{ via:V(p.x*1.15,rnd(1.6,2.7),p.z+rnd(.6,1.5)), d:rnd(.75,1), delay:dl, spin:pick([1,-1]), ease:k=>1-Math.pow(1-k,2.2) }); }); to(PILE,{ value:-9 },.9,.5);
      props.forEach(([o,p,q])=>fly(o,p,q,{ d:.6, via:p.clone().lerp(o.position,.5).add(V(0,.7,0)) })); to(sun,{ intensity:0 },.5,0,E.out); to(hemi,{ intensity:.09 },.6,0,E.out); to(renderer,{ toneMappingExposure:1.5 },.6); to(env,{ v:.16 },.6,0,E.out); to(lampL,{ intensity:72 },.7,.5); to(bulbL,{ intensity:3.2 },.7,.5); to(glow.material,{ opacity:.42 },.7,.5); tint(inner.material.color,'#ffdca8',.6,.5); to(motes.material,{ opacity:0 },.4); to(lamp.position,{ x:-2.6,z:-1.15 },.8); to(view,{ ...A,x:0,yaw:-.2,pitch:.4 },1.4,.1);
    } });
});

})();
