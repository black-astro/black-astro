/* ================================================================
   휴대폰 전용 층 (2026-12) — 그림 · 코드 · 표를 좁은 화면에 맞게 다시 짠다
   ----------------------------------------------------------------
   html.lx-m (13-chrome 이 붙인다) 일 때만 일한다. PC 에서는 아무것도 바꾸지 않는다.
   ① 그림 : 680 폭 SVG 를 줄이면 글자가 5px 이 된다. 미리 만들어 둔 배치(js/95-mfig.js,
            tools/mobilefigs.mjs 가 만든다)대로 조각을 세로로 다시 놓는다. 배치가 없는 그림은
            읽을 수 있는 크기로 옆으로 밀어 보고, '가로로 크게 보기'로 화면을 눕혀 본다.
   ② 코드 : 줄마다 감싸 들여쓰기를 지키며 줄바꿈한다. 줄 끝 주석이 안 들어가면 바로 아래 줄로.
            글자 내용은 그대로라 복사 결과가 달라지지 않는다.
   ③ 표   : 들어가면 그대로, 두 칸은 위아래로, 여러 칸은 행마다 묶어서, 숫자 표는 첫 칸을 붙잡고 옆으로.
   ④ 시트 : 뒤로 가기로 닫힌다(CloseWatcher).
   한 번에 다 하면 느리므로 절 단위로, 위에서부터 짬짬이 한다. 멀리 건너뛸 때는 그 앞까지 먼저 끝낸다
   — 나중에 높이가 바뀌면 읽던 자리가 밀리기 때문이다.
   ================================================================ */
(function mobile(){
  const Q = (s, r) => (r || document).querySelector(s), QA = (s, r) => Array.from((r || document).querySelectorAll(s));
  const LX = window.LX || {}, H = document.documentElement, on = () => H.classList.contains("lx-m");
  const el = (t, c) => { const n = document.createElement(t); if (c) n.className = c; return n; };
  let VW = innerWidth;   // innerWidth 를 읽으면 그 자리에서 배치를 다시 계산하므로 바뀔 때만 읽는다
  const NS = "http://www.w3.org/2000/svg";

  /* ---------- ① 그림 ---------- */
  const SHAPE = "rect,circle,ellipse,line,path,polyline,polygon,text,image,use,foreignObject";
  const leaf = v => QA(SHAPE, v).filter(e => !e.closest("defs,marker,clipPath,mask,symbol"));
  // 그림의 지문 — 도형 좌표와 글자가 하나라도 바뀌면 달라진다. 옛 배치가 새 그림에 잘못 붙지 않게 한다
  LX.figKey = v => { let h = 5381; const add = s => { for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; }; const L = leaf(v);
    L.forEach(e => { add(e.tagName); for (const a of ["x","y","x1","y1","x2","y2","cx","cy","r","width","height","d","points"]){ const q = e.getAttribute(a); if (q) add(a + q); } if (e.tagName === "text") add(e.textContent.replace(/\s+/g, " ").trim()); });
    return h.toString(36) + "-" + L.length; };
  /* 재지 않고 계산한다 — DOM 을 고친 뒤 폭을 물으면 그때마다 장 전체를 다시 배치한다(한 장에 2초).
     휴대폰 배치에서는 폭이 규칙으로 정해져 있다: 화면 - 양옆 여백 - 왼쪽 선이 있는 상자의 들여쓰기.
     글자 크기 설정은 .pane 의 zoom 이라 그만큼 나눈다. SVG 글자 크기만 종류별로 한 번씩 읽는다. */
  let SIZE = new Map(); const memo = (m, k, f) => { let v = m.get(k); if (v === undefined){ v = f(); if (v) m.set(k, v); } return v; };
  const ZOOM = { s:.94, l:1.08, xl:1.17 }, CODE_FS = 14, TABLE_FS = 15.5, cssH = getComputedStyle(H), MONO = cssH.getPropertyValue("--mono").trim() || "monospace", SANS = cssH.getPropertyValue("--sans").trim() || "sans-serif";
  const room = e => VW / (ZOOM[H.dataset.fs] || 1) - 40 - (e.closest(".vs") ? 17 : 0) - (e.closest(".note") ? 16 : 0) - (e.closest("li") ? 22 : 0);
  const sizeOf = (e, c) => memo(SIZE, c + "|" + (e.getAttribute("style") || "") + "|" + (e.getAttribute("font-size") || "") + "|" + (e.parentNode.getAttribute("class") || "") + (e.parentNode.getAttribute("font-size") || ""), () => parseFloat(getComputedStyle(e).fontSize));
  function build(src, plan){
    const E = leaf(src), cls = e => e.getAttribute("class") || "", tone = i => { const c = cls(E[i]); return (c.match(/\bbx-(ok|warn|fw|hi|mut)\b/) || [, /\blane/.test(c) ? "lane" : /\bdia\b/.test(c) || E[i].tagName === "polygon" ? "ask" : ""])[1]; };
    const words = t => { const s = QA("tspan", t); return (s.length > 1 && s.some(x => x.hasAttribute("dy") || x.hasAttribute("x")) ? s.map(x => x.textContent.trim()).join(" ") : t.textContent).replace(/\s+/g, " ").trim(); };
    const span = i => { const c = cls(E[i]), m = c.match(/\b(ok|rs|am|cy)-t\b/), n = el("span", "mf-w" + (/\b(val|ttl)\b/.test(c) ? " st" : /\b(ann|tk)\b/.test(c) ? " dm" : "") + (/\bmono\b/.test(c) ? " mono" : "") + (m ? " " + m[1] : "")); n.textContent = words(E[i]); return n; };
    const rows = (d, R) => { R.forEach(r => { const l = el("span", "mf-x" + (r.length > 1 ? " many" : "")); r.forEach(i => l.append(span(i), " ")); d.append(l); }); return d; };
    const font = E.map(e => e.tagName === "text" ? 0 : -1), fs = i => font[i] || (font[i] = sizeOf(E[i], cls(E[i])));
    /* 원본에서 필요한 도형만 남긴 조각. q = [종류, x, y, 폭, 높이, 요소 범위, 배율, 글자 배율, 가로 압축, 줄 나눔] */
    const piece = q => {
      const keep = new Set(); q[5].split(",").forEach(r => { const [a, b] = r.split("-").map(Number); for (let i = a; i <= (b ?? a); i++) keep.add(i); });
      const c = src.cloneNode(true), P = 4, w = q[3] + P * 2, h = q[4] + P * 2, k = q[6], f = q[7], ax = q[8] || 1, cut = {}; (q[9] || []).forEach(([n, ...a]) => cut[n] = a);
      leaf(c).forEach((e, i) => {
        if (!keep.has(i)){ e.remove(); return; }
        if ((f === 1 && ax === 1) || e.tagName !== "text") return;
        const s = fs(i); if (!s || (s >= 12.6 && !q[8])) return;
        e.style.fontSize = (s * f).toFixed(2) + "px";
        const y = e.getAttribute("y"); if (y && !isNaN(y)) e.setAttribute("y", (+y + s * (f - 1) * .34).toFixed(2));
        if (!cut[i]) return;
        const t = words(E[i]).split(" "), a = [0, ...cut[i], t.length], x = e.getAttribute("x") || 0, lh = s * f * 1.16; e.textContent = "";
        for (let j = 0; j < a.length - 1; j++){ const n = document.createElementNS(NS, "tspan"); n.textContent = t.slice(a[j], a[j + 1]).join(" "); n.setAttribute("x", x); n.setAttribute("dy", (j ? lh : -(a.length - 2) * lh / 2).toFixed(2)); e.append(n); }
      });
      if (ax < 1){   // 가로 간격만 줄이고 글자와 점은 제 모양을 지킨다
        const g = document.createElementNS(NS, "g"); g.setAttribute("transform", "scale(" + ax + " 1)"); [...c.childNodes].forEach(n => { if (!/^(defs|title|desc|style)$/.test(n.nodeName)) g.append(n); }); c.append(g);
        leaf(c).forEach(e => { if (/^(text|circle)$/.test(e.tagName)){ const x = parseFloat(e.getAttribute(e.tagName === "text" ? "x" : "cx")) || 0; e.setAttribute("transform", (e.getAttribute("transform") || "") + " translate(" + x + " 0) scale(" + (1 / ax).toFixed(4) + " 1) translate(" + -x + " 0)"); } else e.style.vectorEffect = "non-scaling-stroke"; });
      }
      QA("animateMotion", c).forEach(a => (a.closest("circle,g") || a).remove()); QA("[id]", c).forEach(e => { if (!e.closest("defs")) e.removeAttribute("id"); });
      ["id", "class", "style", "width", "height", "role", "aria-label", "aria-labelledby"].forEach(a => c.removeAttribute(a)); [...c.attributes].forEach(a => { if (a.name.startsWith("data-")) c.removeAttribute(a.name); });
      const vw = +(w * ax).toFixed(1); c.setAttribute("viewBox", [((q[1] - P) * ax).toFixed(1), q[2] - P, vw, h].join(" ")); c.setAttribute("aria-hidden", "true"); c.style.cssText = "width:calc(" + (vw * k).toFixed(1) + "px * var(--mk,1));aspect-ratio:" + vw + "/" + h; return c; };
    const paint = (host, L) => { L.forEach(q => { let d;
      if (q[0] === 0) d = piece(q);
      else if (q[0] === 7){ d = el("div", "mf-pan"); d.append(piece(q)); }
      else if (q[0] === 1) d = rows(el("div", "mf-t"), q[1]);
      else if (q[0] === 2) d = rows(el("div", "mf-b " + tone(q[1]) + (q[3] ? " mid" : "")), q[2]);
      else if (q[0] === 3) d = paint(el("div", "mf-f " + tone(q[1])), q[2]);
      else if (q[0] === 4){ d = el("div", "mf-l"); q[1].forEach(([dir, I]) => { const r = el("span", "mf-r " + dir + (I.length > 2 ? " many" : "")); if (I.length > 2){ const c = el("span", "mf-rc"); I.forEach(i => c.append(span(i))); r.append(c); } else I.forEach(i => r.append(span(i), " ")); d.append(r); }); }
      else if (q[0] === 9){ const t = q[1].map(i => words(E[i])).join(" "); d = el("div", "mf-br" + (t.length > 8 ? " long" : "")); const l = el("span", "mf-bl"); q[1].forEach(i => l.append(span(i), " ")); d.append(l, paint(el("div"), q[2])); }
      else if (q[0] === 6){ d = el("div", "mf-g"); d.append(paint(el("div", "mf-gl"), q[1]), paint(el("div", "mf-gr"), q[2])); }
      else if (q[0] === 8){ d = el("div", "mf-p"); const h = el("div", "mf-ph"); h.append(rows(el("b"), [q[1][0]]), rows(el("b"), [q[1][1]])); d.append(h);
        q[2].forEach(([a, b, fl], i) => { const r = el("div", "mf-pr"), e = el("i"), A = el("div"), Z = el("div"); e.textContent = "="; A.append(piece(a)); Z.append(piece(b)); r.append(A, e, Z); d.append(r); if (fl && i < q[2].length - 1){ const l = el("div", "mf-l"); l.append(el("span", "mf-r d")); d.append(l); } }); }
      else { const nm = q[1].map(a => a[1].map(i => words(E[i])).join(" ")); d = el("ol", "mf-s");
        q[2].forEach(s => { const li = el("li"); if (s.length === 3 && Array.isArray(s[2])){ const h = el("span", "mf-h"), x = el("b"), y = el("b"); x.textContent = nm[s[0]]; y.textContent = nm[s[1]]; h.append(x); if (s[0] !== s[1]) h.append(el("i"), y); li.append(h); if (s[2].length){ const p = el("span", "mf-m"); s[2].forEach(i => p.append(span(i), " ")); li.append(p); } } else { li.className = "memo"; s.forEach(i => li.append(span(i))); } d.append(li); }); }
      host.append(d); }); return host; };
    return paint(el("div", "mf"), plan);
  }
  const MF = window.LX_MF || {};
  function fig(d){
    if (d.dataset.mf || d.closest(".stage,.mf")) return; d.dataset.mf = "1";
    const v = Q(":scope > svg", d) || Q("svg", d); if (!v) return;
    const plan = MF[LX.figKey(v)];
    if (plan) try { const m = build(v, plan); v.before(m); v.classList.add("mf-src"); d.classList.add(Q(".mf-pan", m) ? "mf-part" : "mf-full"); return m; } catch(e){ console.error("그림 재배치", e); }
    const p = el("div", "mf-pan mf-raw"); v.before(p); p.append(v); d.classList.add("mf-part");
  }
  // 조각 안 글자가 바탕에 묻히지 않게 — 화면에 놓인 뒤에야 잴 수 있다
  const inkIO = "IntersectionObserver" in window ? new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; inkIO.unobserve(e.target); window.lxInkFix && QA("svg", e.target).forEach(s => { try { window.lxInkFix(s); } catch(x){} }); }), { rootMargin:"300px 0px" }) : null;
  const ink = m => m && inkIO && inkIO.observe(m);

  /* ---------- ② 코드 ---------- */
  const ART = /[─│┌┐└┘├┤┬┴┼━┃╔╗╚╝═║▼▲▶◀►◄┆┊╭╮╯╰]/, cv = (window.OffscreenCanvas ? new OffscreenCanvas(1, 1) : document.createElement("canvas")).getContext("2d");
  // 문서에 속한 캔버스는 글꼴을 정할 때마다 문서 스타일을 다시 계산한다 → 바뀔 때만 정한다
  let face = ""; const font = f => { if (f !== face) cv.font = face = f; };
  function lines(c){
    const out = []; let cur; const line = () => { cur = el("span", "ml"); out.push(cur); }; line();
    const walk = (n, wrap) => { if (n.nodeType === 3){ n.data.split("\n").forEach((t, i) => { if (i){ const b = el("span", "nl"); b.textContent = "\n"; cur.append(b); line(); } if (!t) return; let x = document.createTextNode(t); for (let j = wrap.length - 1; j >= 0; j--){ const w = wrap[j].cloneNode(false); w.append(x); x = w; } cur.append(x); }); } else if (n.nodeType === 1) n.childNodes.length ? [...n.childNodes].forEach(k => walk(k, [...wrap, n])) : cur.append(n.cloneNode(true)); };
    [...c.childNodes].forEach(n => walk(n, [])); if (out.length > 1 && !cur.textContent) out.pop();
    return out; }
  // 색칠되지 않은 끝 설명( /* … */ , ← … )도 한 덩어리로 묶어 두고, 줄이 넘칠 때 통째로 아랫줄로 내린다
  function tail(l){ const t = l.textContent, m = t.length > 24 && /\S(\s{2,})(?=\/\*|←|└|※|⇒|<!--)/.exec(t); if (!m) return false; let at = m.index + m[0].length; const r = document.createRange(), w = document.createTreeWalker(l, 4); let n, ok = 0; while ((n = w.nextNode())){ if (at < n.length){ r.setStart(n, at); ok = 1; break; } at -= n.length; } if (!ok) return false;
    const nl = Q(".nl", l); nl ? r.setEndBefore(nl) : r.setEnd(l, l.childNodes.length); const s = el("span", "ma"); s.append(r.extractContents()); nl ? nl.before(s) : l.append(s); return !!s.textContent.trim(); }
  function code(pre){
    const c = Q("code", pre); if (!c || pre.closest(".stage,.lab,.play")) return;
    if (!pre.dataset.ml){
      pre.dataset.ml = "1"; const raw = c.textContent, src = raw.replace(/\n$/, "").split("\n");
      if (src.filter(l => ART.test(l)).length > 1){ pre.classList.add("mx"); pre._max = Math.max(...src.map(l => l.length)); }
      else {
        const L = lines(c), ind = src.map(l => l.trim() ? l.match(/^[ \t]*/)[0].replace(/\t/g, "    ").length : 0), unit = Math.min(...ind.filter(Boolean), 99), half = unit >= 4 && unit < 99;   // 네 칸 들여쓰기는 두 칸으로 보인다
        L.forEach((l, i) => { const n = Math.min(ind[i] || 0, 40), v = half ? n / 2 : n; if (n){ l.style.setProperty("--i", v); if (half){ const t = l.firstChild, q = t && t.nodeType === 3 && t.data.match(/^[ \t]+/); if (q){ const s = el("span", "mi"); s.textContent = q[0]; t.data = t.data.slice(q[0].length); l.prepend(s); } } }
          const k = [...l.childNodes].filter(x => x.textContent.trim()), z = k[k.length - 1]; if (k.length > 1 && z.nodeType === 1 && z.classList.contains("t-com")) l._c = 1; else if (tail(l)) l._c = 1; l._t = (src[i] || "").trim(); l._v = v; });
        c.textContent = ""; c.append(...L); pre._l = L;
        if (L.length > 48){ const b = el("button", "mfold"); b.type = "button"; b.textContent = "코드 " + L.length + "줄 모두 보기"; b.addEventListener("click", () => { pre.classList.remove("mlong"); b.remove(); }); pre.classList.add("mlong"); pre.append(b); }
      }
    }
    if (pre.dataset.mw == VW) return;
    pre.dataset.mw = VW; const fs = CODE_FS, W = room(pre);
    font(fs + "px " + MONO); const ch = cv.measureText("0").width;
    if (pre._max){ const need = Math.max(...c.textContent.split("\n").map(l => cv.measureText(l).width)); c.style.fontSize = need > W ? Math.max(11, Math.floor(fs * W / need * 10) / 10) + "px" : ""; return; }
    (pre._l || []).forEach(l => { if (l._c) l.classList.toggle("mc", l._t.length * ch * .98 + l._v * ch > W || cv.measureText(l._t).width + l._v * ch > W - 3); });
  }

  /* ---------- ③ 표 ---------- */
  function table(w){
    const t = w.matches("table") ? w : Q("table", w); if (!t || (t.closest(".stage,.lab") && !t.matches(".cheat"))) return;   // 실습이 그리는 데이터표는 건드리지 않는다
    const A = room(t);
    if (t.dataset.mw == Math.round(A)) return; t.dataset.mw = Math.round(A); t.classList.remove("mt-stack", "mt-card", "mt-scroll", "mt-two", "mt-fit");
    const R = [...t.rows]; if (!R.length) return; const n = Math.max(...R.map(r => r.cells.length)), head = Q("th", R[0]) && !Q("td", R[0]) ? R[0] : null, body = R.filter(r => r !== head);
    if (n < 2 || !body.length) return;
    font(TABLE_FS + "px " + SANS); const text = c => Q("br", c) ? [...c.childNodes].map(x => x.nodeName === "BR" ? "\n" : x.textContent).join("") : c.textContent, wide = c => Math.max(...text(c).split("\n").map(x => cv.measureText(x.trim()).width)) + (Q("code", c) ? 8 : 0), col = Array(n).fill(0), len = [];
    const merged = R.some(r => [...r.cells].some(c => c.colSpan > 1 || c.rowSpan > 1)) || body.some(r => r.cells.length !== n);
    if (!merged) R.forEach(r => [...r.cells].forEach((c, i) => { col[i] = Math.max(col[i], wide(c)); if (r !== head) len.push(c.textContent.trim().length); }));
    const pad = 20, sum = col.reduce((a, b) => a + b + pad, 0) - pad; if (!merged && sum <= A){ t.classList.add("mt-fit"); return; }
    if (merged || (n >= 4 && len.reduce((a, b) => a + b, 0) / len.length <= 9)){ t.classList.add("mt-scroll"); return; }
    if (n === 2){ t.classList.add(col[0] <= A * .34 ? "mt-two" : "mt-stack"); return; }
    const big = Math.max(...col); if (sum - big - pad <= A * .5) return;
    if (!t.dataset.mh){ t.dataset.mh = "1"; const hs = head ? [...head.cells].map(c => c.textContent.replace(/\s+/g, " ").trim()) : []; body.forEach(r => [...r.cells].forEach((c, i) => { if (i && hs[i]) c.dataset.h = hs[i]; })); }
    t.classList.add("mt-card");
  }

  /* ---------- 절 단위 처리 ---------- */
  const pend = new Map(); let run = 0;
  const todo = pane => { if (!pend.has(pane)) pend.set(pane, [...pane.children].flatMap(c => c.matches("section.sec, .hero") ? [c] : [c]).filter(c => !c.dataset.lxm)); return pend.get(pane); };
  function sec(s){
    if (s.dataset.lxm) return; s.dataset.lxm = "1";
    const P = QA("pre.code", s); if (P.length && typeof highlight === "function") P.forEach(p => { if (!Q("code[data-hl]", p)) highlight(p.parentElement); });
    const made = QA(".diag", s).map(fig); P.forEach(code); QA("table", s).forEach(table); made.forEach(ink);
  }
  const idle = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout:300 }) : f => setTimeout(() => f(null), 40);
  function start(pane, sync){
    if (!on() || !pane) return; const my = ++run, q = todo(pane); for (let i = 0; i < sync && q.length; i++) sec(q.shift());
    const step = dl => { if (my !== run || !on()) return; do { if (!q.length) return; sec(q.shift()); } while (dl && dl.timeRemaining() > 14); idle(step); }; idle(step);
  }
  // 멀리 건너뛰기 전에 그 앞까지 끝내 둔다
  function upto(id){ const t = document.getElementById(id), pane = t && t.closest(".pane"); if (!on() || !pane) return; const q = todo(pane), s = [...pane.children].find(c => c.contains(t)); let i = q.indexOf(s); for (; i >= 0; i--) sec(q.shift()); }
  const go0 = window.goSec; if (typeof go0 === "function") window.goSec = function(id){ const p = on() && document.getElementById(id)?.closest("main .pane"); if (p && !p.classList.contains("on")) window.switchTab(p.id.replace(/^pane-/, "")); upto(id); return go0.apply(this, arguments); };
  const sw0 = window.switchTab; if (typeof sw0 === "function"){ window.switchTab = function(){ const r = sw0.apply(this, arguments); start(Q("main .pane.on"), 2); return r; }; window.switchTab.lxWrapped = true; }
  LX.mobileAll = pane => { const q = todo(pane); while (q.length) sec(q.shift()); };   // 검사용 — 한 장을 한 번에 끝낸다
  const refit = () => { H.style.setProperty("--mk", Math.max(.8, Math.min(1.16, (VW - 40) / 350)).toFixed(3)); if (!on()) return; const p = Q("main .pane.on"); if (!p) return; QA("pre.code[data-ml]", p).forEach(code); QA("[data-lxm] table", p).forEach(table); };
  addEventListener("resize", () => { if (innerWidth !== VW){ VW = innerWidth; refit(); start(Q("main .pane.on"), 2); } });
  LX.onPhone = () => { VW = innerWidth; refit(); start(Q("main .pane.on"), 2); };
  refit(); start(Q("main .pane.on"), 2);
  // 코드 글꼴이 늦게 오면 글자 폭이 달라진다 → 다시 잰다
  document.fonts?.ready.then(() => { face = ""; QA("pre.code[data-mw]").forEach(p => delete p.dataset.mw); refit(); });

  /* ---------- 가로로 크게 보기 — 원본 그림을 눕힌 화면에 ---------- */
  document.addEventListener("click", e => {
    const z = e.target.closest(".diag .lx-zoom"); if (!z || !on()) return;
    const c = Q(".lx-lb .diag"); if (!c) return; QA(".mf", c).forEach(x => x.remove()); const v = Q("svg", c); if (v){ v.classList.remove("mf-src"); c.prepend(v); } QA(".mf-pan", c).forEach(x => x.remove()); c.className = "diag in"; Q(".lx-lb .x").textContent = "닫기"; v && window.lxInkFix && lxInkFix(v);
  });

  // 검색 결과의 장 이름에서 장식 그림문자를 뗀다
  if (on() && typeof TAB_LABEL === "object") for (const c of LX.chapters || []) if (TAB_LABEL[c.t]) TAB_LABEL[c.t] = c.n + "장 " + c.name;

  /* ---------- ④ 시트 — 뒤로 가기로 닫기 ---------- */
  if ("CloseWatcher" in window){
    const S = [[H, () => H.classList.contains("lx-drawer"), () => LX.drawer(false)], [Q("#toc"), () => Q("#toc").classList.contains("on"), () => tocClose()], [Q("#find"), () => Q("#find").classList.contains("on"), () => findClose()],
      [Q(".lx-tool"), () => Q(".lx-tool").classList.contains("open"), () => LX.closeSettings()], [Q(".lx-subj"), () => Q(".lx-subj").open, () => { Q(".lx-subj").open = false; }]];
    S.forEach(([n, is, close]) => { if (!n) return; let w = null; new MutationObserver(() => { if (is() && !w && on()){ try { w = new CloseWatcher(); w.onclose = () => { w = null; close(); }; } catch(e){} } else if (!is() && w){ const x = w; w = null; x.onclose = null; x.destroy(); } }).observe(n, { attributes:true, attributeFilter:["class", "open"] }); });
  }
})();
