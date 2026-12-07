/* Animaciones de toda la presentación: cambios de página, entradas y láminas del Expositor 1 */
(() => {
  "use strict";
  const { $, $$, slides } = D, stage = $("#stage"), N1 = 14;
  const OUT = "cubic-bezier(.2,.8,.2,1)", IO = "cubic-bezier(.7,0,.2,1)", BACK = "cubic-bezier(.3,1.5,.5,1)";
  let live = [], timers = [], done = [];
  const an = (el, kf, o = {}) => { const a = el.animate(kf, { easing: OUT, fill: "backwards", duration: 700, ...o }); live.push(a); return a; };
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  function finish() {
    live.forEach(a => a.cancel()); timers.forEach(clearTimeout); done.forEach(f => f());
    live = []; timers = []; done = [];
    $$(".leaving").forEach(s => s.classList.remove("leaving"));
  }

  /* ---------- números que suben hasta su valor ---------- */
  function count(el, delay = 0, dur = 1200) {
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let t;
    while ((t = w.nextNode()) && !/\d/.test(t.data));
    if (!t) return;
    const full = t.data, m = full.match(/^(\D*)(\d+(?:[  ]\d{3})*(?:\.\d+)?)([\s\S]*)$/); if (!m) return;
    const raw = m[2].replace(/[  ]/g, ""), end = +raw, dec = (raw.split(".")[1] || "").length, sep = (m[2].match(/[  ]/) || [""])[0];
    const show = v => { let s = v.toFixed(dec); if (sep) s = s.replace(/\B(?=(\d{3})+$)/g, sep); t.data = m[1] + s + m[3]; };
    let stop = false; done.push(() => { stop = true; t.data = full; }); show(0);
    const t0 = performance.now() + delay;
    (function f(now) { if (stop) return; const k = Math.min(1, Math.max(0, (now - t0) / dur)); if (k < 1) { show(end * (1 - Math.pow(1 - k, 4))); requestAnimationFrame(f); } else t.data = full; })(performance.now());
  }

  /* ---------- títulos palabra por palabra ---------- */
  $$(".headline h1, .intro h2").forEach(h => [...h.childNodes].forEach(n => {
    if (n.nodeType !== 3) return;
    const f = document.createDocumentFragment();
    n.data.split(/(\s+)/).forEach(p => { if (!p.trim()) { f.append(p); return; } const o = document.createElement("span"), i = document.createElement("span"); o.className = "w"; i.textContent = p; o.append(i); f.append(o); });
    n.replaceWith(f);
  }));

  /* ---------- paneles: se animan al entrar y cada vez que se toca una opción ---------- */
  function panelIn(el, d = 0) {
    [...el.children].forEach((c, i) => {
      if (c.matches(".imageTile, .fruitPhoto")) {
        an(c, [{ clipPath: "inset(0 100% 0 0 round 13px)" }, { clipPath: "inset(0 0% 0 0 round 13px)" }], { delay: d, duration: 800, easing: IO });
        const im = $("img", c); if (im) an(im, [{ transform: "scale(1.3)", filter: "blur(5px)" }], { delay: d, duration: 1300 });
      } else if (c.matches(".outcome.pass, .outcome.fail"))
        an(c, [{ opacity: 0, transform: "scale(3) rotate(-9deg)" }, { opacity: 1, transform: "scale(.94) rotate(1deg)", offset: .7 }, { opacity: 1, transform: "none" }], { delay: d + 80, duration: 560 });
      else an(c, [{ opacity: 0, transform: "translateX(56px)", filter: "blur(7px)" }], { delay: d + i * 85, duration: 620 });
    });
    $$(":scope > strong, .meter b", el).forEach(b => count(b, d + 180, 1000));
    if (el.classList.contains("verdictPanel")) {
      const c = $(".fail", el) ? "#ffbb60" : $(".pass", el) ? "#87e4b7" : "#64d7f6";
      an(el, [{ boxShadow: `0 0 0 3px ${c}, 0 0 80px ${c}88` }, { boxShadow: `0 0 0 0 ${c}00, 0 0 0 ${c}00` }], { delay: d, duration: 1300, fill: "none" });
    }
  }
  const PANELS = "briefExplain archInfo normInfo condInfo condPhoto gasInfo compInfo compImg hxInfo hxImage valInfo valImage equipPhoto equipText endInfo refs".split(" ");
  const obs = new MutationObserver(list => new Set(list.map(m => m.target)).forEach(t => { if (t.closest(".slide.active")) panelIn(t); }));

  /* ---------- tus diapositivas ---------- */
  function enter2(sl, d) {
    const q = s => $$(s, sl);
    q("header").forEach(e => an(e, [{ opacity: 0, transform: "translateY(-26px)" }], { delay: d }));
    q("footer").forEach(e => an(e, [{ opacity: 0, clipPath: "inset(0 100% 0 0)" }, { opacity: 1, clipPath: "inset(0 0% 0 0)" }], { delay: d + 350, duration: 1000 }));
    q(".w>span").forEach((e, i) => an(e, [{ transform: "translateY(115%) rotate(5deg)" }], { delay: d + 60 + i * 75, duration: 850 }));
    q(".headactions button, .routes button, article>.decision").forEach((e, i) => an(e, [{ opacity: 0, transform: "scale(.5)" }], { delay: d + 480 + i * 70, duration: 520, easing: BACK }));
    q(".intro .eyebrow, .intro>p, .roles").forEach((e, i) => an(e, [{ opacity: 0, transform: "translateX(-60px)" }], { delay: d + 330 + i * 130 }));
    q(".pair>div").forEach((e, i) => { an(e, [{ clipPath: i ? "inset(100% 0 0 0 round 16px)" : "inset(0 0 100% 0 round 16px)" }, { clipPath: "inset(0% 0 0% 0 round 16px)" }], { delay: d + 180 + i * 160, duration: 1150, easing: IO }); count($("strong", e), d + 900); });
    q(".pair~svg").forEach(e => an(e, [{ opacity: 0, clipPath: "inset(0 0 100% 0)" }, { opacity: 1, clipPath: "inset(0 0 0% 0)" }], { delay: d + 1150, duration: 800 }));
    q(".selector button").forEach((e, i) => an(e, [{ opacity: 0, transform: "translateX(-90px)" }], { delay: d + 240 + i * 65, duration: 640 }));
    q(".panel").forEach(e => an(e, [{ opacity: 0, transform: "perspective(1800px) translateX(130px) rotateY(-16deg)" }], { delay: d + 260, duration: 950 }));
    q(".drawing, #circuit, #chart").forEach(e => an(e, [{ opacity: 0, clipPath: "inset(0 100% 0 0)", transform: "scale(.95)" }, { opacity: 1, clipPath: "inset(0 0% 0 0)", transform: "none" }], { delay: d + 280, duration: 1150, easing: IO }));
    q(".peak, .end").forEach(e => an(e, [{ clipPath: "inset(100% 0 0 0 round 16px)" }, { clipPath: "inset(0% 0 0 0 round 16px)" }], { delay: d + 200, duration: 1100, easing: IO }));
    q(".tagline, #process, #tour, .altitude label, .altitude .eyebrow, #progressGas").forEach((e, i) => { if (!e.closest(PANELS.map(p => "#" + p).join())) an(e, [{ opacity: 0, transform: "translateY(26px)" }], { delay: d + 560 + i * 70 }); });
    q(".four>div").forEach((e, i) => { an(e, [{ opacity: 0, transform: "translateY(34px)" }], { delay: d + 620 + i * 110 }); count($("b", e), d + 700 + i * 110); });
    PANELS.forEach(id => { const e = document.getElementById(id); if (e && sl.contains(e)) panelIn(e, d + 460); });
    if (sl.dataset.anim === "8") autoTrace(d + 1100);
    if (sl.dataset.anim === "9") climb(3650, 0, d + 500, 2400);
  }

  /* ciclo: al entrar se dibuja solo, proceso por proceso */
  let traceT = [];
  const stopTrace = () => { traceT.forEach(clearTimeout); traceT = []; };
  function autoTrace(d) { stopTrace(); for (let n = 1; n <= 9; n++) traceT.push(setTimeout(() => cycle(n % 9), d + (n - 1) * 1150)); }
  D.hooks[8] = { frag: n => { stopTrace(); cycle(n); }, leave: stopTrace };

  /* altitud: sube desde el nivel del mar hasta La Paz */
  let climbId = 0;
  function climb(to, from = +el("altRange").value, delay = 0, dur = 1300) {
    const id = ++climbId, t0 = performance.now() + delay; elevation(from);
    (function f(now) { if (id !== climbId) return; const k = Math.min(1, Math.max(0, (now - t0) / dur)), e = D.ease(k); elevation(k < 1 ? Math.round((from + (to - from) * e) / 10) * 10 : to); if (k < 1) requestAnimationFrame(f); })(performance.now());
  }
  window.climb = climb;
  el("altButtons").innerHTML = [["Nivel del mar", 0], ["La Paz", 3650], ["4000 m", 4000]].map(([n, z]) => `<button onclick="climb(${z})">${n}</button>`).join(" ");
  el("altRange").addEventListener("pointerdown", () => climbId++);
  D.hooks[9] = { leave: () => { climbId++; elevation(3650); } };

  /* ventiladores del esquema girando */
  ["circuit", "mini", "briefMap"].forEach(id => {
    const f = el(id).shadowRoot.querySelector("#fan"); if (!f) return;
    const a = document.createElementNS("http://www.w3.org/2000/svg", "animateTransform");
    Object.entries({ attributeName: "transform", type: "rotate", from: "0", to: "360", dur: "1.6s", repeatCount: "indefinite" }).forEach(([k, v]) => a.setAttribute(k, v)); f.append(a);
  });

  /* ---------- Expositor 1: láminas en imagen, reveladas por piezas (coordenadas 1376 × 768) ---------- */
  const PIC = {
    "01": { bg: "#fff", gap: 150, r: [[0, 98, 1376, 89, "up"], [0, 187, 1376, 91, "up"], [0, 278, 1376, 90, "up"], [0, 368, 1376, 90, "up"], [0, 458, 1376, 92, "up"], [100, 550, 1176, 24, "wipe"], [0, 575, 1376, 43, "up"], [0, 618, 1376, 43, "up"], [0, 661, 1376, 46, "up"]] },
    "03": { bg: "#fff", gap: 260, r: [[675, 0, 26, 620, "down"], [90, 60, 500, 385, "left"], [775, 60, 525, 385, "right"], [40, 450, 620, 60, "up"], [715, 450, 640, 60, "up"], [40, 510, 620, 105, "up"], [715, 510, 640, 105, "up"], [280, 622, 840, 120, "down"]] },
    "07": { bg: "#f8f8f9", gap: 330, r: [[30, 35, 640, 80, "wipe"], [60, 230, 390, 310, "pop"], [480, 230, 420, 310, "pop"], [908, 230, 440, 310, "pop"], [215, 610, 945, 115, "wipe"]] },
    "09": { bg: "#fff", gap: 300, r: [[35, 30, 640, 112, "wipe"], [20, 150, 590, 570, "slow"], [712, 40, 664, 70, "right"], [712, 110, 664, 70, "right"], [712, 190, 664, 62, "right"], [712, 254, 664, 70, "right"], [616, 335, 745, 405, "down"]],
      over: '<path class="air" d="M1235 512H700M1235 568H700"/>' },
    "12": { bg: "url(assets/expositor1/fondo12.png) 0 0 / 100% 100%", gap: 330, r: [[40, 30, 1060, 78, "wipe"], ["c", 414, 416, 244], [602, 171, 230, 76, "right"], [40, 528, 158, 80, "left"], [534, 632, 330, 66, "right"], [780, 280, 540, 60, "up"], [780, 340, 540, 185, "pop"]] },
    "13": { bg: "url(assets/expositor1/fondo13.png) 0 0 / 100% 100%", gap: 420, r: [[40, 36, 900, 74, "wipe"], [20, 112, 970, 640, "slow"], [995, 205, 350, 420, "right"]],
      over: '<path class="cyc" d="M452 594C490 530 545 488 585 459S690 385 718 342H291V594Z"/><circle r="11" class="dot"><animateMotion dur="6s" repeatCount="indefinite" path="M452 594C490 530 545 488 585 459S690 385 718 342H291V594Z"/></circle><circle r="11" class="dot"><animateMotion dur="6s" begin="-3s" repeatCount="indefinite" path="M452 594C490 530 545 488 585 459S690 385 718 342H291V594Z"/></circle>' },
    "14": { bg: "#fff", gap: 230, r: [[60, 40, 900, 80, "wipe"], [200, 130, 340, 180, "left"], [580, 130, 640, 180, "right"], [200, 320, 980, 12, "wipe"], [200, 335, 340, 182, "left"], [580, 335, 640, 182, "right"], [200, 521, 980, 12, "wipe"], [200, 536, 340, 190, "left"], [580, 536, 640, 190, "right"]] }
  };
  const FX = {
    up: [{ opacity: 0, transform: "translateY(60px)" }], left: [{ opacity: 0, transform: "translateX(-140px)" }], right: [{ opacity: 0, transform: "translateX(140px)" }],
    pop: [{ opacity: 0, transform: "scale(.4)" }, { opacity: 1, transform: "scale(1.06)", offset: .65 }, { opacity: 1, transform: "none" }],
    wipe: [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)" }], slow: [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)" }], down: [{ clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0% 0)" }]
  };
  $$(".slide[data-pic]").forEach(sl => {
    const k = sl.dataset.pic, p = PIC[k], src = `assets/expositor1/s${k}.png`;
    let hole = "M0 0H1376V768H0Z", h = "";
    p.r.forEach(r => {
      if (r[0] === "c") { const [, x, y, R] = r; hole += `M${x - R} ${y}A${R} ${R} 0 1 0 ${x + R} ${y}A${R} ${R} 0 1 0 ${x - R} ${y}Z`; h += `<div class="pz ring1" style="left:${x - R}px;top:${y - R}px;width:${2 * R}px;height:${2 * R}px;background-image:url(${src});background-position:${R - x}px ${R - y}px"></div>`; }
      else { const [x, y, w, H] = r; hole += `M${x} ${y}H${x + w}V${y + H}H${x}Z`; h += `<div class="pz" style="left:${x}px;top:${y}px;width:${w}px;height:${H}px;background-image:url(${src});background-position:${-x}px ${-y}px"></div>`; }
    });
    sl.style.background = p.bg;
    sl.innerHTML = `<div class="pic"><img class="full" src="${src}" alt="${sl.dataset.title}"><div class="rest" style="background-image:url(${src});clip-path:path(evenodd,'${hole}')"></div>${h}${p.over ? `<svg class="over" viewBox="0 0 1376 768">${p.over}</svg>` : ""}</div>`;
  });
  function enterPic(sl, d) {
    const p = PIC[sl.dataset.pic]; let end = d;
    an($(".rest", sl), [{ opacity: 0 }], { delay: d, duration: 500 });
    $$(".pz", sl).forEach((e, i) => {
      const r = p.r[i], t = d + 120 + i * p.gap, f = r[4];
      const dur = r[0] === "c" ? 1500 : f === "slow" ? 1700 : 850;
      if (r[0] === "c") an(e, [{ "--a": "0deg" }, { "--a": "360deg" }], { delay: t, duration: dur, easing: IO });
      else an(e, FX[f], { delay: t, duration: dur, easing: /wipe|slow|down/.test(f) ? IO : OUT });
      end = Math.max(end, t + dur);
    });
    an($(".full", sl), [{ opacity: 0 }, { opacity: 0 }], { delay: d, duration: end - d });
    const o = $(".over", sl); if (o) { o.style.visibility = "hidden"; done.push(() => o.style.visibility = ""); later(() => { o.style.visibility = ""; an(o, [{ opacity: 0 }, { opacity: 1 }], { duration: 600 }); }, end - 150); }
  }

  /* ---------- Expositor 1: láminas en HTML ---------- */
  function enterLive(sl, d) {
    const q = s => $$(s, sl);
    q(".titulo").forEach(e => an(e, FX.wipe, { delay: d, duration: 800, easing: IO }));
    const parts = q(".eq-box,.frase,.destacado,.dato-card,.punto,.img-card,.pie-img,.etiqueta-izq,.etiqueta-der,.frase-central,.comparacion,.eq-linea,.tarjeta,.conector-centro,.card-subida,.col-texto,.eq-proy,.flecha-abajo,.resultado-box");
    parts.forEach((e, i) => {
      const t = d + 260 + i * 210, im = e.matches(".img-card");
      an(e, e.matches(".eq-box,.dato-card,.eq-linea,.eq-proy,.resultado-box,.comparacion") ? FX.pop : im || e.matches(".etiqueta-der") ? FX.right : e.matches(".tarjeta,.card-subida,.frase-central,.pie-img") ? FX.up : FX.left, { delay: t, duration: 850 });
      if (im) { const wide = sl.dataset.title.startsWith("Fruto"); an($("img", e), FX.wipe, { delay: t + 300, duration: wide ? 2600 : 1000, easing: wide ? "linear" : IO }); }
      [...(e.querySelector("math")?.children || [])].forEach((m, j) => an(m, [{ opacity: 0 }], { delay: t + 300 + j * 190, duration: 420 }));
      e.querySelectorAll(".dato-num,.dato-principal,.res-valor").forEach(n => count(n, t + 150, 1400));
    });
  }

  const enter = (sl, d) => sl.dataset.pic ? enterPic(sl, d) : sl.classList.contains("live") ? enterLive(sl, d) : enter2(sl, d);

  /* ---------- cambios de página ---------- */
  const curtain = document.createElement("div"); curtain.id = "curtain"; curtain.innerHTML = "<i></i>".repeat(10) + "<b></b>"; stage.append(curtain);
  const cube = a => `perspective(2600px) translateZ(-800px) rotateY(${a}deg) translateZ(800px)`;
  const TR = {
    turn(o, n, f) { // hoja que se voltea
      const top = f ? o : n, low = f ? n : o, a = { transformOrigin: "0% 50%", transform: "perspective(2800px) rotateY(0deg)", filter: "brightness(1)" }, b = { transformOrigin: "0% 50%", transform: "perspective(2800px) rotateY(-100deg)", filter: "brightness(.55)" };
      const c = { transform: "scale(.9)", filter: "brightness(.5)" }, e = { transform: "scale(1)", filter: "brightness(1)" }, op = { duration: 950, easing: "cubic-bezier(.6,.05,.3,1)", fill: "both" };
      top.style.zIndex = 4; done.push(() => top.style.zIndex = "");
      an(top, f ? [a, b] : [b, a], op); an(low, f ? [c, e] : [e, c], op); return [950, 420];
    },
    push(o, n, f) {
      const s = f ? 1 : -1, op = { duration: 850, easing: IO, fill: "both" };
      an(o, [{ transform: "none", filter: "brightness(1)" }, { transform: `translateX(${-34 * s}%) scale(.94)`, filter: "brightness(.25)" }], op);
      an(n, [{ transform: `translateX(${100 * s}%)`, boxShadow: "0 0 120px #000" }, { transform: "none", boxShadow: "0 0 0 #000" }], op); return [850, 380];
    },
    cube(o, n, f) {
      const s = f ? 1 : -1, op = { duration: 1000, easing: IO, fill: "both" };
      an(o, [{ transform: cube(0), filter: "brightness(1)" }, { transform: cube(-90 * s), filter: "brightness(.2)" }], op);
      an(n, [{ transform: cube(90 * s), filter: "brightness(.2)" }, { transform: cube(0), filter: "brightness(1)" }], op); return [1000, 480];
    },
    zoom(o, n, f) {
      const op = { duration: 850, easing: IO, fill: "both" }, a = f ? 2.2 : .5, b = f ? .5 : 2.2;
      an(o, [{ transform: "scale(1)", opacity: 1 }, { transform: `scale(${a})`, opacity: 0 }], op);
      an(n, [{ transform: `scale(${b})`, opacity: 0 }, { transform: "scale(1)", opacity: 1 }], op); return [850, 380];
    },
    iris(o, n) {
      an(n, [{ clipPath: "circle(0% at 50% 50%)" }, { clipPath: "circle(75% at 50% 50%)" }], { duration: 1000, easing: IO, fill: "both" });
      an(o, [{ transform: "scale(1)" }, { transform: "scale(1.15)" }], { duration: 1000, fill: "both" }); return [1000, 420];
    },
    curtain(o, n, f) {
      const bars = $$("i", curtain), lab = $("b", curtain), T = 1500, y = f ? 101 : -101;
      lab.textContent = n.dataset.door || n.dataset.sec || "";
      bars.forEach((b, i) => an(b, [{ transform: `translateY(${y}%)` }, { transform: "none", offset: .36, easing: "linear" }, { transform: "none", offset: .62, easing: IO }, { transform: `translateY(${-y}%)` }], { duration: T - 360, delay: (f ? i : 9 - i) * 40, easing: IO, fill: "both" }));
      an(lab, [{ opacity: 0, letterSpacing: ".5em" }, { opacity: 0, letterSpacing: ".4em", offset: .24 }, { opacity: 1, letterSpacing: ".02em", offset: .46 }, { opacity: 1, letterSpacing: "0em", offset: .6 }, { opacity: 0, letterSpacing: "-.03em", offset: .72 }, { opacity: 0 }], { duration: T, easing: "linear", fill: "both" });
      an(n, [{ opacity: 0 }, { opacity: 0, offset: .5 }, { opacity: 1, offset: .501 }, { opacity: 1 }], { duration: T, easing: "linear", fill: "both" }); return [T, 900];
    }
  };
  function pick(a, b) {
    const lo = Math.min(a, b), hi = Math.max(a, b), s = slides;
    if (lo < N1 && hi >= N1) return "curtain";
    if (hi < N1) return hi === 6 || hi === 12 ? "zoom" : "turn";
    if (s[a].dataset.sec !== s[b].dataset.sec) return "curtain";
    if (hi === 21) return "iris";
    return s[b].dataset.sec === "Selección" ? "cube" : "push";
  }
  D.fx = (old, neu, from, to) => {
    finish(); document.body.classList.toggle("dark", to >= N1);
    if (from === to || !old) { enter(neu, 250); return; }
    old.classList.add("leaving");
    const [T, d] = TR[pick(from, to)](old, neu, to > from), own = live.slice();
    later(() => { old.classList.remove("leaving"); own.forEach(a => a.cancel()); }, T + 30);
    enter(neu, d);
  };

  /* ---------- escarcha de fondo en tus diapositivas ---------- */
  const cv = document.createElement("canvas"); cv.id = "frost"; cv.width = 1600; cv.height = 900; stage.append(cv);
  const cx = cv.getContext("2d"), R = Math.random, fl = Array.from({ length: 60 }, () => ({ x: R() * 1600, y: R() * 900, r: 1 + R() * 2.6, v: .25 + R() * .8, p: R() * 6.3, a: .12 + R() * .4 }));
  (function snow(t) {
    if (document.body.classList.contains("dark") && !document.hidden) {
      cx.clearRect(0, 0, 1600, 900);
      fl.forEach(f => { f.y += f.v; if (f.y > 910) { f.y = -10; f.x = R() * 1600; } cx.globalAlpha = f.a; cx.fillStyle = "#bfeaff"; cx.beginPath(); cx.arc(f.x + Math.sin(t / 1600 + f.p) * 26, f.y, f.r, 0, 7); cx.fill(); });
    }
    requestAnimationFrame(snow);
  })(0);

  /* ↑ ↓ recorren las opciones de la diapositiva */
  document.addEventListener("keydown", e => {
    if (!["ArrowUp", "ArrowDown"].includes(e.key) || $("dialog[open]") || $("#menu.open") || e.target.matches("input")) return;
    const sl = slides[D.current()], box = $(".selector", sl) || $("#flowTabs, #refTabs", sl); if (!box) return;
    const b = $$("button", box), i = b.findIndex(x => x.getAttribute("aria-pressed") === "true"), k = i + (e.key === "ArrowDown" ? 1 : -1);
    e.preventDefault(); if (b[k]) b[k].click();
  });

  PANELS.forEach(id => { const e = document.getElementById(id); if (e) obs.observe(e, { childList: true }); });
  D.start();
})();
if (location.protocol === "https:" && navigator.serviceWorker) navigator.serviceWorker.register("sw.js").catch(() => {});
