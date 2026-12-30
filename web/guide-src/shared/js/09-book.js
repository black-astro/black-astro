/* ================================================================
   교재 레이어 (2026-12) — 번호 · 현재 위치 · 북마크 · 장 이동 · 전문가 팁 · 확인할 점
   ----------------------------------------------------------------
   ① 절 5 → 소절 5.1 → 그림 5-1 번호, 제목의 장식(이모지 · 난이도 알약) 정리
   ② 오른쪽 목차: 지금 읽는 절과 소절 강조, 머리글의 현재 위치
   ③ 북마크 · 이전/다음 장 · 코드 줄 번호 · 숫자 열 오른쪽 맞춤
   ④ window.LX_PRO(js/86-pro.js) → 절 끝 "더 알아보기"(접힘)
   ⑤ 절 끝 "확인할 점": 본문의 주의 · 요령에서 문장으로 된 것만 골라 2~3줄로 다시 보여 준다.
   07-study.js 뒤에 로드된다.
   ================================================================ */
(function book(){
  const Q = (s, r) => (r || document).querySelector(s);
  const QA = (s, r) => Array.from((r || document).querySelectorAll(s));
  const LX = window.LX || {}, H = document.documentElement, P = LX.P || {}, ST = LX.study || {};
  const PRO = window.LX_PRO || {};
  const CH = LX.chapters || [];
  const clean = s => (s || "").replace(/\s+/g, " ").trim();
  const EMO = /^[\s\u200d\ufe0f]*(?:(?:\p{Extended_Pictographic}|\p{Regional_Indicator})[\ufe0f\u200d\u{1F3FB}-\u{1F3FF}]*)+\s*/u;
  // 제목 맨 앞의 장식 이모지만 뗀다. ©·™·숫자처럼 글자인 것은 정규식에 걸리지 않게 첫 텍스트에서만.
  const plain = el => { const t = el && el.firstChild; if (t && t.nodeType === 3 && EMO.test(t.data) && !/^\s*[©®™↔↕▶◀]/.test(t.data)) t.data = t.data.replace(EMO, ""); };

  /* ---------- ⑤ 확인할 점 ----------
     주의(warn) → 요령(tip) → 참고 순으로 고른다. 제목이 이미 문장이면 그대로, 짧은 이름표면 바로 뒤 첫 문장을 붙인다.
     다른 탭 안내나 되묻는 제목은 확인할 점이 아니므로 뺀다. */
  const SENT = /(?:니다|세요|어요|아요|에요|예요|이다|한다|된다|없다|있다|않기|하기|두기|쓰기|금지|필수)$/;
  // 앞뒤 문맥이 없으면 뜻을 알 수 없는 말(이것 · 여기 · ②)과 안내문
  const VAGUE = /탭[에으을이은]|섹션|다음 단계|다음 갈|가이드|이 문서|[①-⑳]|(?:^|\s)(?:이게|이건|이걸|이것|이거|그게|그건|그걸|그것|여기|이렇게|그렇게|둘 다|이래도|순서도)|^(?:이|그|저|위|아래|앞) |— (?:이|그|위|아래) |귀찮아/;
  function points(s){
    const o = [];
    QA(".note", s).forEach(n => {
      const c = n.cloneNode(true); QA(".lx-say, .lvl", c).forEach(x => x.remove());
      const b = c.firstElementChild; if (!b || b.tagName !== "B" || n.closest(".stage, details") || clean(b.previousSibling?.textContent)) return;
      const raw = clean(b.textContent), h = raw.replace(EMO, "").replace(/[.:]$/, ""), r = clean(c.textContent).slice(raw.length).trim();
      let t = "";
      if (SENT.test(h) && h.length >= 11 && h.length <= 64) t = h;
      else if (h.length > 2 && h.length <= 22 && !/[?？]$/.test(h) && /^[—–:]/.test(r)){
        const m = r.replace(/^[—–:\s]+/, "").match(/^.{8,72}?(?:니다|세요|어요|아요|에요|예요)(?=[.!](?:\s|$))/);
        if (m) t = h + " — " + m[0];
      }
      if (!t || VAGUE.test(t) || o.some(x => x[1] === t)) return;
      o.push([/\bwarn\b/.test(n.className) ? 0 : /\btip\b/.test(n.className) ? 1 : 2, t]);
    });
    return o.sort((a, b) => a[0] - b[0]).slice(0, 3).map(x => x[1]);
  }

  /* ---------- ① 장 머리 · 절 번호 ---------- */
  QA("main .pane").forEach(pane => {
    const c = CH.find(x => "pane-" + x.t === pane.id), hero = Q(".hero", pane);
    if (hero && c){
      const eb = Q(".eyebrow", hero); if (eb) eb.textContent = c.n + "장 " + c.name;
      QA("h1 br", hero).forEach(b => b.replaceWith(" "));
      QA(".stats span", hero).forEach(x => { if (/^sections?$/i.test(x.textContent.trim())) x.textContent = "절"; });
    }
    QA("section.sec[id]", pane).forEach((s, i) => {
      const nn = Q(".sec-head .no", s), m = clean(nn?.textContent).match(/(\d+)\s*$/), no = m ? +m[1] : i + 1;
      const h2 = Q(".sec-head h2", s), meta = Q(".lx-meta", s);
      if (h2){ h2.dataset.n = no; plain(h2); }
      const lv = h2 && Q(".lvl", h2);
      if (meta){
        if (lv){ lv.textContent = clean(lv.textContent).replace(/[^가-힣A-Za-z ]/g, "").trim(); meta.appendChild(lv); }
        const bm = document.createElement("button"); bm.type = "button"; bm.className = "lx-bm"; bm.dataset.sec = s.id; meta.appendChild(bm);
      }
      QA("h3.sub", s).forEach((h, k) => { h.dataset.n = no + "." + (k + 1); if (!h.id) h.id = s.id + "-" + (k + 1); });
      QA("h3, h4, h5, .stage-title, .stage-title .int, h3 .lvl", s).forEach(plain);
      let f = 0;
      QA(".diag", s).forEach(d => {
        const cap = Q(".cap", d); f++;
        if (cap && !Q(".lx-fig", cap)) cap.insertAdjacentHTML("afterbegin", '<span class="lx-fig">그림 ' + no + "-" + f + "</span>");
      });
      QA(":scope > .ez, :scope > .reach", s).forEach(e => {
        const b = e.firstElementChild;
        if (!b || b.tagName !== "B" || Q(".bd", e)) return;
        const bd = document.createElement("span"); bd.className = "bd";
        while (b.nextSibling) bd.appendChild(b.nextSibling);
        const t = bd.firstChild; if (t && t.nodeType === 3) t.data = t.data.replace(/^\s*[—–-]\s*/, "");
        plain(b); e.appendChild(bd);
      });
      const foot = Q(":scope > .lx-foot", s), p = PRO[s.id];
      const pts = foot ? points(s) : [];
      if (pts.length > 1){
        const u = document.createElement("div"); u.className = "lx-pts"; u.innerHTML = "<b>확인할 점</b><ul></ul>";
        pts.forEach(t => { const li = document.createElement("li"); li.textContent = t; u.lastChild.appendChild(li); });
        foot.before(u);
      }
      if (p && p.t && p.d && foot){
        const a = document.createElement("details"); a.className = "lx-pro";
        a.innerHTML = '<summary><span class="hd">더 알아보기</span> <span class="tt"></span></summary><p>' + p.d + "</p>";
        Q(".tt", a).textContent = p.t;
        if (p.c){
          const pre = document.createElement("pre"), c = document.createElement("code"); pre.className = "code"; pre.dataset.lang = p.l || "";
          c.textContent = p.c; pre.appendChild(c); a.appendChild(pre);
        }
        foot.before(a);
      }
    });
    // 이전 장 · 다음 장
    if (c){
      const i = CH.indexOf(c), nav = document.createElement("nav"); nav.className = "lx-pager"; nav.setAttribute("aria-label", "장 이동");
      [[CH[i - 1], "이전 장", "prev"], [CH[i + 1], "다음 장", "next"]].forEach(([x, l, k]) => {
        if (!x) return;
        const b = document.createElement("button"); b.type = "button"; b.className = k;
        b.innerHTML = "<small>" + l + "</small><b></b>"; Q("b", b).textContent = x.n + "장 " + x.name;
        b.addEventListener("click", () => switchTab(x.t)); nav.appendChild(b);
      });
      pane.appendChild(nav);
    }
  });

  /* ---------- ② 지금 읽는 곳 ----------
     화면 위쪽 1/4 선을 지난 마지막 제목이 "지금". 절이 바뀔 때만 목차를 다시 그린다. */
  const toc = Q("#lxToc");
  let now = null, sub = null, tick = 0, hold = false, hover = false;
  if (toc){
    // 사용자가 직접 굴린 목차는 끌어당기지 않는다 — 링크를 누르거나 장을 바꾸면 다시 따라간다
    ["wheel", "touchmove"].forEach(ev => toc.addEventListener(ev, () => { hold = true; }, { passive:true }));
    toc.addEventListener("pointerdown", e => { if (!e.target.closest("a")) hold = true; }, { passive:true });
    toc.addEventListener("pointerenter", () => { hover = true; }); toc.addEventListener("pointerleave", () => { hover = false; });
    toc.addEventListener("click", e => { if (e.target.closest("a")) hold = false; });
  }
  function where(){
    tick = 0;
    const pane = Q("main .pane.on"); if (!pane) return;
    const y = Math.max(120, innerHeight * .25);
    let s = null;
    for (const x of pane.querySelectorAll("section.sec[id]")){ if (x.getBoundingClientRect().top <= y) s = x; else break; }
    if (s !== now){
      now = s; sub = null;
      QA("a.cur", toc).forEach(a => { a.classList.remove("cur"); a.removeAttribute("aria-current"); }); QA(".lx-subs", toc).forEach(x => x.remove());
      const a = s && Q('.navset.on > a[href="#' + s.id + '"]', toc);
      if (a){
        a.classList.add("cur"); a.setAttribute("aria-current", "location");
        const hs = QA("h3.sub[id]", s);
        if (hs.length > 1){
          const d = document.createElement("div"); d.className = "lx-subs";
          hs.forEach(h => { const l = document.createElement("a"); l.href = "#" + h.id; const c = h.cloneNode(true); QA(".lvl, .lx-say", c).forEach(x => x.remove()); l.textContent = clean(c.textContent); d.appendChild(l); });
          a.after(d);
        }
        if (!hold && !hover && toc.scrollHeight > toc.clientHeight){
          const r = a.getBoundingClientRect(), t = toc.getBoundingClientRect();
          if (r.top < t.top || r.bottom > t.bottom - 60) toc.scrollTop += r.top - t.top - t.height * .3;
        }
      }
      LX.crumb && LX.crumb(pane.id.replace("pane-", ""), s ? Q(".sec-head h2", s).dataset.n + ". " + LX.titleOf(s) : "");
    }
    if (s){
      let h = null; for (const x of s.querySelectorAll("h3.sub[id]")){ if (x.getBoundingClientRect().top <= y) h = x; else break; }
      if (h !== sub){ sub = h; QA(".lx-subs a", toc).forEach(l => l.classList.toggle("cur", !!h && l.getAttribute("href") === "#" + h.id)); }
    }
  }
  const ask = () => { if (!tick) tick = requestAnimationFrame(where); };
  addEventListener("scroll", ask, { passive:true }); addEventListener("resize", ask);

  /* ---------- ③ 장을 열 때 한 번만 다듬는 것들 ---------- */
  function tidy(pane){
    if (!pane) return;
    if (!pane.dataset.lxTidy){
      pane.dataset.lxTidy = "1";
      // 문장이 담긴 표(값 표가 아님)는 본문 글꼴을 쓴다
      QA("table.df", pane).forEach(t => { if (t.closest(".stage")) return; const d = QA("td", t), k = d.filter(x => x.textContent.trim().length > 14 && /[가-힣]/.test(x.textContent)); if (d.length && k.length >= Math.max(2, t.rows.length * .5)) t.classList.add("txt"); });
      QA("table.cheat", pane).forEach(t => {
        const rows = QA("tr", t).filter(r => Q("td", r));
        // 우리말 칸은 고정폭 글꼴을 쓰지 않는다
        rows.forEach(r => { const c = r.cells[0]; if (c && /[가-힣]/.test([...c.childNodes].map(n => n.nodeName === "CODE" ? "" : n.textContent).join(""))) c.classList.add("ko"); }); if (rows.length < 2) return;
        const n = rows[0].children.length;
        for (let c = 1; c < n; c++) if (rows.every(r => r.children.length === n && /^[\s~약≈+\-−]*[\d,.]+\s*(%|ms|µs|us|ns|s|초|분|배|개|KB|MB|GB|B|원|건|회)?$/.test(r.children[c].textContent.trim())))
          QA("tr", t).forEach(r => r.children[c]?.classList.add("num"));
      });
    }
    // 줄이 많고 넘치지 않는 표는 제목 줄을 붙잡아 둔다
    QA(".tw", pane).forEach(w => { const t = Q("table.cheat", w); if (t) w.classList.toggle("lx-stick", t.rows.length > 9 && t.scrollWidth <= w.clientWidth + 1); });
    if (P.ln) QA("pre.code", pane).forEach(p => {
      const c = Q("code", p); if (!c || p.closest(".stage") || Q(".lx-lns", p)) return;
      const n = c.textContent.replace(/\n$/, "").split("\n").length; if (n < 3) return;
      const g = document.createElement("span"); g.className = "lx-lns"; g.setAttribute("aria-hidden", "true"); g.textContent = Array.from({ length:n }, (_, i) => i + 1).join("\n"); p.prepend(g);
    });
  }
  const sw0 = window.switchTab;
  if (typeof sw0 === "function"){
    window.switchTab = function(){ hold = false; const r = sw0.apply(this, arguments); scrollTo({ top:0, behavior:"instant" }); now = undefined; where(); setTimeout(() => tidy(Q("main .pane.on")), 30); return r; };
    window.switchTab.lxWrapped = true;
  }

  /* ---------- 북마크 ---------- */
  ST.bm = Array.isArray(ST.bm) ? ST.bm : [];
  function paintBm(){
    QA(".lx-bm").forEach(b => { const on = ST.bm.includes(b.dataset.sec); b.textContent = on ? "북마크됨" : "북마크"; b.setAttribute("aria-pressed", on ? "true" : "false"); });
    const box = Q(".lx-bml"); if (!box) return;
    box.innerHTML = ST.bm.length ? "" : "<p>절 제목 아래의 ‘북마크’를 누르면 여기에 모입니다.</p>";
    ST.bm.forEach(id => { const s = document.getElementById(id); if (!s) return; const a = document.createElement("a"); a.href = "#" + id;
      const c = CH.find(x => "pane-" + x.t === s.closest(".pane")?.id); a.textContent = (c ? c.n + "장 " : "") + Q(".sec-head h2", s).dataset.n + ". " + LX.titleOf(s); a.addEventListener("click", () => LX.closeSettings()); box.appendChild(a); });
  }
  document.addEventListener("click", e => {
    const b = e.target.closest(".lx-bm"); if (!b) return;
    const i = ST.bm.indexOf(b.dataset.sec); i < 0 ? ST.bm.push(b.dataset.sec) : ST.bm.splice(i, 1); LX.saveStudy && LX.saveStudy(); paintBm();
  });
  // 파이썬 과목의 데모 옵션(애니메이션 · 성능 모니터)은 떠 있는 톱니 대신 읽기 설정에서 연다
  if (typeof optOpen === "function" && Q(".lx-acts")){
    const o = document.createElement("button"); o.type = "button"; o.textContent = "데모 옵션"; o.addEventListener("click", () => { LX.closeSettings(); optOpen(); }); Q(".lx-acts").appendChild(o);
  }
  // 두 열로 놓은 요지의 이름표에는 줄표가 필요 없고, 폴더 그림의 첫 빈 줄은 빈칸으로만 보인다
  QA("main .ez > b:first-child").forEach(b => { b.textContent = b.textContent.replace(/\s*[—:-]\s*$/, ""); });
  QA("main .tree").forEach(t => { const n = t.firstChild; if (n && n.nodeType === 3) n.data = n.data.replace(/^\s*\n/, ""); });
  // 흐름 점은 선 위에서만 보인다 — 상자 안 글자 위를 지나가면 글자가 가려진다
  function dotFix(svg){
    if (!svg || svg.dataset.lxDot) return; svg.dataset.lxDot = "1";
    const box = [...svg.querySelectorAll("rect,circle,ellipse,polygon")].filter(e => !e.closest("defs,marker,clipPath,g[transform]") && !/\b(pk|lane\S*|zone|cld|hl)\b/.test(e.getAttribute("class") || "") && !e.querySelector("animateMotion"))
      .map(e => ({ b:e.getBBox(), round:/circle|ellipse/.test(e.tagName) })).filter(o => o.b.width > 26 && o.b.height > 16);
    svg.querySelectorAll("text").forEach(e => { if (e.closest("defs,g[transform]") || e.hasAttribute("transform")) return; const b = e.getBBox(); if (b.width) box.push({ text:1, b:{ x:b.x - 4, y:b.y + b.height * .15 - 3, width:b.width + 8, height:b.height * .65 + 6 } }); });
    svg.querySelectorAll("animateMotion").forEach(m => {
      const ref = m.querySelector("mpath"), d = m.getAttribute("path") || (ref && svg.querySelector(ref.getAttribute("href") || ref.getAttribute("xlink:href"))?.getAttribute("d")), h = m.parentElement;
      // 06-diag-motion 이 붙인 깜빡임 방지용 투명도는 아래에서 합쳐 다시 만든다. 그림이 직접 정한 투명도는 건드리지 않는다
      const old = h.querySelector('animate[attributeName="opacity"]');
      if (!d || m.hasAttribute("keyPoints") || (old && !h.dataset.fadeSync) || h.closest("g[transform]")) return;
      const p = document.createElementNS("http://www.w3.org/2000/svg", "path"); p.setAttribute("d", d); const L = p.getTotalLength(); if (!L) return;
      const cx = +h.getAttribute("cx") || 0, cy = +h.getAttribute("cy") || 0, N = 120, on = [];
      const at = i => { const q = p.getPointAtLength(L * i / N); return [q.x + cx, q.y + cy]; };
      const inn = (o, x, y) => { const b = o.b, u = (x - b.x) / b.width, v = (y - b.y) / b.height; return o.round ? (u - .5) ** 2 + (v - .5) ** 2 < .25 : u > 0 && u < 1 && v > 0 && v < 1; };
      const pts = Array.from({ length:N + 1 }, (_, i) => at(i)), use = box.filter(o => { const k = pts.filter(q => inn(o, q[0], q[1])).length; return k && k < N * .8; });   // 경로 전체를 품은 것은 배경이다
      for (let i = 0; i <= N; i++) on.push(use.some(o => inn(o, pts[i][0], pts[i][1])) ? 0 : 1);
      if (on.every(Boolean) || !on.some(Boolean)) return;
      // 보이는 구간마다 스르륵 나타났다 사라진다
      const V = [0], T = [0], add = (t, v) => { t = Math.min(1, Math.max(0, t)); if (t <= T[T.length - 1]){ if (v === V[V.length - 1]) return; t = Math.min(1, T[T.length - 1] + .0005); } T.push(t); V.push(v); };
      for (let i = 0; i <= N; i++) if (on[i] && !on[i - 1]){ let j = i; while (on[j + 1]) j++; const a = i / N, z = j / N, f = Math.min(.06, (z - a) / 3); if (z - a >= .04){ add(a, 0); add(a + f, 1); add(z - f, 1); add(z, 0); } i = j; }
      if (T.length < 4) return;
      if (T[T.length - 1] < 1) add(1, 0);
      const an = document.createElementNS("http://www.w3.org/2000/svg", "animate");
      for (const [k, v] of [["attributeName","opacity"],["values",V.join(";")],["keyTimes",T.map(t => +t.toFixed(4)).join(";")],["dur",m.getAttribute("dur")],["begin",m.getAttribute("begin") || "0s"],["repeatCount",m.getAttribute("repeatCount") || "1"]]) an.setAttribute(k, v);
      old && old.remove(); h.appendChild(an);
    });
  }
  window.lxDotFix = dotFix;
  if ("IntersectionObserver" in window){ const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting){ io.unobserve(e.target); dotFix(e.target.querySelector("svg")); } }), { rootMargin:"200px 0px" }); QA("main .diag").forEach(d => { if (d.querySelector("animateMotion")) io.observe(d); }); }
  const prefs0 = LX.onPrefs; LX.onPrefs = () => { prefs0 && prefs0(); tidy(Q("main .pane.on")); ask(); };
  paintBm();
  addEventListener("load", () => { where(); tidy(Q("main .pane.on")); });
  addEventListener("beforeprint", () => QA("main .pane.on .rv").forEach(x => x.classList.add("in")));
})();
