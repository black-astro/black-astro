/* ================================================================
   서버 조립 실습 (panes/20-lab.html) — 조립판 · HTTP · 암호화 · TLS · 설정 만들기
   외부로 보내는 것은 없다. 요청은 전부 이 화면 안의 모의 실행이고, 암호화만 실제 Web Crypto.
   ================================================================ */
(function lab(){
  const $id = i => document.getElementById(i);
  const board = $id("labBoard"); if (!board) return;
  const all = (s, r) => [...(r || document).querySelectorAll(s)];
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = ms => new Promise(r => setTimeout(r, calm ? ms / 3 : ms));

  /* ---------- 1. 조립판 ---------- */
  const PARTS = {
    fw:{ n:"방화벽", d:"필요한 문만 엽니다", z:"fw", ok:"443번 문만 열고 나머지는 닫습니다. 건물 출입구의 경비원과 같습니다." },
    web:{ n:"웹서버", d:"Nginx", z:"web", ok:"화면 파일은 바로 내주고, /api 로 시작하는 요청만 뒤로 넘깁니다." },
    cert:{ n:"인증서", d:"HTTPS 자물쇠", z:"web", ok:"이제 오가는 내용이 암호화됩니다. 자물쇠는 웹서버에 달립니다." },
    was:{ n:"WAS", d:"업무 프로그램", z:"was", ok:"로그인 확인이나 목록 조회처럼 요청마다 답이 다른 일을 맡습니다." },
    db:{ n:"DB", d:"MariaDB", z:"db", ok:"사원 정보를 보관합니다. WAS만 말을 걸 수 있는 맨 안쪽에 둡니다." }
  };
  const WRONG = {
    fw:"방화벽은 맨 앞에 서야 합니다. 안쪽에 있으면 이미 들어온 뒤입니다.",
    web:"웹서버는 손님을 처음 맞는 자리입니다. 화면 담당 칸에 놓으세요.",
    cert:"자물쇠는 손님과 직접 이야기하는 웹서버에 답니다.",
    was:"WAS는 웹서버 뒤에서 일합니다. 일 처리 담당 칸에 놓으세요.",
    db:"DB를 앞에 두면 누구나 자료에 손댈 수 있습니다. 가장 안쪽에 놓으세요."
  };
  const TODO = [["static","웹서버를 놓고 회사 로고 보기"],["api","WAS와 DB를 이어 사원 목록 조회하기"],["login","인증서를 달고 안전하게 로그인하기"],["attack","방화벽으로 외부의 DB 접속 막기"]];
  const S = { on:new Set(), done:new Set(), sel:null, busy:false };
  const say = t => { $id("labSay").textContent = t; };
  const zone = z => board.querySelector('.lab-zone[data-z="' + z + '"]');

  function paint(){
    const box = $id("labParts"); box.textContent = "";
    for (const [k, p] of Object.entries(PARTS)){
      if (S.on.has(k)) continue;
      const b = document.createElement("button");
      b.type = "button"; b.className = "lab-part"; b.dataset.p = k;
      b.setAttribute("aria-pressed", S.sel === k ? "true" : "false");
      b.innerHTML = p.n + "<small>" + p.d + "</small>"; box.appendChild(b);
    }
    if (!box.children.length) box.innerHTML = '<span class="lab-res">조각을 모두 놓았습니다. 요청을 보내 보세요.</span>';
    for (const z of ["fw","web","was","db"]){
      const el = zone(z), has = S.on.has(z);
      el.classList.toggle("has", has);
      el.querySelector("b").textContent = has ? PARTS[z].n : "비어 있음";
      el.querySelector("span").textContent = has ? "누르면 뺍니다" : "여기에 놓기";
    }
    board.querySelector(".lab-lock").hidden = !S.on.has("cert");
    $id("labTodo").innerHTML = TODO.map(t => '<li class="' + (S.done.has(t[0]) ? "done" : "") + '">' + t[1] + "</li>").join("");
    gen();
  }
  function place(k, z){
    if (S.busy) return;
    S.sel = null;
    if (PARTS[k].z !== z) say(WRONG[k]);
    else if (k === "cert" && !S.on.has("web")) say("자물쇠를 달 웹서버가 아직 없습니다. 웹서버를 먼저 놓으세요.");
    else { S.on.add(k); say(PARTS[k].n + " — " + PARTS[k].ok); }
    paint();
  }
  // 끌어다 놓기: 마우스 · 터치 공용(포인터 이벤트). 5px 넘게 움직이면 끌기, 아니면 고르기
  $id("labParts").addEventListener("pointerdown", e => {
    const b = e.target.closest(".lab-part"); if (!b || S.busy || e.button) return;
    const k = b.dataset.p, r = b.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY; let ghost = null, over = null;
    const hit = ev => document.elementsFromPoint(ev.clientX, ev.clientY).find(x => x.matches && x.matches("#labLine .lab-zone")) || null;
    const move = ev => {
      if (!ghost && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 5) return;
      if (!ghost){ ghost = b.cloneNode(true); ghost.classList.add("drag"); ghost.style.width = r.width + "px"; document.body.appendChild(ghost); b.style.opacity = ".35"; }
      ghost.style.left = r.left + ev.clientX - x0 + "px"; ghost.style.top = r.top + ev.clientY - y0 + "px";
      const h = hit(ev); if (h !== over){ over?.classList.remove("over"); over = h; h?.classList.add("over"); }
    };
    const end = ev => {
      removeEventListener("pointermove", move); removeEventListener("pointerup", end); removeEventListener("pointercancel", end);
      over?.classList.remove("over"); b.style.opacity = "";
      if (!ghost) return;
      ghost.remove(); S.dragged = Date.now();
      const h = ev.type === "pointerup" && hit(ev);
      if (h) h.dataset.z === "pc" ? say("직원 PC는 요청하는 쪽입니다. 오른쪽 칸에 놓으세요.") : place(k, h.dataset.z);
    };
    addEventListener("pointermove", move); addEventListener("pointerup", end); addEventListener("pointercancel", end);
  });
  board.addEventListener("click", e => {
    if (Date.now() - (S.dragged || 0) < 80) return;
    const p = e.target.closest(".lab-part"), z = e.target.closest("button.lab-zone"), r = e.target.closest("[data-r]");
    if (p){ S.sel = S.sel === p.dataset.p ? null : p.dataset.p; say(S.sel ? PARTS[S.sel].n + "을(를) 골랐습니다. 이제 놓을 칸을 누르세요." : "조각을 하나 골라 보세요."); paint(); board.querySelector('.lab-part[data-p="' + p.dataset.p + '"]')?.focus({ preventScroll:true }); }
    else if (z && !S.busy){
      const k = z.dataset.z;
      if (S.sel) place(S.sel, k);
      else if (S.on.has(k)){ S.on.delete(k); if (k === "web") S.on.delete("cert"); say(PARTS[k].n + "을(를) 뺐습니다. 요청을 보내 어디서 막히는지 보세요."); paint(); }
      else say("먼저 위에서 조각을 고르세요.");
    }
    else if (r) run(r.dataset.r);
  });
  $id("labFill").onclick = () => { if (S.busy) return; Object.keys(PARTS).forEach(k => S.on.add(k)); S.sel = null; say("모든 조각을 놓았습니다. 하나씩 빼 보면 각 조각의 역할이 더 잘 보입니다."); paint(); };
  $id("labReset").onclick = () => { if (S.busy) return; S.on.clear(); S.done.clear(); S.sel = null; $id("labDown").checked = false; $id("labLog").innerHTML = '<li class="mut">위의 요청 버튼을 누르면 한 단계씩 적힙니다.</li>'; say("비웠습니다. 조각을 하나 골라 보세요."); paint(); };

  // 요청 종류와 놓인 조각으로 경로를 만든다 — [칸, 설명, 상태]
  function route(k){
    const h = x => S.on.has(x), down = $id("labDown").checked, st = [], tls = h("cert");
    const add = (z, t, c) => st.push([z, t, c]);
    if (k === "attack"){
      add("pc", "외부의 누군가가 DB의 3306번 문을 두드립니다.");
      if (h("fw")){ add("fw", "방화벽: 3306번은 열지 않은 문입니다. 대답하지 않고 막습니다. 접속 시간 초과.", "ok"); return { st, done:true }; }
      if (h("db")) add("db", "막는 것이 없어 DB까지 닿았습니다. 비밀번호를 무한히 대입해 볼 수 있는 상태입니다.", "no");
      else add("fw", "방화벽이 없지만 아직 DB도 없습니다. DB를 놓고 다시 해 보세요.", "no");
      return { st };
    }
    const what = { static:"GET /logo.png", api:"GET /api/users", login:"POST /api/login" }[k];
    add("pc", "브라우저가 " + what + " 요청을 " + (tls ? "암호화해서" : "그대로") + " 보냅니다.");
    if (!h("web") && !h("was")){ add("web", "받아 줄 프로그램이 없습니다. 연결 거부(ERR_CONNECTION_REFUSED).", "no"); return { st }; }
    if (h("fw")) add("fw", h("web") ? "방화벽: " + (tls ? "443" : "80") + "번은 열어 둔 문입니다. 통과." : "방화벽: WAS가 쓰는 8080번은 닫혀 있습니다. 접속 시간 초과.", h("web") ? "" : "no");
    if (h("fw") && !h("web")) return { st };
    if (h("web")){
      if (k === "static"){ add("web", "웹서버: 갖고 있는 파일이라 바로 내줍니다. WAS는 일하지 않았습니다. 200 OK", "ok"); return { st, done:true }; }
      add("web", "웹서버: /api 로 시작하니 뒤의 WAS로 넘깁니다" + (tls ? ". 자물쇠는 여기서 풉니다" : "") + ".");
      if (!h("was") || down){ add("was", (down && h("was") ? "WAS가 멈춰 있습니다." : "WAS가 없습니다.") + " 웹서버가 대신 502 Bad Gateway를 돌려줍니다.", "no"); return { st }; }
    } else if (down){ add("was", "WAS가 멈춰 있고 앞을 지키는 웹서버도 없습니다. 연결 거부.", "no"); return { st }; }
    if (k === "static"){ add("was", "WAS: 파일도 내줄 수는 있습니다. 200 OK. 다만 계산할 일꾼이 파일 심부름까지 하는 셈입니다.", "ok"); return { st }; }
    add("was", k === "login" ? "WAS: 아이디로 사원을 찾아 비밀번호 해시를 비교하려 합니다." : "WAS: 권한을 확인하고 DB에 사원 목록을 부탁합니다.");
    if (!h("db")){ add("db", "DB가 없어 자료를 찾지 못했습니다. 500 Internal Server Error.", "no"); return { st }; }
    add("db", k === "login" ? "DB: 해당 사원의 비밀번호 해시를 돌려줍니다." : "DB: 사원 3명을 찾아 돌려줍니다.");
    if (k === "login" && !tls){ add("pc", "로그인은 됐지만, 중간에서 엿보면 password=1234 가 그대로 보입니다. 인증서를 달아 보세요.", "no"); return { st }; }
    add("pc", k === "login" ? "로그인 성공. 중간에서는 알아볼 수 없는 글자만 보입니다. 200 OK" : '화면에 목록이 나옵니다. 200 OK · [{"name":"김하나"}, …]', "ok");
    return { st, done:h("web") };
  }
  async function run(k){
    if (S.busy) return; S.busy = true;
    const log = $id("labLog"), dot = $id("labDot"), line = $id("labLine"), { st, done } = route(k);
    log.textContent = ""; let from = null;
    try {
      for (const [z, t, c] of st){
        const el = zone(z), lr = line.getBoundingClientRect(), r = el.getBoundingClientRect();
        const to = "translate(" + (r.left - lr.left + r.width / 2) + "px," + (r.top - lr.top + r.height - 14) + "px)";
        if (from && !calm) await dot.animate([{ transform:from, opacity:1 }, { transform:to, opacity:1 }], { duration:480, easing:"ease-in-out", fill:"forwards" }).finished;
        from = to;
        all(".lab-zone", board).forEach(x => x.classList.remove("now", "bad"));
        el.classList.add(c === "no" ? "bad" : "now");
        const li = document.createElement("li"); if (c) li.className = c; li.textContent = t; log.appendChild(li);
        await wait(650);
      }
      const last = st[st.length - 1];
      say(last[2] === "no" ? "여기서 막혔습니다. " + last[1] : "성공했습니다. " + last[1]);
      if (done){ S.done.add(k); paint(); }
    } finally {
      dot.getAnimations().forEach(a => a.cancel());
      setTimeout(() => all(".lab-zone", board).forEach(x => x.classList.remove("now", "bad")), 1500);
      S.busy = false;
    }
  }

  /* ---------- 6. 설정 파일 만들기 ---------- */
  function gen(){
    const h = x => S.on.has(x), tls = h("cert"), y = [];
    const any = h("web") || h("was") || h("db");
    $id("labGenMsg").textContent = any ? (h("db") && !h("fw") ? "방화벽 조각이 없어 DB의 3306 포트가 밖으로 열린 상태로 만들어졌습니다. 실제로는 이렇게 두지 마세요." : "실습 1의 현재 구성입니다. 밖으로 열린 문은 웹서버뿐입니다.") : "아직 놓은 조각이 없습니다. 실습 1에서 조각을 놓으면 여기에 나타납니다.";
    if (any){
      y.push("services:");
      if (h("web")){
        y.push("  web:", "    image: nginx:stable-alpine", "    restart: unless-stopped", "    ports:", '      - "80:80"'); if (tls) y.push('      - "443:443"');
        y.push("    volumes:", "      - ./conf.d:/etc/nginx/conf.d:ro", "      - ./html:/usr/share/nginx/html:ro"); if (tls) y.push("      - ./certs:/etc/nginx/certs:ro");
        if (h("was")) y.push("    depends_on:", "      - app");
      }
      if (h("was")){
        y.push("  app:", "    image: my-app:1.0        # 내 앱 이미지로 바꾸기", "    restart: unless-stopped");
        if (!h("web")) y.push("    ports:", '      - "8080:8080"');
        if (h("db")) y.push("    environment:", "      DB_URL: jdbc:mariadb://db:3306/intra", "      DB_USER: intra", "    secrets:", "      - db_password", "    depends_on:", "      db:", "        condition: service_healthy");
      }
      if (h("db")){
        y.push("  db:", "    image: mariadb:lts", "    restart: unless-stopped"); if (!h("fw")) y.push("    ports:", '      - "3306:3306"      # 위험: 밖에서 DB가 보입니다');
        y.push("    environment:", "      MARIADB_DATABASE: intra", "      MARIADB_USER: intra", "      MARIADB_PASSWORD_FILE: /run/secrets/db_password", '      MARIADB_RANDOM_ROOT_PASSWORD: "1"', "    secrets:", "      - db_password", "    volumes:", "      - db-data:/var/lib/mysql",
          "    healthcheck:", '      test: ["CMD", "healthcheck.sh", "--connect", "--innodb_initialized"]', "      interval: 10s", "      retries: 10",
          "", "volumes:", "  db-data:", "", "secrets:", "  db_password:", "    file: ./db_password.txt");
      }
    }
    $id("labCompose").textContent = y.join("\n") || "# 조각을 놓으면 만들어집니다";
    const n = [];
    if (h("web")){
      if (tls) n.push("server {", "    listen 80;", "    server_name intra.example.internal;", "    return 301 https://$host$request_uri;", "}", "");
      n.push("server {", tls ? "    listen 443 ssl;" : "    listen 80;", "    server_name intra.example.internal;", "");
      if (tls) n.push("    ssl_certificate     /etc/nginx/certs/server.crt;", "    ssl_certificate_key /etc/nginx/certs/server.key;", "    ssl_protocols       TLSv1.2 TLSv1.3;", "");
      n.push("    # 화면 파일은 바로 내준다", "    root /usr/share/nginx/html;", "    location / {", "        try_files $uri $uri/ /index.html;", "    }");
      if (h("was")) n.push("", "    # /api 로 시작하면 WAS 로 넘긴다", "    location /api/ {", "        proxy_pass http://app:8080;", "        proxy_set_header Host              $host;", "        proxy_set_header X-Real-IP         $remote_addr;", "        proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;", "        proxy_set_header X-Forwarded-Proto $scheme;", "    }");
      n.push("}");
    }
    $id("labNginx").textContent = n.join("\n") || "# 웹서버 조각을 놓으면 만들어집니다";
  }
  paint();

  /* ---------- 3. HTTP 편지 ---------- */
  (function http(){
    const m = $id("lhMethod"), p = $id("lhPath"), a = $id("lhAuth");
    const show = (box, rows) => { box.textContent = ""; rows.forEach(([t, why]) => { const b = document.createElement("button"); b.type = "button"; b.textContent = t || " "; b.onclick = () => { all("#labHttp .lab-http button").forEach(x => x.setAttribute("aria-pressed", x === b)); $id("lhSay").textContent = why; }; box.appendChild(b); }); };
    const upd = () => {
      const M = m.value, P = p.value, img = P === "/logo.png", none = P === "/api/none", one = P === "/api/users/7", body = M === "POST" ? '{"name":"김하나"}' : "";
      const len = s => new TextEncoder().encode(s).length;
      const req = [[M + " " + P + " HTTP/1.1", "첫 줄은 용건입니다. " + ({ GET:"GET은 보여 달라는 뜻", POST:"POST는 새로 등록해 달라는 뜻", DELETE:"DELETE는 지워 달라는 뜻" })[M] + "이고, 그 뒤는 대상의 주소, 마지막은 편지 양식의 버전입니다."],
        ["Host: intra.example.internal", "받는 곳의 이름입니다. 한 서버가 여러 사이트를 맡을 때 이 줄로 구분합니다."],
        [img ? "Accept: image/*" : "Accept: application/json", "이런 모양으로 답해 달라는 부탁입니다. JSON은 프로그램이 읽기 쉬운 글 양식입니다."]];
      if (a.checked) req.push(["Cookie: session=9f2c…", "로그인할 때 받은 번호표입니다. HTTP는 이전 요청을 기억하지 못해서 매번 함께 보냅니다."]);
      if (body) req.push(["Content-Type: application/json", "본문이 어떤 양식인지 알려 줍니다."], ["Content-Length: " + len(body), "본문의 길이(바이트)입니다."]);
      req.push(["", "빈 줄은 머리말이 끝났다는 표시입니다. 이 줄이 없으면 서버는 계속 기다립니다."]); if (body) req.push([body, "본문입니다. 등록할 사원의 정보가 들어 있습니다."]);
      let c, t, b = "";
      if (img) [c, t, b] = M === "GET" ? ["200 OK", "부탁한 것을 잘 찾아 돌려줬다는 뜻입니다. 200번대는 성공입니다.", "(그림 데이터)"] : ["405 Method Not Allowed", "이 주소에는 그 용건을 쓸 수 없다는 뜻입니다."];
      else if (!a.checked) [c, t, b] = ["401 Unauthorized", "누구인지 확인되지 않았다는 뜻입니다. 로그인이 먼저입니다. 누구인지는 알지만 권한이 없을 때는 403입니다.", '{"message":"로그인이 필요합니다"}'];
      else if (none) [c, t, b] = ["404 Not Found", "그런 주소가 없다는 뜻입니다. 400번대는 요청한 쪽에 고칠 것이 있습니다.", '{"message":"없는 주소입니다"}'];
      else if (M === "GET") [c, t, b] = ["200 OK", "성공입니다. 아래 본문에 자료가 들어 있습니다.", one ? '{"id":7,"name":"김하나"}' : '[{"id":7,"name":"김하나"},{"id":8,"name":"이두리"}]'];
      else if (M === "POST") [c, t, b] = one ? ["405 Method Not Allowed", "이미 있는 한 사람의 주소에는 새로 등록할 수 없습니다. /api/users 로 보내세요."] : ["201 Created", "새로 만들어졌다는 뜻입니다. 200보다 더 구체적인 성공입니다.", '{"id":9,"name":"김하나"}'];
      else [c, t, b] = one ? ["204 No Content", "지웠고, 돌려줄 내용은 없다는 뜻입니다."] : ["405 Method Not Allowed", "전체를 한꺼번에 지우는 것은 받아 주지 않습니다. 한 명을 가리키는 주소로 보내세요."];
      const res = [["HTTP/1.1 " + c, t]];
      if (c[0] === "4" && c.startsWith("405")) res.push(["Allow: " + (img ? "GET" : one ? "GET, DELETE" : "GET, POST"), "이 주소에서 쓸 수 있는 용건을 알려 줍니다."]);
      if (c.startsWith("201")) res.push(["Location: /api/users/9", "새로 만든 자료의 주소입니다."]);
      if (b){ res.push(["Content-Type: " + (img ? "image/png" : "application/json"), "답장 본문의 양식입니다."]); if (img) res.push(["Cache-Control: max-age=86400", "하루 동안은 다시 묻지 말고 갖고 있는 것을 쓰라는 뜻입니다."]); res.push(["", "머리말의 끝입니다."], [b, "본문입니다. 화면은 이 자료를 받아 보기 좋게 그립니다."]); }
      show($id("lhReq"), req); show($id("lhRes"), res); $id("lhSay").textContent = "줄을 하나 눌러 보세요.";
    };
    [m, p, a].forEach(x => x.addEventListener("change", upd)); upd();
  })();

  /* ---------- 4. 암호화 ---------- */
  (function crypt(){
    const C = window.crypto && crypto.subtle, te = new TextEncoder(), td = new TextDecoder();
    const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
    if (!C){ $id("lcOut").textContent = "이 브라우저(또는 http 주소)에서는 암호 기능을 쓸 수 없습니다. https 주소로 열어 주세요."; all("#labCrypto button").forEach(b => { b.disabled = true; }); return; }
    let box = null, pair = null, sealed = null;
    const key = async (pw, salt) => C.deriveKey({ name:"PBKDF2", salt, iterations:100000, hash:"SHA-256" }, await C.importKey("raw", te.encode(pw), "PBKDF2", false, ["deriveKey"]), { name:"AES-GCM", length:256 }, false, ["encrypt", "decrypt"]);
    $id("lcEnc").onclick = async () => {
      const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
      const data = await C.encrypt({ name:"AES-GCM", iv }, await key($id("lcKey").value, salt), te.encode($id("lcText").value));
      box = { salt, iv, data }; $id("lcOut").textContent = "잠긴 글  " + hex(data) + "\n\n같은 글을 다시 잠가도 매번 다른 값이 나옵니다. 한 번 쓰고 버리는 값(IV)을 섞기 때문입니다.";
      $id("lcDecOut").textContent = "";
    };
    $id("lcDec").onclick = async () => {
      const o = $id("lcDecOut"); if (!box){ o.textContent = "먼저 잠그기를 누르세요."; return; }
      try { o.textContent = "열렸습니다: " + td.decode(await C.decrypt({ name:"AES-GCM", iv:box.iv }, await key($id("lcKey2").value, box.salt), box.data)); }
      catch(e){ o.textContent = "열리지 않습니다. 잠글 때 쓴 열쇠(" + $id("lcKey").value + ")를 넣어 보세요."; }
    };
    let prev = "";
    const doHash = async () => {
      const h = hex(await C.digest("SHA-256", te.encode($id("lcHash").value))), out = $id("lcHashOut"); out.textContent = "";
      let diff = 0; [...h].forEach((c, i) => { if (prev && prev[i] !== c){ diff++; const e = document.createElement("em"); e.textContent = c; out.appendChild(e); } else out.appendChild(document.createTextNode(c)); });
      out.appendChild(document.createTextNode("\n\n" + (prev ? "64자리 중 " + diff + "자리가 바뀌었습니다(붉은 글자). " : "") + "글이 길든 짧든 항상 64자리이고, 이 값에서 원래 글을 계산해 낼 수는 없습니다.")); prev = h;
    };
    $id("lcHash").addEventListener("input", doHash); doHash();
    $id("lcPair").onclick = async () => {
      const o = $id("lcPairOut"); o.textContent = "만드는 중입니다.";
      pair = await C.generateKey({ name:"RSA-OAEP", modulusLength:2048, publicExponent:new Uint8Array([1, 0, 1]), hash:"SHA-256" }, true, ["encrypt", "decrypt"]);
      o.textContent = "공개 열쇠(나눠 줌)  " + hex(await C.exportKey("spki", pair.publicKey)).slice(48, 128) + "…\n개인 열쇠(서버만)  밖으로 꺼내지 않습니다.";
      $id("lcPub").disabled = false; $id("lcPriv").disabled = true; sealed = null;
    };
    $id("lcPub").onclick = async () => { sealed = await C.encrypt({ name:"RSA-OAEP" }, pair.publicKey, te.encode("서버만 읽을 수 있는 글")); $id("lcPairOut").textContent = "공개 열쇠로 잠근 글\n" + hex(sealed).slice(0, 160) + "…\n\n잠근 사람도 공개 열쇠로는 다시 열 수 없습니다."; $id("lcPriv").disabled = false; };
    $id("lcPriv").onclick = async () => { $id("lcPairOut").textContent = "개인 열쇠로 연 글\n" + td.decode(await C.decrypt({ name:"RSA-OAEP" }, pair.privateKey, sealed)); };
  })();

  /* ---------- 5. TLS 1.3 ---------- */
  (function tls(){
    const T = [
      ["r", "인사 + 내 열쇠 조각", "1. 브라우저가 먼저 인사합니다", "쓸 수 있는 암호 방식 목록과, 방금 만든 일회용 열쇠 조각(공개해도 되는 쪽)을 보냅니다. 나머지 반쪽은 브라우저만 갖고 있습니다.", "ClientHello\n서버 이름: intra.example.internal\n열쇠 조각(공개용): 1d 7a c4 …"],
      ["l", "인사 + 서버 열쇠 조각", "2. 서버도 열쇠 조각을 보냅니다", "양쪽은 받은 조각과 자기만 아는 반쪽을 섞어 똑같은 비밀 열쇠를 각자 계산합니다. 비밀 열쇠 자체는 한 번도 전송되지 않습니다.", "ServerHello\n고른 방식: TLS_AES_128_GCM_SHA256\n열쇠 조각(공개용): 88 03 f1 …\n→ 조각 둘을 다 봐도 비밀 열쇠는 계산할 수 없습니다"],
      ["l", "인증서 + 서명 (암호화됨)", "3. 서버가 신분증을 보여 줍니다", "인증서는 믿을 만한 기관이 이 주소의 주인이 맞다고 서명한 신분증입니다. 서버는 개인 열쇠로 서명해 인증서의 진짜 주인임을 증명합니다. 여기서부터는 이미 암호화되어 있습니다.", "17 03 03 0b 2e 9c 41 d7 …\n(알아볼 수 없음)"],
      ["r", "확인 끝 (암호화됨)", "4. 브라우저가 확인하고 끝냅니다", "주소가 인증서와 같은지, 기간이 남았는지, 아는 기관이 서명했는지 봅니다. 하나라도 어긋나면 경고 화면을 띄웁니다. 사내 인증서에 경고가 나는 까닭은 PC가 그 기관을 아직 모르기 때문입니다.", "17 03 03 00 35 e0 5b …\n(알아볼 수 없음)"],
      ["r", "로그인 요청 (암호화됨)", "5. 이제 진짜 요청을 보냅니다", "HTTP 편지가 통째로 암호화되어 오갑니다. 주소의 경로와 쿠키, 비밀번호가 모두 가려집니다. 접속한 서버의 IP와 이름은 여전히 보일 수 있습니다.", "17 03 03 01 7f 6a 12 …\n보이는 것: 누가 어느 서버에 접속했는지, 오간 양\n안 보이는 것: 경로, 쿠키, 비밀번호, 답장 내용"]
    ];
    let i = 0; const w = $id("ltWire");
    const draw = () => {
      w.innerHTML = T.slice(0, i + 1).map((t, k) => '<div class="' + t[0] + (k === i ? " on" : "") + '">' + t[1] + "</div>").join("");
      $id("ltTitle").textContent = T[i][2]; $id("ltText").textContent = T[i][3]; $id("ltSpy").textContent = T[i][4]; $id("ltNo").textContent = (i + 1) + " / " + T.length;
      $id("ltPrev").disabled = i === 0; $id("ltNext").disabled = i === T.length - 1;
    };
    $id("ltPrev").onclick = () => { i--; draw(); }; $id("ltNext").onclick = () => { i++; draw(); }; draw();
  })();
})();
