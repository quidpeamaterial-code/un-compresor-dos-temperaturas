/* Presión múltiple · Expositor 2 — motor del deck (navegación, pasos, utilidades) */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const C = { ink: "#09121b", ink2: "#101c29", ink3: "#172738", line: "#243649", paper: "#eaf0f5", steel: "#9bb0c3",
              amber: "#f4a23c", cyan: "#5fcadc", red: "#ec6b52", green: "#8fd28b", dim: "#60768a" };
  const FONT = '"IBM Plex Sans", "Segoe UI", Arial, sans-serif';
  const MONO = '"IBM Plex Mono", Consolas, monospace';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const fmt = (v, d = 1) => v.toFixed(d);
  const ease = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  /* rampa de color del gas: cian (aspiración) → ámbar (comprimido) */
  const A = [95, 202, 220], B = [244, 162, 60];
  const ramp = (t, a = 1) => { t = clamp(t, 0, 1); return `rgba(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(",")},${a})`; };

  const D = window.D = { $, $$, C, FONT, MONO, clamp, lerp, fmt, ease, ramp, hooks: {}, mods: [], mod(fn) { this.mods.push(fn); } };
  D.renderMath = function (root = document) {
    const ok = typeof window.katex !== "undefined";
    $$("[data-tex]", root).forEach(el => { if (ok) katex.render(el.dataset.tex, el, { displayMode: true, throwOnError: false, strict: "ignore" }); else el.textContent = el.dataset.tex; });
    $$("[data-t]", root).forEach(el => { if (ok) katex.render(el.dataset.t, el, { throwOnError: false, strict: "ignore" }); else el.textContent = el.dataset.t; });
  };

  /* =====================================================================
  /* =====================================================================
     NAVEGACIÓN
     ===================================================================== */
  const slides = $$(".slide");
  const stage = $("#stage");
  const hooks = D.hooks;
  let cur = 0;
  D.slides = slides;

  function fit() {
    const deck = $("#deck");
    const s = Math.min(deck.clientWidth / 1600, deck.clientHeight / 900);
    stage.style.transform = `translate(-50%, -50%) scale(${s})`;
    $("#rotate").classList.toggle("show", deck.clientWidth < deck.clientHeight && deck.clientWidth < 760);
  }
  window.addEventListener("resize", fit);

  const frags = (sl) => $$(".frag", sl);
  const fragGroups = (sl) => [...new Set(frags(sl).map(f => +f.dataset.f || 0))].sort((a, b) => a - b);
  const shownMax = (sl) => { const on = frags(sl).filter(f => f.classList.contains("on")); return on.length ? Math.max(...on.map(f => +f.dataset.f)) : 0; };
  function setFrag(sl, n) {
    frags(sl).forEach(f => f.classList.toggle("on", +f.dataset.f <= n));
    const k = sl.dataset.anim; if (k && hooks[k] && hooks[k].frag) hooks[k].frag(n);
  }
  D.setFrag = setFrag;

  function go(i, fragState = "none") {
    i = clamp(i, 0, slides.length - 1);
    const old = slides[cur];
    if (old && i !== cur) { const k = old.dataset.anim; if (k && hooks[k] && hooks[k].leave) hooks[k].leave(); }
    slides.forEach((s, j) => { s.classList.toggle("active", j === i); s.classList.toggle("before", j < i); });
    const sl = slides[i];
    document.body.classList.toggle("first",i<14);
    fit();
    slides.forEach((s,j)=>s.inert=j!==i);

    const g = fragGroups(sl);
    setFrag(sl, fragState === "all" && g.length ? g[g.length - 1] : 0);
    if (i !== cur || !sl.dataset.entered) {
      $$(".rise", sl).forEach(e => { e.style.animation = "none"; void e.offsetWidth; e.style.animation = ""; });
      const gh = $(".ghost", sl); if (gh) { gh.style.animation = "none"; void gh.offsetWidth; gh.style.animation = ""; }
      const k = sl.dataset.anim; if (k && hooks[k] && hooks[k].enter) hooks[k].enter();
      sl.dataset.entered = "1";
    }
    const from = cur, fresh = !D.ready; D.ready = true;
    cur = i;
    if (fresh || i !== from) D.fx(old, sl, fresh ? i : from, i);
    $("#count").textContent = `${i + 1} / ${slides.length}`;
    $("#secname").textContent = sl.dataset.title || "";
    $("#progress i").style.width = `${(i + 1) / slides.length * 100}%`;
    const sec = sl.dataset.sec || "";
    $$("#rail button").forEach(b => b.classList.toggle("on", b.dataset.sec === sec));
    $$("#menu button").forEach(b => b.classList.toggle("on", +b.dataset.i === i));
    try { history.replaceState(null, "", "#" + (i + 1)); } catch (e) {}
  }
  function next() {
    const sl = slides[cur], g = fragGroups(sl), m = shownMax(sl);
    const nx = g.find(v => v > m);
    if (nx !== undefined) setFrag(sl, nx); else if (cur < slides.length - 1) go(cur + 1);
  }
  function prev() {
    const sl = slides[cur], g = fragGroups(sl), m = shownMax(sl);
    if (m > 0) { const pv = g.filter(v => v < m); setFrag(sl, pv.length ? pv[pv.length - 1] : 0); }
    else if (cur > 0) go(cur - 1, "all");
  }
  D.go = go; D.next = next; D.prev = prev;
  D.indexOf = (sel) => slides.indexOf($(sel));
  D.current = () => cur;

  const menu = $("#menu");
  const toggleMenu = (open) => { menu.classList.toggle("open", open === undefined ? !menu.classList.contains("open") : open); };
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key;
    if(document.querySelector('dialog[open]'))return;
    if(e.target.matches('button,[role=button]') && ['Enter',' '].includes(k))return;
    if (k === "Escape") { toggleMenu(false); return; }
    if (e.target && e.target.matches && e.target.matches("input, textarea")) { if (!["PageDown", "PageUp"].includes(k)) return; }
    if (menu.classList.contains("open")) return;
    if (["ArrowRight", "PageDown", " ", "Enter"].includes(k)) { e.preventDefault(); next(); }
    else if (["ArrowLeft", "PageUp", "Backspace"].includes(k)) { e.preventDefault(); prev(); }
    else if (k === "Home") go(0);
    else if (k === "End") go(slides.length - 1, "all");
    else if (k === "f" || k === "F") toggleFs();
    else if (k === "g" || k === "G" || k === "m" || k === "M") toggleMenu();
  });
  $("#next").addEventListener("click", next);
  $("#prev").addEventListener("click", prev);
  // clic en zonas vacías de la diapositiva avanza (no en controles ni en zonas interactivas)
  $("#deck").addEventListener("click", (e) => {
    if (e.target.closest("button, input, label, canvas, video, a, .s2 svg, .ix, .tabs, .seg, #menu")) return;
    const r = $("#deck").getBoundingClientRect();
    (e.clientX - r.left) < r.width * 0.2 ? prev() : next();
  });
  // al soltar un control con el ratón, devuelve el teclado a la navegación
  document.addEventListener("pointerup", (e) => { const t = e.target; if (t && t.matches && t.matches("input[type=range]")) setTimeout(() => t.blur(), 0); });
  document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("button"); if (b && e.detail > 0 && !b.closest("#menu")) setTimeout(() => b.blur(), 0); });
  let tx = null;
  $("#deck").addEventListener("touchstart", e => { if (e.target.closest("input, canvas, .ix, video, .s2 svg")) { tx = null; return; } tx = e.touches[0].clientX; }, { passive: true });
  $("#deck").addEventListener("touchend", e => { if (tx === null) return; const dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 50) (dx < 0 ? next : prev)(); tx = null; });

  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  function toggleFs() {
    const d = document.documentElement;
    try { const p = fsEl() ? (document.exitFullscreen || document.webkitExitFullscreen).call(document) : (d.requestFullscreen || d.webkitRequestFullscreen).call(d); if (p && p.catch) p.catch(() => {}); } catch (e) {}
  }
  $("#fs").addEventListener("click", toggleFs);
  ["fullscreenchange", "webkitfullscreenchange"].forEach(n => document.addEventListener(n, () => { document.body.classList.toggle("fullscreen", !!fsEl()); setTimeout(fit, 60); }));

  /* ---------- carril de secciones y menú ---------- */
  function buildNav() {
    const secs = [...new Set(slides.map(s => s.dataset.sec).filter(Boolean))];
    const rail = $("#rail");
    secs.forEach(sec => {
      const b = document.createElement("button"); b.dataset.sec = sec; b.textContent = sec; b.title = "Ir a la sección " + sec;
      b.addEventListener("click", () => go(slides.findIndex(s => s.dataset.sec === sec)));
      rail.appendChild(b);
    });
    const grid = $(".menu-grid", menu);
    const e1 = document.createElement("section"); e1.innerHTML = "<h4>Expositor 1</h4>";
    for(let i=0;i<14;i++){
      let b=document.createElement("button");b.dataset.i=i;b.innerHTML="<span>"+(i+1)+"</span>"+slides[i].dataset.title;
      b.onclick=()=>{go(i);toggleMenu(false)};e1.appendChild(b)
    }
    grid.appendChild(e1);
    const groups = new Map();
    slides.forEach((s, i) => { if (s.classList.contains("s-e1")) return; const key = s.dataset.sec ? "Sección " + s.dataset.sec : "Expositor 2"; if (!groups.has(key)) groups.set(key, []); groups.get(key).push(i); });
    groups.forEach((list, key) => {
      const sec = document.createElement("section"); sec.innerHTML = `<h4>${key}</h4>`;
      list.forEach(i => { const b = document.createElement("button"); b.dataset.i = i; b.innerHTML = `<span>${i + 1}</span>${slides[i].dataset.title || ""}`; b.addEventListener("click", () => { go(i); toggleMenu(false); }); sec.appendChild(b); });
      grid.appendChild(sec);
    });
    $("#menuBtn").addEventListener("click", () => toggleMenu());
    $("#menuClose").addEventListener("click", () => toggleMenu(false));
    // botones "ir a la sección" (portada)
    $$("[data-go]").forEach(b => b.addEventListener("click", (ev) => { ev.stopPropagation(); go(slides.findIndex(s => s.dataset.sec === b.dataset.go)); }));
  }

  /* ---------- arranque ---------- */
  D.start = function () {
    D.renderMath();
    D.mods.forEach(fn => { try { fn(); } catch (err) { console.error("módulo:", err); } });
    buildNav();
    fit();
    // #7 abre la diapositiva 7; #7f la abre con todos sus pasos; #15.4 abre la 15 en el paso 4
    const hs = (location.hash || "").replace("#", ""), start = parseInt(hs, 10);
    go(Number.isFinite(start) ? start - 1 : 0, /f$/.test(hs) ? "all" : "none");
    const stepM = hs.match(/^\d+\.(\d+)$/); if (stepM) setFrag(slides[cur], +stepM[1]);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  };
})();

const el=id=>document.getElementById(id),put=(id,s)=>el(id).innerHTML=s,fix=(v,n=2)=>v.toFixed(n).replace('-','−'),mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const blue='#64d7f6',green='#87e4b7',red='#ff877e',gold='#ffbb60',white='#f4f8ff',muted='#b6c8dc',colors=[blue,green,red],reduced=matchMedia('(prefers-reduced-motion: reduce)');
function step(i){D.setFrag(D.slides[D.current()],i)}
function tabs(id,labels,fn,start=0){
 put(id,labels.map(x=>'<button>'+x+'</button>').join(''));
 const set=i=>{[...el(id).children].forEach((b,j)=>b.setAttribute('aria-pressed',i===j));fn(i)};
 [...el(id).children].forEach((b,i)=>b.onclick=()=>set(i));set(start);return set
}
function show(s){put('content',s);el('modal').showModal();el('content').scrollTop=0}
el('modal').onclick=e=>{if(e.target===el('modal'))e.target.close()};
function zoomImg(file){
 show(`<div class="zoom"><img title="Toca para ampliar o reducir" src="assets/img/${file}"></div>`);
 let box=el('content').firstChild,pic=box.firstChild;
 pic.onclick=e=>{let r=pic.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;pic.classList.toggle('large');box.scrollTo(x*pic.width-box.clientWidth/2,y*pic.height-box.clientHeight/2)}
}
const txt=(x,y,t,c=white,align='start',size=23)=>`<text x="${x}" y="${y}" fill="${c}" text-anchor="${align}" font-size="${size}">${t}</text>`,
path=(d,c,w=2,attrs='')=>`<path fill="none" d="${d}" stroke="${c}" stroke-width="${w}" ${attrs}/>`,
svg=(w,h,s)=>`<svg viewBox="0 0 ${w} ${h}">${s}</svg>`,
kpi=(l,v,u='',col=white)=>`<div><small>${l}</small><strong style="color:${col}">${v}</strong> ${u}</div>`,
bar=(l,v,p,c)=>`<div class="meter"><div>${l}<b>${v}</b></div><i><i style="width:${p}%;background:${c}"></i></i></div>`;

const belongs={1:0,2:0,3:1,4:5,'4′':6,5:7,6:4,7:2,8:8,9:8};
const pipeColors=['#1186c4','#137c4e','#bb283f'];
function install(id,mini){
 let root=el(id).attachShadow({mode:'open'});
 root.innerHTML=scheme+`<style>svg{width:100%;height:100%;display:block;background:white;border-radius:10px}.flow{pointer-events:none}.hit{cursor:pointer;fill:transparent;stroke:transparent;stroke-width:6}.hit:focus,.hit:hover{fill:#ffac2625;stroke:#c37502}.beads{stroke-dasharray:2 51;stroke-linecap:round;animation:move 1.15s linear infinite;animation-play-state:var(--run,paused)}@keyframes move{to{stroke-dashoffset:-106}}${mini?'text,.c,.q,.m,.g,.d,.j,.k{display:none}':''}</style>`;
 let s=root.querySelector('svg');s.querySelectorAll('g.q,g.m').forEach(g=>g.remove());s.setAttribute('viewBox','0 0 2290 1040');s.setAttribute('preserveAspectRatio','xMidYMid meet');
 // Clip the legend at the bottom; the full source remains accessible in the zoom viewer.
 let group=document.createElementNS(s.namespaceURI,'g');s.append(group);group.setAttribute('class','flow');
 let sts=[...s.querySelectorAll('g[transform] > text.n')].map(x=>[x.textContent,x.parentNode.getAttribute('transform')]);
 if(!mini){
 let add=(shape,title,fn)=>{s.insertAdjacentHTML('beforeend',shape);let h=s.lastElementChild;h.setAttribute('class','hit');h.setAttribute('tabindex','0');h.setAttribute('role','button');h.setAttribute('aria-label',title);h.innerHTML='<title>'+title+'</title>';h.onclick=fn;h.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.stopPropagation();e.preventDefault();fn()}}};
 regions.forEach(([x,y,w,h],j)=>{let i=j===9?6:j;add(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12"/>`,equipment[i][0],()=>ficha(i))});
 sts.forEach(([v,t])=>add(`<circle transform="${t}" r="39"/>`,'Estado '+v,()=>ficha(belongs[v],v)));
 [[790,136,270,82,'Recipiente de líquido','Almacena el líquido de alta.'],[514,161,92,68,'Filtro deshidratador','Retiene humedad y partículas.'],[253,161,74,68,'Visor de líquido','Permite observar el líquido de la línea de alta.']].forEach(([x,y,w,h,n,t])=>add(`<rect x="${x}" y="${y}" width="${w}" height="${h}"/>`,n,()=>auxCard(n,t)))
 }
 return (stage,key='')=>{
 group.innerHTML=pipes.map(([c,branches,p,d])=>{
 let match=stage?p===stage:branches.includes(key);
 if(!match)return path(d,'#9aabb6',mini?14:9);
 return path(d,pipeColors[c],mini?24:key||stage?17:12)+path(d,'white',mini?12:7,'class="beads"')
 }).join('');
 let rr=[[],[0],[1],[5,6],[7],[3],[4,2],[8],[]][stage];
 rr.forEach(i=>{let [x,y,w,h]=regions[i];group.insertAdjacentHTML('beforeend',`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="#f4a23c18" stroke="#d68500" stroke-width="${mini?18:7}"/>`)})
 }
}
function plot(id,s,mode,n,lab=false){
 const W=1010,H=lab?485:650,L=72,R=978,T=50,B=H-83;
 const X=v=>L+(R-L)*(mode?(v-.8)/1.15:(v-140)/340),Y=v=>B-(B-T)*(mode?(v+45)/120:Math.log(v)/Math.log(30));
 const xy=r=>[X(r[mode?3:0]),Y(r[mode?2:1])],d=a=>'M'+a.map(r=>xy(r).join(',')).join('L');
 let t=txt(L,28,mode?'T (°C)':'P absoluta (bar) · escala logarítmica')+txt((L+R)/2,H-10,mode?'Entropía específica, s (kJ/(kg·K))':'Entalpía específica, h (kJ/kg)',white,'middle');
 let ys=mode?Array.from({length:12},(_,i)=>i*10-40):lab?[1,2,4,6,10,15,20,30]:[1,2,3,4,5,6,8,10,15,20,30],xs=mode?Array.from({length:12},(_,i)=>(8+i)/10):Array.from({length:18},(_,i)=>140+20*i);
 for(let v of ys)t+=path('M'+L+' '+Y(v)+'H'+R,'#324255',1)+txt(L-13,Y(v)+7,String(v).replace('-','−'),muted,'end',21);
 for(let v of xs)t+=path('M'+X(v)+' '+T+'V'+B,'#324255',1)+txt(X(v),B+32,mode?fix(v):v,muted,'middle',21);
 t+=`<defs><clipPath id="clip${id}"><rect x="${L}" y="${T}" width="${R-L}" height="${B-T}"/></clipPath></defs><g clip-path="url(#clip${id})">`;
 for(let [key,a] of Object.entries(curves)){
 if(/^(burbuja|rocio)$/.test(key))t+=path(d(a),'#cedce9',3);
 else if(mode?/^(isob|bif|isoX)/.test(key):/^iso[TXS]/.test(key))t+=path(d(a),key.startsWith('isoT')?'#705844':'#3d5c70',1.3,key.startsWith('isoX')?'stroke-dasharray="3 5"':'')
 }
  const segments=[[1,'12',red],[2,'23',red],[3,'34',green],[4,'45',green],[4,'48',green],[5,'48',green],[6,'56',blue],[6,'67',blue],[7,'89',gold],[8,'71',blue],[8,'91',blue]];
 for(let [p,k,col] of segments){
 if(n&&p>n)continue;
 let a=[s[k[0]],s[k[1]]];

 if(!lab&&curves['t'+k])a=curves['t'+k];
 if(mode&&p===8){
 let mid=curves.t917.filter(r=>r[0]>Math.min(a[0][0],a[1][0])&&r[0]<Math.max(a[0][0],a[1][0]));
 a=[a[0],...(k==='71'?mid.reverse():mid),a[1]]
 }
 let dash=p===4||p===7;
 t+=path(d(a),col,p===n?5.5:4,(dash?'stroke-dasharray="7 5" ':'')+(!lab&&p===n&&!dash?'pathLength="1" class="trace"':''));
 if(p===n&&!lab)t+=path(d(a),'white',4,'class="stream"');
 // Place arrowheads at half arc length in display coordinates.
 const pts=a.map(xy),len=pts.slice(1).map(([x,y],i)=>Math.hypot(x-pts[i][0],y-pts[i][1]));
 let sum=len.reduce((a,b)=>a+b,0),r=sum/2;
 if(sum>38)for(let i=0;i<len.length;i++){
 if(r>len[i]){r-=len[i];continue}
 let [x,y]=mix(pts[i],pts[i+1],r/len[i]),ang=Math.atan2(pts[i+1][1]-pts[i][1],pts[i+1][0]-pts[i][0])*180/Math.PI;
 t+=`<path transform="translate(${x} ${y}) rotate(${ang})" d="M9 0L-8 -7V7Z" fill="${col}"/>`;break
 }
 }
 t+='</g>';
 let offsets=mode?[0,[31,20],[32,0],[-26,-24],[42,29],[-32,-8],[-26,25],[-29,29],[-30,-24],[33,4]]:[0,[0,42],[26,-22],[-25,-25],[34,27],[-33,-5],[-30,19],[-32,18],[30,-20],[32,18]];
 for(let i=1;i<=9;i++){
 let [x,y]=xy(s[i]),[u,v]=offsets[i],c=[0,blue,red,red,green,green,blue,blue,green,blue][i];
 t+=`<g class="pt" tabindex="0" role="button" aria-label="Estado ${i}" data-n="${i}">${path('M'+x+' '+y+'l'+u+' '+v,c,1.5)}<circle cx="${x}" cy="${y}" r="4.5" fill="${c}"/><rect x="${x+u-(i===4?31:16)}" y="${y+v-16}" width="${i===4?62:32}" height="32" rx="16" fill="#09121b" stroke="${c}" stroke-width="2"/>${txt(x+u,y+v+7,i===4?'4,4′':i,white,'middle',21)}</g>`
 }
 put(id,svg(W,H,t));
 el(id).querySelectorAll('.pt').forEach(g=>{
    const state=+g.dataset.n;
    g.onclick=()=>stateInfo(state);
    g.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();e.stopPropagation();stateInfo(state)}}
  })
}


const O=Object.fromEntries(curves.puntos.map(([state,...row])=>[state,row]));
O['4′']=O[4];
const tag=code=>'<span class="tag '+code+'">'+originName[code]+'</span>';
const tagged=(code,text)=>'<div class="tagline">'+tag(code)+' '+text+'</div>';
const cardButton=key=>`<button class="decision" onclick="openCard('${key}')">Ficha de decisión →</button>`;
const fieldNames=['QUÉ USÉ','POR QUÉ','DE DÓNDE SALE','POR QUÉ ESA FUENTE','QUÉ DESCARTÉ'];
function fields(key){
 return cards[key].fields.map(([origin,value],i)=>`<div class="field"><h4>${fieldNames[i]}</h4><div>${tag(origin)} ${value}</div></div>`).join('')
}
function openCard(key){show('<h3>Ficha de decisión</h3><div class="fields">'+fields(key)+'</div>')}
function imageTile(id,i,extra=''){
 let [n,m,f]=equipment[i],caption=i===1||i===2?'Dibujo del fabricante':i===3?'Fotografía de la serie FR':i===7?'Imagen de referencia':'Fotografía del equipo';
 put(id,`<button class="imageTile" onclick="zoomImg('${f}')"><img src="assets/img/${f}" alt="${m}"></button><small>${caption} · ${m}</small>${extra}`)
}
function photo(id,file,alt){put(id,`<div class="fruitPhoto"><img src="assets/img/${file}.jpg" alt="${alt}"></div>`)}
function verdict(k,label,title,body,comment,origin='M'){
 return `<div class="outcome">${label}</div><h2>${title}</h2>${tagged(origin,body)}<div class="detail">${comment}</div>${cardButton(k)}`
}
const briefDraw=install('briefMap',true);
tabs('briefList',requirements.map(x=>x[0]),i=>{
 const [name,kind,why,branch,highlight,key]=requirements[i];
 briefDraw(0,branch==='pb'?'':branch);
 const g=el('briefMap').shadowRoot.querySelector('.flow');
 for(const id of highlight){let [x,y,w,h]=regions[id];g.insertAdjacentHTML('beforeend',`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="18" fill="#f0af3455" stroke="#c77700" stroke-width="14"/>`)}
 put('briefExplain',tagged(kind,name)+'<h3>'+why+'</h3>'+cardButton(key))
});
function network(independent){
 // Each loop is directed. The common branch reduces intermediate pressure before merging.
 const box=(x,y,w,t,c)=>`<rect x="${x}" y="${y}" width="${w}" height="54" rx="12" stroke="${c}" stroke-width="3" fill="#142638"/>${txt(x+w/2,y+35,t,c,'middle',23)}`;
 let g='';
 const line=(d,c)=>path(d,c,6)+path(d,'white',4,'class="stream"');
 if(independent){
  for(const [y,fruit,col] of [[85,'Piña',blue],[280,'Plátano',green]]){
   g+=line('M145 '+y+'h85',col)+line('M430 '+y+'h75',red)+line('M675 '+y+'h35v86H80v-58',red)+box(15,y-26,131,fruit,col)+box(228,y-26,203,'Compresor',white)+box(501,y-26,180,'Condensador',red)+txt(380,y+117,'Líquido → expansión → evaporador',muted,'middle')
  }
 }else{
  g+=line('M172 160h195v65h63',blue)+line('M172 310h18',green)+line('M282 310h85v-85h63',blue)+line('M581 225h40',red)+line('M708 195V83H90v47',red)+line('M90 83H16v200',red);
  g+=box(14,133,157,'Piña',blue)+box(14,283,157,'Plátano',green)+box(190,283,92,'VRP',gold)+box(429,198,157,'Compresor',white)+box(615,198,160,'Condensador',red)+txt(360,64,'Líquido → alimentación de las dos ramas',muted,'middle')+txt(211,369,'6.80 → 2.00 bar abs.',gold,'middle');
 }
 return svg(790,418,g)
}
tabs('archTabs',['Un compresor','Dos ciclos independientes'],i=>{
 put('architecture',network(i));
 put('archInfo',verdict('common',i?'FUERA DEL ENCARGO':'CUMPLE EL ENCARGO',i?'Dos aspiraciones':'Una aspiración común',i?'Cada cámara comprime desde su propia presión. Evita estrangular el vapor del plátano.':'La VRP mantiene 6.80 bar en el plátano. A su salida, el vapor se une al de piña a 2.00 bar absolutos.',tagged('M',i?'10.82 kW ideales · COP 3.311':'12.08 kW ideales · COP 2.965'),i?'M':'D'))
});
tabs('normList',norms.map(x=>x[1]),i=>{
 let [key,title,kind]=norms[i],f=cards[key].fields;
 put('normInfo',verdict(key,kind,title,f[0][1],tagged(f[1][0],f[1][1]),f[0][0]))
});
const conditions=[['Cámara de piña','pine','−18 °C · 90 % HR','pina_congelada'],['Cámara de plátano','banana','13.5 °C · 90–95 % HR','platano_verde'],['Evaporación de piña','deltaP','7 K de salto','pina_congelada'],['Evaporación de plátano','deltaB','5 K de salto','platano_verde'],['Condensación','condT','35 °C de rocío','lapaz_illimani']];
tabs('condList',conditions.map(x=>x[0]),i=>{
 const [title,k,v,file]=conditions[i],f=cards[k].fields;
 photo('condPhoto',file,title);
 put('condInfo',verdict(k,'CONDICIÓN ADOPTADA',v,f[1][1],tagged(f[2][0],f[2][1])))
});
const seen=new Set();let gasActive=0;
function gasCard(i){
 let [name,status,title,reason,o,ref]=refrigerants[i];
 let temp='gas'+i;
 cards[temp]={fields:[cards.gas.fields[0],['M',reason],[o,ref],['M',i===0?'El fabricante evalúa el mismo desplazamiento y punto de operación.':i===2?'El tratado controla los HCFC como el R-22.':i===3||i===4?'La clasificación de seguridad permite comparar los riesgos del fluido en este servicio.':cards.gas.fields[3][1]],['M',i===5?cards.gas.fields[4][1]:name+' como opción principal en este proyecto.']]};
 return temp
}
tabs('gasList',refrigerants.map(x=>x[0]),i=>{
 let [name,status,title,reason,o,ref]=refrigerants[i];gasActive=i;seen.add(i);
 let key=gasCard(i);
 put('gasInfo',verdict(key,status,title,reason,tagged(o,ref),i===0||i===5?'C':'M'));
 put('progressGas',seen.size===6?tagged('M','Decisión final · R-449A. R-404A queda de respaldo.'):`<small>Opciones revisadas &nbsp; ${seen.size} / 6</small>`);
 [...el('gasList').children].forEach((b,j)=>b.classList.toggle('reviewed',seen.has(j)))
});
function ptText(state){let r=O[state];return state+' · '+stateLabels[state]+' &nbsp; <b>'+fix(r[1],3)+' bar abs. · '+fix(r[2])+' °C</b>'}
function ficha(i,state){
 let [name,model,file,fn,states]=equipment[i],key=decisionsByEquipment[i];
 const localFields=fields(key);
 let why=cards[key].fields[1][1];
 // Keep the circuit display limited to the device function and pressure/temperature.
 const reasons=['Las ramas comparten la misma aspiración.','El vapor de descarga debe volver a líquido antes de las dos expansiones.','La piña necesita evaporación a baja presión.','El plátano necesita conservarse a una temperatura más alta.','Alimenta el evaporador de baja con líquido del separador.','La rama de plátano recibe líquido de alta directamente.','El flotador repone el líquido que consume la rama de piña.','El flash sale hacia la VRP y el líquido del fondo alimenta la piña.','Mantiene el nivel de presión intermedio antes de la unión con el retorno de baja.'];
 const operation=['Comprime el vapor de la aspiración común.','Rechaza calor al aire y condensa el refrigerante.','Extrae calor de la cámara de piña.','Extrae calor de la cámara de plátano.','Expande el líquido de la rama de piña.','Expande el líquido de la rama de plátano.','Regula la alimentación del separador.','Separa líquido y vapor por gravedad.','Regula la presión aguas arriba.'];
 show(`<div class="ficha"><img src="assets/img/${file}" alt="${model}"><div>${tag('C')}<h3>${model}</h3><p>${operation[i]} ${reasons[i]}</p></div></div>${tagged('M',(state?[state]:states).map(ptText).join('<br>'))}<p>${cardButton(key)}</p>`)
}
function auxCard(n,t){show('<h3>'+n+'</h3>'+tagged('M',t)+'<p>'+ptText(3)+'</p>'+cardButton('project'))}
function stateInfo(i){ficha(belongs[i],i)}
const animateFlow=install('circuit',false),mini=install('mini',true);
function zoomCircuit(){
 show('<div class="fullScheme"></div>');let r=el('content').firstChild.attachShadow({mode:'open'});r.innerHTML=scheme+'<style>svg{width:100%;height:auto}g.q,g.m{display:none}</style>';
}
function tour(n,key=0){
 animateFlow(n,['','p','b','f'][key]);
 put('tour',`<div>${tag('M')} <b>${n?actions[n]:['Tres niveles de presión','Piña · Inyección total','Plátano · Retorno por la VRP','Flash · Del separador a la VRP'][key]}</b></div><div>${cardButton('project')} <button onclick="step(${(n+1)%9})">${n===8?'Ver todo':n?'Paso siguiente →':'Recorrido →'}</button></div>`);
 [...el('flowTabs').children].forEach((b,i)=>b.setAttribute('aria-pressed',!n&&i===key))
}
tabs('flowTabs',['Todo','Piña','Plátano','Flash'],i=>{D.setFrag(D.slides[20],0);tour(0,i)});
D.hooks[7]={frag:n=>tour(n)};
function cycle(n){
 mini(n);plot('chart',O,false,n);
 put('process',`<div class="eyebrow">${n?actions[n]:'Recorrido del refrigerante'}</div><p>${processNotes[n]}</p>`)
}
el('phTabs').innerHTML='<button onclick="step(0)">Ver todo</button> <button onclick="const s=D.slides[21];step((s.querySelectorAll(\'.frag.on\').length+1)%9)">Trazar →</button>';
put('results',tagged('M','Resultados del ciclo ideal')+'<div class="four">'+[['0.2458','kg/s · caudal'],['12.08','kW · compresión'],['47.90','kW · rechazo'],['2.965','COP']].map(([n,l])=>'<div><b>'+n+'</b><small>'+l+'</small></div>').join('')+'</div>'+cardButton('ph'));
D.hooks[8]={frag:cycle};cycle(0);
function elevation(z){
 el('altRange').value=z;
 let p=101.325*(1-2.25577e-5*z)**5.2559,ratio=p/101.325,b=z===3650?33651:Math.round(52860*ratio),a=z===3650?6910:Math.round(10855*ratio);
 put('altitude',z+' m');put('atmosphere',tag('M')+' '+fix(p,z===0?3:2)+' kPa');
 put('altCompare',tagged('C','Capacidad del FRB 3900 E en catálogo · 52 860 W')+bar('Piña · requerido 30 000 W',b+' W disponibles',100*ratio,blue)+bar('Plátano · requerido 5816 W',a+' W disponibles',100*ratio,green)+tagged('M','Capacidades corregidas por presión atmosférica, con los saltos térmicos del proyecto.')+'<p>El ventilador desplaza volumen. En altura ese volumen contiene menos masa de aire.</p>');
}
el('altRange').oninput=e=>elevation(+e.target.value);el('altButtons').innerHTML='<button onclick="elevation(0)">Nivel del mar</button> <button onclick="elevation(3650)">La Paz</button> <button onclick="elevation(4000)">4000 m</button>';elevation(3650);
function candidate(id,i,choice,selector=''){
 const [name,status,value,why]=equipChoices[i][choice],k=decisionsByEquipment[i],item=equipment[i];
 const c=i===7?'M':(i===1&&choice===0?'M':'C');
 let note=selector+tagged('M','Criterio · '+(i===7?'reserva de líquido y arrastre':i===8?'presión de ajuste y Kᵥ':'capacidad disponible en el punto de servicio'));
 if(!i)note+=tagged('M','Demanda del 85 % con ambas cámaras y del 14 % con plátano solo.')+tagged('C','ECOLINE figura en la oferta boliviana de Electrofrío.');
 let cls=(status.startsWith('PASA')?'pass':'fail');
 put(id,`<div class="outcome ${cls}">${status}</div><h3>${name}</h3><strong>${value}</strong>${tagged(c,why)}<div class="detail">${note}</div>${cardButton(k)}`);
}
tabs('compressors',equipChoices[0].map(x=>x[0]),i=>{imageTile('compImg',0,i?'':'<small>Imagen del modelo elegido, 6FE.</small>');candidate('compInfo',0,i)},1);
function group(id,imageId,resultId,indices){
 tabs(id,indices.map(i=>equipment[i][0]),k=>{
  let i=indices[k]; imageTile(imageId,i);
  function render(j){
   let buttons=`<div class="subchoices">${equipChoices[i].map(([n],x)=>`<button aria-pressed="${x===j}" data-choice="${x}">${n}</button>`).join('')}</div>`;
   candidate(resultId,i,j,buttons);el(resultId).querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>render(+b.dataset.choice))
  }render(1)
 })
}
group('hxList','hxImage','hxInfo',[1,2,3]);group('valList','valImage','valInfo',[4,5,6,8,7]);
tabs('equipTabs',equipment.map(r=>r[0]),i=>{
 let [n,m,f,t,s,r,a,u,x,docs]=equipment[i],key=decisionsByEquipment[i];
 imageTile('equipPhoto',i,'<div class="specDocs">'+docs.map((d,j)=>`<button onclick="zoomImg('${d}.png')">${i===0?['Selección','Datos','Envolvente'][j]:'Tabla de catálogo'} →</button>`).join(' ')+'</div>');
 put('equipText','<div class="eyebrow">'+n+'</div><h3>'+m+'</h3>'+tagged('M',i===7?'Comprobación del diámetro mínimo por arrastre.':i===8?'Comprobación de Kᵥ en servicio.':'Comparación en condiciones del proyecto.')+bar('Requerido',r+' '+u,100*r/a,blue)+tagged(i===7?'M':'C',i===7?'Dimensión adoptada de fabricación local.':'Selección con datos del fabricante.')+bar('Disponible',a+' '+u,100,green)+'<h3 class="green">'+x+'</h3>'+cardButton(key))
});
const conclusions=[['Un solo compresor','common','La VRP desacopla las presiones de evaporación.'],['R-449A para ambas ramas','gas','El 6FE cubre la carga y el fluido cumple el criterio A1.'],['Separar antes de la piña','sep','Se reduce el vapor que entra al evaporador de baja.'],['Corregir por altitud','method','La capacidad del intercambiador disminuye al reducirse la masa de aire.'],['Regular a carga parcial','close','El compresor debe responder cuando solo pide frío el plátano.']];
tabs('endList',conclusions.map(x=>x[0]),i=>{
 let [t,k,r]=conclusions[i];put('endInfo',verdict(k,'DECISIÓN '+(i+1)+' / 5',t,r,'<h4>En la puesta en servicio</h4><p>Regular capacidad con CRII o variador. Instalar retención a la salida de piña. Ajustar la VRP a 6.15 bar manométricos en La Paz.</p>'))
});
tabs('refTabs',bib.map(x=>x[0]),i=>put('refs',bib[i][1].map(x=>'<p>'+x+'</p>').join('')));
