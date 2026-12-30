/* ================================================================
   교재 레이어 (2026-12) — 번호 · 현재 위치 · 북마크 · 장 이동 · 전문가 팁 · AI 에게 물어보기
   ----------------------------------------------------------------
   ① 절 5 → 소절 5.1 → 그림 5-1 번호, 제목의 장식(이모지 · 난이도 알약) 정리
   ② 오른쪽 목차: 지금 읽는 절과 소절 강조, 머리글의 현재 위치
   ③ 북마크 · 이전/다음 장 · 코드 줄 번호 · 숫자 열 오른쪽 맞춤
   ④ window.LX_PRO(js/86-pro.js) → 절 끝 "더 알아보기"(접힘)
   ⑤ 절 · 코드마다 AI 에게 물어볼 문장. 외부로는 아무것도 보내지 않는다(복사 · 링크 열기만).
   07-study.js 뒤에 로드된다.
   ================================================================ */
(function book(){
  const Q = (s, r) => (r || document).querySelector(s);
  const QA = (s, r) => Array.from((r || document).querySelectorAll(s));
  const LX = window.LX || {}, H = document.documentElement, P = LX.P || {}, ST = LX.study || {};
  const GUIDE = LX.guide || "guide";
  const NAME = { java:"자바", kotlin:"코틀린", python:"파이썬", "js-ts":"자바스크립트 · 타입스크립트", csharp:"C# · 유니티", cpp:"C++", c:"C 언어 · 임베디드",
    rust:"러스트", db:"데이터베이스", server:"웹 서버 · 서버 구축", cs:"컴퓨터 과학 기초" }[GUIDE] || document.title;
  const PRO = window.LX_PRO || {};
  const CH = LX.chapters || [];
  const clean = s => (s || "").replace(/\s+/g, " ").trim();
  const EMO = /^[\s\u200d\ufe0f]*(?:(?:\p{Extended_Pictographic}|\p{Regional_Indicator})[\ufe0f\u200d\u{1F3FB}-\u{1F3FF}]*)+\s*/u;
  // 제목 맨 앞의 장식 이모지만 뗀다. ©·™·숫자처럼 글자인 것은 정규식에 걸리지 않게 첫 텍스트에서만.
  const plain = el => { const t = el && el.firstChild; if (t && t.nodeType === 3 && EMO.test(t.data) && !/^\s*[©®™↔↕▶◀]/.test(t.data)) t.data = t.data.replace(EMO, ""); };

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
      foot?.insertAdjacentHTML("afterbegin", '<div class="lx-ask"><span>AI에게 물어보기</span><button type="button" data-ai="b">쉽게 설명</button><button type="button" data-ai="f">따라 하기</button><button type="button" data-ai="x">실무로 깊게</button></div>');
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

  /* ---------- ④ AI 에게 물어보기 ---------- */
  const LV = [["b", "쉽게 설명", "처음이에요"], ["f", "따라 하기", "직접 해 볼래요"], ["x", "실무로 깊게", "이미 써 봤어요"]];
  const codeOf = p => { const c = Q("code", p) || p; const t = c.textContent.trim(); return t.length > 1400 ? t.slice(0, 1400) + "\n…(뒷부분 생략)" : t; };
  function titleOf(s){
    const h = Q(".sec-head h2", s); if (!h) return s.id;
    const c = h.cloneNode(true); QA(".lvl", c).forEach(x => x.remove()); return clean(c.textContent);
  }
  function prompt(lv, s, pre){
    const title = titleOf(s), ez = clean(Q(".ez .bd", s)?.textContent), lead = clean(Q(".sec-head .lead", s)?.textContent);
    const code = pre || Q("pre.code", s), lang = code?.dataset.lang || "";
    const block = code ? "\n\n예제 코드\n```" + lang + "\n" + codeOf(code) + "\n```" : "";
    const about = '"' + NAME + '" 교재에서 "' + title + '" 부분을 읽고 있습니다.' + (ez || lead ? "\n교재의 요점: " + (ez || lead) : "");
    if (lv === "b") return "저는 프로그래밍을 처음 배우는 사람입니다. " + about + (pre ? block : "") +
      "\n\n이렇게 도와주세요.\n1. 전문 용어를 쓰지 말고 일상생활에 빗대어 설명해 주세요.\n" +
      (pre ? "2. 코드를 한 줄씩, 무슨 일을 하는지 쉬운 말로 풀어 주세요.\n" : "2. 꼭 알아야 할 낱말 3개만 골라 뜻을 알려 주세요.\n") +
      "3. 제가 이해했는지 확인할 쉬운 질문을 한 번에 하나씩, 모두 3개 내 주세요. 제가 답하면 맞는지 알려 주고 다음으로 넘어가 주세요.";
    if (lv === "f") return about + " 제 컴퓨터에서 직접 따라 해 보고 싶습니다.\n제 환경: Windows 11 (다르면 여기를 고쳐 주세요)" + block +
      "\n\n이렇게 도와주세요.\n1. 필요한 프로그램 설치부터 한 단계씩 알려 주세요. 한 단계가 끝나면 멈추고, 제가 \"됐어요\"라고 하면 다음 단계로 가 주세요.\n" +
      "2. 명령어나 코드마다 무슨 뜻인지 한 줄로 덧붙여 주세요.\n3. 단계마다 \"이렇게 나오면 성공\"인 화면을 알려 주세요.\n4. 오류가 나면 메시지를 붙여 넣겠습니다. 원인과 고치는 방법을 알려 주세요.";
    return about + " 실무 경험이 있는 개발자 기준으로 답해 주세요." + block +
      "\n\n1. 이 방식의 한계와 대안을 비교하고, 언제 무엇을 고를지 기준을 알려 주세요.\n2. 운영에서 실제로 문제가 되는 상황과 미리 알아채는 방법(지표 · 로그 · 명령)을 알려 주세요.\n" +
      "3. 숙련자도 잘 모르는 표준 기능이나 옵션이 있으면 버전과 함께 알려 주세요.\n4. 주장마다 공식 문서 링크를 붙이고, 확실하지 않은 것은 확실하지 않다고 적어 주세요.";
  }
  let dlg = null, cur = { s:null, pre:null, lv:"b" };
  function build(){
    dlg = document.createElement("dialog");
    dlg.className = "lx-aibox"; dlg.setAttribute("aria-label", "AI에게 물어보기");
    dlg.innerHTML = '<div class="top"><div><h5>AI에게 물어보기</h5><p class="sub"></p></div><button type="button" class="close">닫기</button></div>' +
      '<div class="lv" role="group" aria-label="설명 수준">' + LV.map(l => '<button type="button" data-lv="' + l[0] + '"><b>' + l[1] + "</b><small>" + l[2] + "</small></button>").join("") + "</div>" +
      '<textarea aria-label="AI에게 보낼 문장" spellcheck="false"></textarea>' +
      '<div class="act"><button type="button" class="main copy">문장 복사</button><a class="gpt" target="_blank" rel="noopener noreferrer">ChatGPT에서 열기</a><a class="cld" target="_blank" rel="noopener noreferrer">Claude에서 열기</a></div>' +
      '<p class="tipline">문장은 자유롭게 고쳐 쓰세요. 비밀번호 · 고객 정보 · 회사 내부 코드는 붙여 넣지 마세요. AI의 답은 틀릴 수 있으니 실행 결과와 공식 문서로 확인하세요.</p>';
    document.body.appendChild(dlg);
    const ta = Q("textarea", dlg);
    Q(".close", dlg).onclick = () => dlg.close();
    dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
    QA(".lv button", dlg).forEach(b => b.onclick = () => { cur.lv = b.dataset.lv; fill(); });
    const copy = async () => {
      try { await navigator.clipboard.writeText(ta.value); } catch(e){ ta.focus(); ta.select(); try { document.execCommand("copy"); } catch(_){} }
    };
    const cp = Q(".copy", dlg);
    cp.onclick = async () => { await copy(); cp.textContent = "복사했습니다"; setTimeout(() => { cp.textContent = "문장 복사"; }, 1600); };
    // 주소에 다 못 담는 긴 문장은 복사까지 해 두어 붙여 넣기만 하면 되게
    [[".gpt", "https://chatgpt.com/?q="], [".cld", "https://claude.ai/new?q="]].forEach(([sel, base]) => {
      Q(sel, dlg).addEventListener("click", e => { copy(); const t = ta.value; e.currentTarget.href = base + encodeURIComponent(t.length > 1500 ? t.slice(0, 1500) : t); });
      Q(sel, dlg).href = base;
    });
  }
  function fill(){
    Q(".sub", dlg).textContent = titleOf(cur.s) + (cur.pre ? " — 예제 코드" : "");
    Q("textarea", dlg).value = prompt(cur.lv, cur.s, cur.pre);
    Q("textarea", dlg).scrollTop = 0;
    QA(".lv button", dlg).forEach(b => b.setAttribute("aria-pressed", b.dataset.lv === cur.lv ? "true" : "false"));
  }
  document.addEventListener("click", e => {
    const b = e.target.closest(".lx-ask button[data-ai], .lx-codeask");
    if (!b) return;
    const s = b.closest("section.sec"); if (!s) return;
    if (!dlg) build();
    cur = { s, pre:b.classList.contains("lx-codeask") ? b.closest("pre.code") : null, lv:b.dataset.ai || "b" };
    fill(); dlg.showModal();
  });
  QA("main section.sec pre.code").forEach(p => {
    if (p.closest(".stage") || Q(".lx-codeask", p)) return;
    const b = document.createElement("button");
    b.type = "button"; b.className = "lx-codeask"; b.textContent = "AI 설명"; b.title = "이 코드를 설명해 달라고 물어볼 문장 만들기";
    p.appendChild(b);
  });
})();
