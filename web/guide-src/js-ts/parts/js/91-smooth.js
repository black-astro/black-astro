/* ============================================================
   웹 성능 · 버벅임 탭 데모 (pane-smooth)
   ① 메인 스레드 막기 + FPS  ② 레이아웃 스래싱  ③ 가상 스크롤
   요소가 없으면 조용히 끝나고, 전역에는 아무것도 남기지 않습니다.
   ============================================================ */
(function(){
  "use strict";
  const el = (id) => document.getElementById(id);

  /* 화면 밖으로 나가거나 다른 pane 으로 바뀌면 stop 을 부른다 */
  function stopWhenHidden(stage, stop){
    document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((es) => {
        if (!es[es.length - 1].isIntersecting) stop();
      }).observe(stage);
    }
  }
  function busy(ms){
    const end = performance.now() + ms;
    while (performance.now() < end) { /* 일부러 막는 중 */ }
  }

  /* ---------- ① FPS ---------- */
  (function(){
    const stage = el("sm-stage-fps"), btn = el("sm-fps-toggle"), hit = el("sm-fps-hit");
    const range = el("sm-fps-block"), rangeV = el("sm-fps-blockv");
    const bl = el("sm-ball-left"), bt = el("sm-ball-tf");
    const num = el("sm-fps-num"), worst = el("sm-fps-worst"), msg = el("sm-fps-msg");
    const cv = el("sm-fps-chart");
    if (!stage || !btn || !hit || !range || !rangeV || !bl || !bt || !num || !worst || !msg || !cv) return;

    const LIMIT = 30000, BARS = 80;
    const reduce = window.matchMedia ? matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
    const ctx = cv.getContext && cv.getContext("2d");
    let raf = 0, last = 0, began = 0, painted = 0, oneShot = false, anims = [], gaps = [];

    function draw(){
      if (!ctx) return;
      const w = cv.width, h = cv.height, bw = w / BARS;
      ctx.clearRect(0, 0, w, h);
      gaps.slice(-BARS).forEach((g, i) => {
        const bh = Math.max(2, Math.min(h, g / 130 * h));
        ctx.fillStyle = g > 50 ? "#fb7185" : g > 20 ? "#fbbf24" : "#34d399";
        ctx.fillRect(i * bw, h - bh, bw - 2, bh);
      });
    }
    function clearBalls(){ anims.forEach((a) => a.cancel()); anims = []; }
    function moveBalls(){
      clearBalls();
      if (reduce.matches || !bl.animate) return;
      const dist = Math.max(0, bl.parentElement.clientWidth - 28);
      const opt = { duration: 1800, iterations: Infinity, direction: "alternate", easing: "ease-in-out" };
      anims = [
        bl.animate([{ left: "0px" }, { left: dist + "px" }], opt),
        bt.animate([{ transform: "translateX(0)" }, { transform: "translateX(" + dist + "px)" }], opt)
      ];
    }
    function frame(now){
      raf = requestAnimationFrame(frame);
      if (last) { gaps.push(now - last); if (gaps.length > 240) gaps.shift(); }
      last = now;
      if (now - painted > 250 && gaps.length) {
        painted = now;
        /* 최근 1초치 간격으로 계산 */
        let sum = 0, n = 0, max = 0;
        for (let i = gaps.length - 1; i >= 0 && sum < 1000; i--) { sum += gaps[i]; n++; if (gaps[i] > max) max = gaps[i]; }
        num.textContent = String(Math.round(n * 1000 / sum));
        worst.textContent = max.toFixed(1) + "ms";
        draw();
      }
      if (now - began > LIMIT) { stop("30초가 지나 멈췄습니다. 다시 보려면 시작을 누르세요."); return; }
      if (oneShot) { oneShot = false; busy(1000); }
      else if (+range.value) busy(+range.value);
    }
    function start(){
      if (raf) return;
      gaps = []; last = 0; painted = 0; began = performance.now();
      btn.textContent = "■ 정지"; btn.setAttribute("aria-pressed", "true"); hit.disabled = false;
      msg.textContent = reduce.matches
        ? "기기의 '움직임 줄이기' 설정이 켜져 있어 공은 멈춰 두고 숫자만 보여 드립니다."
        : "막는 시간을 올려 보세요. 붉은 공만 거칠어지고 초록 공은 부드럽게 갑니다.";
      moveBalls();
      raf = requestAnimationFrame(frame);
    }
    function stop(text){
      if (!raf) return;
      cancelAnimationFrame(raf); raf = 0; oneShot = false;
      clearBalls();
      btn.textContent = "▶ 시작"; btn.setAttribute("aria-pressed", "false"); hit.disabled = true;
      msg.textContent = typeof text === "string" ? text : "멈췄습니다. 시작을 누르면 다시 잽니다.";
    }
    btn.addEventListener("click", () => raf ? stop() : start());
    hit.addEventListener("click", () => { if (raf) oneShot = true; });
    range.addEventListener("input", () => { rangeV.textContent = range.value + "ms"; });
    window.addEventListener("resize", () => { if (raf) moveBalls(); }, { passive: true });
    stopWhenHidden(stage, stop);
  })();

  /* ---------- ② 레이아웃 스래싱 ---------- */
  (function(){
    const box = el("sm-th-box"), bad = el("sm-th-bad"), good = el("sm-th-good"), out = el("sm-th-out");
    if (!box || !bad || !good || !out) return;
    const N = 800, res = { bad: null, good: null };
    let items = [], flip = false;

    function build(){
      if (items.length) return;
      const f = document.createDocumentFragment();
      for (let i = 0; i < N; i++) {
        const d = document.createElement("i");
        d.style.cssText = "display:inline-block;height:6px;margin:1px;border-radius:2px;background:var(--cyan);width:10px";
        f.appendChild(d); items.push(d);
      }
      box.appendChild(f);
      void box.offsetHeight;
    }
    function run(kind){
      build();
      flip = !flip;
      const k = flip ? 0.02 : 0.03;
      const t = performance.now();
      if (kind === "bad") {
        for (const d of items) { const w = box.offsetWidth; d.style.width = w * k + "px"; }
      } else {
        const w = box.offsetWidth;
        for (const d of items) d.style.width = w * k + "px";
      }
      void box.offsetHeight;                     /* 마지막 레이아웃까지 포함해 잰다 */
      res[kind] = performance.now() - t;
      const s = (v) => v === null ? "아직" : v.toFixed(1) + "ms";
      out.textContent = "섞어 쓰기 " + s(res.bad) + " · 모아 쓰기 " + s(res.good) +
        (res.bad !== null && res.good > 0 ? " — 약 " + Math.max(1, Math.round(res.bad / res.good)) + "배 차이 (기기마다 다릅니다)" : "");
    }
    bad.addEventListener("click", () => run("bad"));
    good.addEventListener("click", () => run("good"));
  })();

  /* ---------- ③ 가상 스크롤 ---------- */
  (function(){
    const view = el("sm-vs-view"), bV = el("sm-vs-virtual"), bA = el("sm-vs-all");
    const bM = el("sm-vs-mid"), bC = el("sm-vs-clear"), msg = el("sm-vs-msg");
    const total = el("sm-vs-total"), nodes = el("sm-vs-nodes"), ms = el("sm-vs-ms");
    if (!view || !bV || !bA || !bM || !bC || !msg || !total || !nodes || !ms) return;
    const ROW = 32, OVER = 5;
    let mode = "", count = 0, win = null, raf = 0, from = -1, to = -1;

    function row(i){
      const d = document.createElement("div");
      d.style.cssText = "height:" + ROW + "px;line-height:" + ROW + "px;padding:0 12px;box-sizing:border-box;border-bottom:1px solid var(--line-soft);white-space:nowrap;overflow:hidden";
      d.textContent = (i + 1).toLocaleString() + "번째 주문 · " + ((i * 7919) % 90 + 10) * 1000 + "원";
      return d;
    }
    function render(){
      raf = 0;
      if (mode !== "virtual" || !win) return;
      const a = Math.max(0, Math.floor(view.scrollTop / ROW) - OVER);
      const b = Math.min(count, Math.ceil((view.scrollTop + view.clientHeight) / ROW) + OVER);
      if (a === from && b === to) return;
      from = a; to = b;
      const list = [];
      for (let i = a; i < b; i++) list.push(row(i));
      win.style.transform = "translateY(" + a * ROW + "px)";
      win.replaceChildren(...list);
      nodes.textContent = list.length.toLocaleString();
    }
    function reset(){
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      view.replaceChildren(); view.scrollTop = 0;
      mode = ""; count = 0; win = null; from = to = -1;
      total.textContent = "0"; nodes.textContent = "0"; ms.textContent = "–";
    }
    function build(kind){
      reset();
      const t = performance.now();
      mode = kind; count = kind === "virtual" ? 50000 : 5000;
      if (kind === "virtual") {
        const space = document.createElement("div");
        space.style.cssText = "position:relative;overflow:hidden;height:" + count * ROW + "px";
        win = document.createElement("div");
        win.style.cssText = "position:absolute;left:0;right:0;top:0";
        space.appendChild(win); view.appendChild(space);
        render();
      } else {
        const f = document.createDocumentFragment();
        for (let i = 0; i < count; i++) f.appendChild(row(i));
        view.appendChild(f);
        nodes.textContent = count.toLocaleString();
      }
      void view.scrollHeight;                    /* 레이아웃까지 포함해 잰다 */
      ms.textContent = (performance.now() - t).toFixed(1) + "ms";
      total.textContent = count.toLocaleString();
      msg.textContent = kind === "virtual"
        ? "목록을 굴려 보세요. 데이터는 5만 줄인데 줄 요소 수는 거의 그대로입니다."
        : "데이터는 10분의 1인데 요소는 훨씬 많습니다. 다 봤으면 비우기를 누르세요.";
    }
    view.addEventListener("scroll", () => {
      if (mode === "virtual" && !raf) raf = requestAnimationFrame(render);
    }, { passive: true });
    bV.addEventListener("click", () => build("virtual"));
    bA.addEventListener("click", () => build("all"));
    bM.addEventListener("click", () => {
      if (!count) build("virtual");
      view.scrollTop = count * ROW / 2;
    });
    bC.addEventListener("click", () => { reset(); msg.textContent = "비웠습니다. 버튼을 눌러 다시 만들 수 있습니다."; });
  })();
})();
