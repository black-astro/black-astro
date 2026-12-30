/* ============================================================
   0-b. 사이드바 = 그룹 · 헤더 = 그 그룹의 탭
   ------------------------------------------------------------
   탭이 열몇 개가 되면서, 사이드바에 탭을 다 세우면 목차가 밀리고
   접어 두면 무엇이 있는지 판단이 안 됐다.

   그래서 둘로 나눴다 —
     · 사이드바에는 '그룹'만 (언어 · 데이터 · 웹 · 심화 …) 늘 다 보인다
     · 헤더에는 '지금 그룹의 탭'만 가로로
   그룹을 고르면 헤더의 탭 줄이 통째로 바뀌고 그 그룹의 첫 탭으로 옮긴다.
   목차는 접지 않는다 — 접는 순간 훑어보기가 안 되기 때문이다.
   ============================================================ */
(function groupNav(){
  const side = document.querySelector("nav.side .navgrp");
  const row  = document.getElementById("tabrow");
  if (!side || !row) return;

  const btns = [...row.querySelectorAll("button[data-g]")];
  const grps = [...side.querySelectorAll("button[data-g]")];

  /* 헤더에는 고른 그룹의 탭만 남긴다 */
  function show(g){
    btns.forEach(b => b.classList.toggle("off", b.dataset.g !== g));
    grps.forEach(x => x.classList.toggle("on", x.dataset.g === g));
    row.scrollLeft = 0;
  }

  /* 그룹 클릭 — 언제나 그 그룹의 첫 탭으로 옮긴다 (헤더 줄과 목차가 함께 바뀐다).
     같은 그룹을 다시 눌러도 첫 탭으로 — "그룹을 고르면 항상 맨 위 탭"이라는
     예측 가능한 규칙 하나만 남긴다. */
  window.pickGroup = function(i){
    const g = String(i);
    const first = btns.find(b => b.dataset.g === g);
    if (!first) return;
    show(g);
    switchTab(first.dataset.t);
  };

  /* ── 모바일 드롭다운도 같은 2단(그룹 → 탭) ──
     좁은 화면에는 사이드바가 없으므로 시트 안에서 그룹을 골라야 한다.
     그룹을 눌러도 시트는 닫지 않는다 — 탭까지 고르고 나가야 하기 때문이다. */
  const sheet  = document.getElementById("tabs");
  const sTabs  = sheet ? [...sheet.querySelectorAll(".tabsl > [data-g]")] : [];
  const sGrps  = sheet ? [...sheet.querySelectorAll(".tabsg button[data-sg]")] : [];

  function showSheet(g){
    sTabs.forEach(b => b.classList.toggle("off", b.dataset.g !== g));
    sGrps.forEach(x => x.classList.toggle("on", x.dataset.sg === g));
  }
  window.pickSheet = function(g){ showSheet(String(g)); };

  /* 탭이 바뀌면(단축키 · 검색 · 시트) 그 탭이 속한 그룹으로 양쪽을 맞춘다 */
  window.tabReveal = function(){
    const on = btns.find(b => b.classList.contains("on"));
    if (!on) return;
    show(on.dataset.g);
    showSheet(on.dataset.g);
  };
  tabReveal();
})();


/* ============================================================
   0-b-2. 탭 버튼과 내용을 서로 가리키게 (읽어 주는 화면)
   ------------------------------------------------------------
   버튼에는 role="tab" 이 있는데 정작 내용 쪽에는 아무 표시가 없었다.
   그래서 낭독기가 "탭"이라고 읽어도 그 탭이 무엇을 여는지,
   지금 읽고 있는 본문이 어느 탭에 속한 것인지는 알려 주지 못했다.
   id 로 양쪽을 묶어 두면 그 두 가지가 함께 읽힌다.

   HTML 을 손대지 않고 여기서 붙이는 이유는, 탭과 pane 이
   가이드마다 열 몇 개씩이라 손으로 맞추면 반드시 어긋나기 때문이다.
   ============================================================ */
(function linkTabPanels(){
  const row = document.getElementById("tabrow");
  if (!row) return;
  const tabs = [...document.querySelectorAll('button[role="tab"][data-t]')];

  document.querySelectorAll(".pane[id]").forEach(pane => {
    if (!pane.id.startsWith("pane-")) return;
    const name = pane.id.slice(5);
    const mine = tabs.filter(b => b.dataset.t === name);
    if (!mine.length) return;

    // 이름표는 헤더 줄의 버튼 하나로 정한다 (시트에도 같은 탭이 한 벌 더 있다)
    const label = mine.find(b => row.contains(b)) || mine[0];
    if (!label.id) label.id = "tabbtn-" + name;

    mine.forEach(b => b.setAttribute("aria-controls", pane.id));
    pane.setAttribute("role", "tabpanel");
    pane.setAttribute("aria-labelledby", label.id);
  });
})();
