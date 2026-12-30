/* ================================================================
   내 구성 설계하기 (panes/20-lab.html #lab07)
   조각을 어느 컴퓨터에 둘지 자유롭게 정하고 [구성 확인]을 누르면,
   그 구성의 연결 순서 · 열어야 할 문 · 조심할 점을 규칙으로 뽑아 보여 준다. 외부 통신은 없다.
   ================================================================ */
(function plan(){
  const $id = i => document.getElementById(i), board = $id("planBoard"); if (!board) return;
  const PART = { web:["웹서버","Nginx · 화면 파일"], was:["WAS","업무 프로그램"], db:["DB","자료 보관"] };
  const PLACE = { pc1:"사내 PC 1", pc2:"사내 PC 2", cloud:"클라우드" };
  const PRE = {
    one:["PC 한 대에 전부",{ web:"pc1", was:"pc1", db:"pc1" },"in"],
    waso:["WAS만 내부망에",{ was:"pc1" },"in"],
    wasdb:["웹서버 없이 WAS + DB",{ was:"pc1", db:"pc1" },"in"],
    split:["DB만 다른 PC로",{ web:"pc1", was:"pc1", db:"pc2" },"in"],
    mix:["웹 · DB는 클라우드, WAS는 사내",{ web:"cloud", was:"pc1", db:"cloud" },"out"],
    front:["웹서버만 클라우드",{ web:"cloud", was:"pc1", db:"pc1" },"out"],
    cloud:["전부 클라우드",{ web:"cloud", was:"cloud", db:"cloud" },"out"]
  };
  const OPT = ["fw","vpn","bak","two"], TLS = { none:"HTTP 그대로", app:"HTTP + 직접 암호화", self:"사내 자체 인증서", le:"Let's Encrypt 무료 인증서", paid:"유료 인증서" };
  const S = { at:{ web:null, was:null, db:null }, sel:null, dragged:0 };
  const say = t => { $id("planSay").textContent = t; };
  const opt = k => $id("plan-" + k).checked, who = () => board.querySelector('[name="planWho"]:checked').value;
  const mode = () => board.querySelector('[name="planTls"]:checked').value, setMode = v => { board.querySelector('[name="planTls"][value="' + v + '"]').checked = true; };
  const clearOpt = () => { OPT.forEach(k => { $id("plan-" + k).checked = false; }); setMode("none"); $id("plan-rdp").value = $id("plan-smb").value = "off"; };
  const home = p => p === "pc1" || p === "pc2";

  /* ---------- 놓기 ---------- */
  function paint(){
    board.querySelectorAll("[data-box]").forEach(box => {
      const z = box.dataset.box === "none" ? null : box.dataset.box; box.textContent = "";
      for (const k in PART) if (S.at[k] === z){
        const b = document.createElement("button"); b.type = "button"; b.className = "lab-part"; b.dataset.k = k;
        b.setAttribute("aria-pressed", S.sel === k ? "true" : "false"); b.innerHTML = PART[k][0] + "<small>" + PART[k][1] + "</small>"; box.appendChild(b);
      }
      if (!box.children.length) box.innerHTML = '<span class="plan-empty">' + (z ? "비어 있음" : "모두 놓았습니다") + "</span>";
    });
    board.querySelectorAll(".plan-put").forEach(b => { b.hidden = !S.sel || S.at[S.sel] === (b.closest("[data-pl]").dataset.pl === "none" ? null : b.closest("[data-pl]").dataset.pl); });
  }
  function dirty(){ if (!$id("planOut").hidden){ $id("planOut").hidden = true; say("구성이 바뀌었습니다. [구성 확인]을 다시 누르세요."); } }
  function put(k, z){
    S.sel = null; z = z === "none" ? null : z;
    if (S.at[k] !== z){ S.at[k] = z; $id("planOut").hidden = true; say(z ? PART[k][0] + "를 " + PLACE[z] + "에 두었습니다. 다 정했으면 [구성 확인]을 누르세요." : PART[k][0] + "를 쓰지 않기로 했습니다."); }
    paint();
  }
  board.addEventListener("pointerdown", e => {
    const b = e.target.closest(".lab-part"); if (!b || e.button) return;
    const k = b.dataset.k, r = b.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY; let ghost = null, over = null;
    const hit = ev => document.elementsFromPoint(ev.clientX, ev.clientY).find(x => x.matches && x.matches("#planBoard [data-pl]")) || null;
    const move = ev => {
      if (!ghost && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 5) return;
      if (!ghost){ ghost = b.cloneNode(true); ghost.classList.add("drag"); ghost.style.width = r.width + "px"; document.body.appendChild(ghost); b.style.opacity = ".35"; }
      ghost.style.left = r.left + ev.clientX - x0 + "px"; ghost.style.top = r.top + ev.clientY - y0 + "px";
      const h = hit(ev); if (h !== over){ over?.classList.remove("over"); over = h; h?.classList.add("over"); }
    };
    const end = ev => {
      removeEventListener("pointermove", move); removeEventListener("pointerup", end); removeEventListener("pointercancel", end);
      over?.classList.remove("over"); b.style.opacity = ""; if (!ghost) return;
      ghost.remove(); S.dragged = Date.now(); const h = ev.type === "pointerup" && hit(ev); if (h) put(k, h.dataset.pl);
    };
    addEventListener("pointermove", move); addEventListener("pointerup", end); addEventListener("pointercancel", end);
  });
  board.addEventListener("click", e => {
    if (Date.now() - S.dragged < 80) return;
    const p = e.target.closest(".lab-part"), z = e.target.closest("[data-pl]"), pre = e.target.closest("[data-pre]");
    if (p){ const k = p.dataset.k; S.sel = S.sel === k ? null : k; say(S.sel ? PART[k][0] + "를 골랐습니다. 둘 곳을 누르세요." : "조각을 하나 골라 보세요."); paint(); board.querySelector('.lab-part[data-k="' + k + '"]')?.focus({ preventScroll:true }); }
    else if (z && S.sel) put(S.sel, z.dataset.pl);
    else if (pre){
      const [n, at, w] = PRE[pre.dataset.pre]; S.sel = null; for (const k in S.at) S.at[k] = at[k] || null;
      board.querySelector('[name="planWho"][value="' + w + '"]').checked = true; clearOpt();
      paint(); check(); say("예시 '" + n + "'입니다. 아래에서 조심할 점을 보고, 갖춘 것을 켜서 다시 확인해 보세요.");
    }
  });
  board.addEventListener("change", dirty);
  $id("planGo").onclick = () => check(true);
  $id("planClear").onclick = () => { for (const k in S.at) S.at[k] = null; S.sel = null; clearOpt(); $id("planOut").hidden = true; say("비웠습니다. 쓰지 않을 조각은 그대로 두면 됩니다."); paint(); };

  /* ---------- 진단 ---------- */
  const NET = { same:"같은 PC 안", lan:"사내망", cnet:"클라우드 안쪽 망", vpn:"VPN(암호화된 전용 통로)", net:"인터넷" };
  const between = (a, b) => a === b ? (a === "cloud" ? "cnet" : "same") : home(a) && home(b) ? "lan" : opt("vpn") ? "vpn" : "net";

  function judge(){
    const { web, was, db } = S.at, out = who() === "out", md = mode(), tls = md === "self" || md === "le" || md === "paid", rdp = $id("plan-rdp").value, smb = $id("plan-smb").value, fw = opt("fw"), vpn = opt("vpn"), bak = opt("bak"), two = opt("two");
    const front = web || was, fk = web ? "web" : "was", R = [], add = (lv, t, d) => R.push([lv, t, d]);
    const hop = [], uName = out ? "사용자" : "직원 PC";
    const uNet = !front ? null : out ? "net" : home(front) ? "lan" : vpn ? "vpn" : "net";
    const fPort = web ? (tls ? 443 : 80) : (tls ? 8443 : 8080), le80 = md === "le" && out && !!front, seen = fPort + "번" + (le80 ? "과 80번(인증서 확인용)" : ""), fw2 = web && was ? between(web, was) : null, wd = was && db ? between(was, db) : null;
    if (front) hop.push([uName, PART[fk][0] + " · " + PLACE[front], uNet, fPort, uNet === "lan" ? PLACE[front] + "의 방화벽에서 사내 주소만 허용" : uNet === "vpn" ? "VPN에 접속한 사람만 허용" : home(front) ? "공유기에서 이 문만 연결(포트 포워딩)" : out ? "클라우드 보안 그룹에서 허용" : "클라우드 보안 그룹에서 회사 공인 IP만 허용"]);
    if (fw2) hop.push(["웹서버", "WAS · " + PLACE[was], fw2, 8080, fw2 === "same" ? "열지 않음. localhost로만 받기" : fw2 === "lan" || fw2 === "cnet" ? "웹서버 주소에서 오는 것만 허용" : fw2 === "vpn" ? "VPN 안의 웹서버 주소만 허용" : "인터넷에 열지 말 것. VPN 필요"]);
    if (wd) hop.push(["WAS", "DB · " + PLACE[db], wd, 3306, wd === "same" ? "열지 않음. localhost로만 받기" : wd === "lan" || wd === "cnet" ? "WAS 주소에서 오는 것만 허용" : wd === "vpn" ? "VPN 안의 WAS 주소만 허용" : home(db) ? "인터넷에 열지 말 것. VPN 필요" : "회사 공인 IP만 허용 + 암호화 접속"]);

    // 조각이 빠졌을 때
    if (!front) add("fix", "요청을 받아 줄 프로그램이 없습니다", "DB는 자료만 보관합니다. 직원이 화면으로 쓰려면 적어도 WAS가 하나 필요합니다. DB 프로그램으로 직접 접속하는 방식은 직원 PC마다 DB 비밀번호가 퍼지므로 권하지 않습니다.");
    if (web && db && !was) add("fix", "웹서버와 DB 사이를 이어 줄 WAS가 없습니다", "웹서버는 파일을 내줄 뿐 DB에 질문하지 못합니다. 로그인이나 목록 조회가 필요하면 WAS를 놓으세요.");
    if (web && !was && !db) add("care", "보여 주기만 하는 사이트입니다", "안내문이나 소개 화면에는 충분합니다. 로그인, 글쓰기, 저장은 되지 않습니다.");
    if (was && !web && !out && home(was)) add("good", "웹서버가 없어도 됩니다", "Spring Boot, Tomcat, FastAPI 같은 프로그램은 화면 파일도 직접 내줄 수 있습니다. 사내에서 적은 인원이 쓴다면 이쪽이 더 단순합니다. 주소 뒤에 포트(:" + fPort + ")를 붙여 들어갑니다.");
    if (was && !web && (out || !home(was))) add("care", "WAS가 인터넷을 직접 상대합니다", "동작은 합니다. 다만 느린 접속이나 이상한 요청을 앞에서 걸러 줄 곳이 없습니다. 관리자 화면(Tomcat manager, Spring Actuator 등)이 함께 열리지 않았는지 확인하고, 되도록 앞에 웹서버나 클라우드 로드밸런서를 두세요.");
    if (was && !db) add("care", "저장할 곳이 없습니다", "WAS 메모리에만 둔 자료는 다시 켜면 사라집니다. 계산이나 변환만 하는 도구라면 괜찮습니다. 작은 도구는 파일 하나로 된 SQLite로 시작해도 됩니다. 이때는 그 파일을 백업하세요.");

    // 밖에서 들어오는 길
    if (out && front && home(front)) add(fw ? "care" : "fix", "회사 안의 컴퓨터를 인터넷에 여는 구성입니다", "이 컴퓨터가 뚫리면 같은 사내망의 다른 PC까지 위험해집니다. 쓰는 사람이 직원뿐이라면 문을 열지 말고 VPN으로 들어오게 하세요. 꼭 열어야 하면 " + seen + "만 열고, 이 컴퓨터를 사내망과 분리하세요. 회사 인터넷 주소가 바뀌는지(유동 IP)도 확인해야 합니다.");
    if (!out && front === "cloud" && !vpn) add("care", "사내용인데 인터넷을 거쳐 들어갑니다", "주소를 아는 사람은 누구나 문 앞까지 올 수 있습니다. 보안 그룹에서 회사 공인 IP만 허용하세요. 회사 인터넷이 끊기면 바로 옆자리에서도 쓸 수 없습니다.");
    if (front && md === "none"){
      if (uNet === "net") add("fix", "로그인 정보가 그대로 지나갑니다", "인터넷을 거치는데 HTTPS가 없습니다. 도메인을 준비하고 인증서를 다세요. Let's Encrypt에서 무료로 받을 수 있습니다.");
      else add("care", "사내망에서도 비밀번호가 보일 수 있습니다", (uNet === "vpn" ? "VPN 구간은 암호화되지만 그 앞뒤 사내 구간은 아닙니다. " : "같은 망에 있는 사람이 통신을 엿보면 읽을 수 있습니다. ") + "로그인이 있다면 인증서를 다세요. 예산이나 도메인이 없으면 사내 자체 인증서, 그것도 어려우면 직접 암호화를 고르세요.");
    }
    if (front && md === "app"){
      if (uNet === "net") add("fix", "직접 암호화로는 인터넷 구간을 지키지 못합니다", "화면 파일이 HTTP로 오기 때문에 중간에서 암호화 코드를 빼고 보내도 알 수 없습니다. 로그인 쿠키도 그대로 보입니다. 밖에서 접속한다면 무료 인증서를 쓰거나 VPN 안에서만 열어 주세요.");
      else add("care", "보낸 내용만 가려집니다", "엿보기는 막지만 주소, 헤더, 쿠키는 그대로 보이고 화면 파일 바꿔치기는 막지 못합니다. 인증서를 달기 전까지의 임시 방법으로 쓰세요. 코드는 '인증서 없이 직접 암호화하기' 절에 있습니다.");
      add("care", "검증된 라이브러리를 쓰고, 같은 편지를 거절하세요", "HTTP 주소에서는 브라우저 기본 암호화 기능(crypto.subtle)이 꺼집니다. tweetnacl 같은 라이브러리 파일을 서버에 함께 두고, 서버는 한 번 쓴 번호(nonce)와 오래된 요청을 거절해야 합니다.");
    }
    if (front && md === "self"){
      if (out) add("fix", "회사 밖 사람에게는 경고 화면이 뜹니다", "사내 자체 인증서는 발급소를 등록한 PC에서만 믿습니다. 밖에서도 쓰는 서비스라면 Let's Encrypt나 유료 인증서로 바꾸세요.");
      else { add("good", "비용 없이 HTTPS를 씁니다", "도메인을 사지 않아도 되고, 화면까지 오가는 내용이 모두 암호화됩니다."); add("care", "직원 PC마다 발급소를 등록해야 합니다", "루트 인증서를 회사 정책(그룹 정책)으로 나눠 주면 편합니다. 발급소의 개인 키가 새면 아무 사이트나 흉내 낼 수 있으니, 서버가 아닌 안전한 곳에 따로 보관하세요."); }
    }
    if (front && md === "le"){
      add("good", "무료로 HTTPS를 씁니다", "암호화 세기는 유료와 같습니다. 화면까지 오가는 내용이 모두 암호화됩니다." + (web ? "" : " 웹서버가 없으니 인증서는 WAS 설정에 직접 넣습니다."));
      add("care", out ? "발급받을 때 80번 문도 필요합니다" : "문을 열지 않고 받으려면 DNS로 확인받습니다", out ? "Let's Encrypt가 80번으로 들어와 도메인 주인인지 확인합니다. 80번으로 온 사람은 443번으로 돌려보내세요. 80번을 열 수 없으면 DNS 확인 방식을 씁니다." : "진짜 도메인이 있어야 합니다. 192.168 로 시작하는 주소나 .internal 이름으로는 받을 수 없습니다. DNS에 확인용 기록(TXT)을 넣어 발급받으면 80번을 누구에게나 열지 않아도 됩니다. 사내 DNS에서 그 이름을 서버 주소로 연결하세요.");
      add("care", "자동 갱신이 멈추면 어느 날 갑자기 막힙니다", "유효 기간이 지금은 90일이고 앞으로 45일까지 줄어듭니다. 갱신 작업이 실제로 도는지 확인하고, 만료 2주 전에 알림이 오게 하세요.");
    }
    if (front && md === "paid"){
      add("good", "회사 확인과 기술 지원이 딸린 HTTPS입니다", "암호화 세기는 무료와 같습니다. 회사 이름 확인(OV·EV)이나 지원 창구가 필요할 때 고릅니다." + (web ? "" : " 웹서버가 없으니 인증서는 WAS 설정에 직접 넣습니다."));
      add("care", "유료도 1년짜리가 아닙니다", "2026년 3월 15일부터 최장 200일, 2027년 3월 15일부터 100일입니다. 1년 상품을 사도 중간에 다시 발급해 바꿔 달아야 합니다. 중간 인증서까지 합쳐서 설치하고, 자동 갱신을 지원하는지 사기 전에 물어보세요.");
      if (!out && home(front)) add("care", "사내 주소에는 유료 인증서도 나오지 않습니다", "192.168 로 시작하는 주소나 .internal 이름은 공인 발급소가 확인할 수 없습니다. 회사 도메인 아래 이름(intra.우리도메인.com)으로 신청하세요.");
    }

    // 사내와 클라우드를 잇는 길
    if (web && was && (fw2 === "net" || fw2 === "vpn")){
      if (fw2 === "net") add("fix", "웹서버와 WAS가 인터넷으로 이어집니다", home(was) ? "클라우드가 회사 안의 WAS를 부르려면 길이 필요합니다. 회사 공유기에 8080번을 여는 대신 VPN(WireGuard, 클라우드의 사이트 간 VPN 등)으로 두 곳을 이으세요." : "WAS의 8080번이 인터넷에 드러납니다. VPN으로 잇거나 WAS와 웹서버를 같은 곳에 두세요.");
      add("care", home(was) ? "회사 쪽이 꺼지면 바깥 화면도 멈춥니다" : "웹서버가 회사에 있어 회사 회선에 묶입니다", home(was) ? "회사 정전, 인터넷 장애, PC 재부팅이 곧 502·504 오류가 됩니다. 웹서버에 점검 안내 화면을 준비하고, 사내 PC는 절전을 끄고 UPS(비상 전원)를 연결하세요." : "클라우드의 WAS가 멀쩡해도 회사 인터넷이 끊기면 접속할 수 없습니다. 특별한 이유가 없다면 웹서버도 클라우드에 두세요.");
    }
    if (wd === "net" || wd === "vpn"){
      if (home(db)) { if (wd === "net") add("fix", "회사 안의 DB를 인터넷에 열게 됩니다", "클라우드의 WAS가 들어오려면 3306번을 열어야 하는데, 열린 DB는 금세 비밀번호 대입 공격을 받습니다. VPN으로 이으세요."); }
      else if (wd === "net") add("fix", "클라우드 DB의 문을 좁혀야 합니다", "허용 주소를 0.0.0.0/0(누구나)으로 두지 마세요. 회사 공인 IP만 허용하고, DB 접속에도 TLS(암호화)를 켭니다. 회사 IP가 바뀌면 갑자기 접속이 끊기므로 고정 IP나 VPN이 안전합니다.");
      add("care", "DB에 물을 때마다 먼 길을 다녀옵니다", "한 번은 짧아도 화면 하나에 질문이 100번이면 100번 왕복합니다. 한 번에 모아서 묻도록 고치고, 연결을 미리 만들어 두는 커넥션 풀을 쓰세요. 클라우드에서 나가는 데이터에는 요금이 붙을 수 있습니다.");
    }
    if (web === "cloud" && home(was) && db === "cloud") add("care", "요청 하나가 회사와 클라우드를 두 번 오갑니다", "클라우드 → 회사 → 클라우드 → 회사 → 클라우드 순서로 움직입니다. WAS가 사내 설비나 기존 프로그램에 붙어야 하는 경우가 아니라면 WAS도 클라우드로 옮기는 편이 빠르고 고장 지점도 줄어듭니다.");
    if (vpn && (uNet === "vpn" || fw2 === "vpn" || wd === "vpn")) add("good", "떨어진 두 곳을 VPN으로 이었습니다", "WAS와 DB의 문을 인터넷에 열지 않아도 됩니다. VPN이 끊기면 서비스도 멈추므로 끊김 알림을 걸고, 접속 열쇠는 사람마다 따로 만들어 퇴사할 때 회수하세요.");
    else if (vpn) add("care", "이 구성에서는 VPN이 하는 일이 없습니다", out ? "누구나 쓰는 서비스라면 VPN을 거치지 않습니다. 직원만 쓴다면 '회사 사람만'을 고르고 재택 직원은 VPN으로 들어오게 하세요." : "모두 회사 안에 있어 이을 곳이 없습니다. 재택 직원이 생기면 그때 쓰면 됩니다.");

    // 방화벽
    if (!fw && front && !(out && home(front))) add(out || front === "cloud" ? "fix" : "care", "어떤 문이 열려 있는지 정하지 않았습니다", "밖에서는 " + seen + "만 보이게 하고 나머지는 닫으세요. " + (front === "cloud" ? "클라우드에서는 보안 그룹이 이 일을 합니다. 원격 접속(22, 3389)은 회사 IP만 허용합니다." : "Windows라면 '고급 보안이 포함된 Windows Defender 방화벽'에서 정합니다."));
    if (fw) add("good", "필요한 문만 엽니다", "아래 표의 문 말고는 닫아 둡니다. 설정한 뒤에는 다른 컴퓨터에서 실제로 막히는지 확인하세요.");

    // 관리용 문 — RDP · SMB
    if (rdp === "any") add("fix", "원격 데스크톱(3389)을 모든 곳에 열면 안 됩니다", "인터넷에 보이는 3389번은 비밀번호 대입 공격을 끊임없이 받습니다. 사내 주소만 허용하고, 밖에서는 VPN으로 먼저 들어온 뒤 접속하세요. " + ([web, was, db].some(home) ? "공유기에 3389 연결이 남아 있는지도 확인하세요." : "클라우드 보안 그룹에서도 3389번의 허용 주소를 회사 IP로 좁히세요."));
    if (rdp === "in") add("care", "원격 데스크톱은 관리자만 쓰게 하세요", "네트워크 수준 인증(NLA)을 켜고, 긴 비밀번호를 쓰고, 여러 번 틀리면 잠기게 합니다. Windows Home은 원격 접속을 받을 수 없고 Pro 이상이 필요합니다.");
    if (smb === "any") add("fix", "공유 폴더(445)를 모든 곳에 열면 안 됩니다", "랜섬웨어가 퍼질 때 쓰는 대표적인 문입니다. 밖에서 파일이 필요하면 VPN이나 회사가 쓰는 클라우드 저장소를 이용하세요.");
    if (smb === "in") add("care", "공유 폴더로 랜섬웨어가 번질 수 있습니다", "필요한 폴더 하나만, 필요한 사람에게만 공유하고 SMB 1.0은 끄세요. DB 자료와 웹 파일이 든 폴더는 공유하지 않습니다." + (bak ? " 백업을 이 공유 폴더에만 두면 백업까지 함께 잠깁니다." : ""));

    // 같은 PC · 자료
    if (was && was === db && home(db)) add("care", "프로그램과 자료가 한 컴퓨터에 있습니다", "이 PC가 고장 나면 서비스와 자료를 함께 잃습니다. DB는 localhost에서만 받게 하고(bind-address=127.0.0.1), 메모리를 서로 다투지 않게 WAS와 DB의 사용량을 정해 두세요. Docker로 각각 띄웠다면 localhost 대신 서비스 이름(db)으로 부릅니다.");
    if (wd === "lan") add("good", "자료를 다른 PC로 떼어 놓았습니다", "WAS가 있는 PC에 문제가 생겨도 자료는 남습니다. 두 PC의 주소가 바뀌면 연결이 끊기니 고정 IP로 두고, DB는 WAS 주소에서 오는 접속만 받게 하세요.");
    if (db && !bak) add("fix", "백업이 없습니다", db === "cloud" ? "클라우드도 실수로 지운 자료를 저절로 되돌려 주지는 않습니다. 자동 백업이 켜져 있는지, 며칠 치를 보관하는지 확인하세요." : "디스크 고장이나 랜섬웨어 한 번이면 끝납니다. 매일 자동으로 백업하고, 같은 PC가 아닌 다른 곳에 한 벌 더 두세요.");
    if (db && bak) add("good", "백업이 있습니다", "되돌려 본 적 없는 백업은 믿을 수 없습니다. 석 달에 한 번은 다른 곳에 실제로 복원해 보고, 한 벌은 평소 연결되지 않는 곳에 두세요.");
    if (db === "cloud") add("care", "사내 자료가 회사 밖에 저장됩니다", "이름이나 연락처 같은 개인정보가 있으면 어느 나라에 저장되는지, 위탁 처리 절차가 필요한지 회사 담당자에게 먼저 확인하세요.");

    // 여러 대 · 장비
    if (two && was){
      if (!web) add("fix", "WAS 두 대에 일을 나눠 줄 곳이 없습니다", "앞에 웹서버나 로드밸런서가 있어야 요청을 나눕니다. 웹서버를 놓거나 WAS를 한 대로 줄이세요.");
      else add("care", "WAS가 두 대면 기억을 함께 써야 합니다", "1번에서 로그인한 사람이 2번으로 가면 로그아웃된 것처럼 보입니다. 로그인 정보는 Redis나 DB에, 올린 파일은 공용 저장소에 두세요. 정해진 시각에 도는 작업은 한 대에서만 돌게 합니다." + (home(was) ? " 두 대를 같은 PC에 띄우면 PC 고장에는 도움이 되지 않습니다." : ""));
    } else if (two) add("care", "늘릴 WAS가 없습니다", "WAS를 먼저 놓으세요.");
    if ([web, was, db].some(home)) add("care", "사무실 PC를 서버로 쓸 때 챙길 것", "절전과 자동 종료를 끄고, 고정 IP를 주고, 다시 켜졌을 때 프로그램이 저절로 시작되게 등록하세요. Windows 업데이트로 재부팅되는 시간도 정해 둡니다.");
    if ([web, was, db].includes("cloud")) add("care", "켜 둔 만큼 요금이 나갑니다", "예산 알림부터 켜세요. 관리자 계정에는 2단계 인증을 걸고, 접속 키를 코드나 Git에 넣지 마세요.");

    const n = [web, was, db].filter(Boolean), one = n.length > 1 && n.every(x => x === n[0]);
    const fit = !front ? "아직 직원이 쓸 수 있는 구성은 아닙니다." :
      web && !was ? "화면만 보여 주는 구성입니다." :
      web === "cloud" && home(was) ? "사내 설비나 기존 프로그램에 붙어야 하는 WAS만 안에 남길 때 씁니다. 챙길 것이 가장 많은 편입니다." :
      one && home(front) ? "가장 단순합니다. 쓰는 사람이 많지 않은 사내 도구의 첫 단계로 알맞습니다." :
      one ? "장비를 직접 돌보기 어렵거나 회사 밖에서도 써야 할 때 알맞습니다." :
      n.length === 1 ? "프로그램 하나가 화면과 계산을 모두 맡는 가장 작은 구성입니다." :
      n.every(home) ? "역할을 나눠 두어 한 대가 고장 나도 나머지를 지킬 수 있습니다." : "회사와 클라우드를 섞은 구성입니다. 두 곳을 잇는 길이 가장 중요합니다.";
    const url = !front ? "없음" : (tls ? "https://" : "http://") + (out || front === "cloud" || tls ? (out ? "우리도메인.com" : "intra.우리도메인.com") : front === "pc1" ? "192.168.0.10" : "192.168.0.20") + (web ? "" : ":" + fPort) + "/";
    const dbUrl = !wd ? null : wd === "same" ? "localhost:3306" : wd === "lan" ? (db === "pc1" ? "192.168.0.10" : "192.168.0.20") + ":3306" : home(db) ? "VPN에서 쓰는 사내 PC 주소:3306" : "클라우드가 알려 준 DB 주소:3306";
    if (le80) hop.push(["Let's Encrypt", PART[fk][0] + " · " + PLACE[front], "adm", 80, "도메인 확인용. 사용자는 443번으로 돌려보냄"]);
    if (rdp !== "off") hop.push(["관리자", "원격 데스크톱 · 서버", "adm", 3389, [web, was, db].some(home) ? "사내 주소만 허용. 밖에서는 VPN으로" : "보안 그룹에서 회사 IP만 허용"]);
    if (smb !== "off") hop.push(["직원", "공유 폴더 · 서버", "adm", 445, [web, was, db].some(home) ? "사내 주소만 허용. 밖에서는 VPN으로" : "보안 그룹에서 회사 IP만 허용"]);
    // 사내 PC 별 방화벽 명령
    const IP = { pc1:"192.168.0.10", pc2:"192.168.0.20" }, cmd = ["pc1", "pc2"].filter(p => [web, was, db].includes(p)).map(p => {
      const doors = [], src = q => home(q) ? IP[q] : "10.8.0.0/24", why = q => home(q) ? PLACE[q] + "의 주소" : "VPN 대역(예시)";
      if (front === p) doors.push({ name:fk === "was" ? "WAS" : "Web", port:fPort, from:out ? "Any" : "LocalSubnet", note:out ? "밖에서 들어오는 문" : "" }), le80 && doors.push({ name:"Cert", port:80, from:"Any", note:"인증서 확인용" });
      if (web && was === p && web !== p) doors.push({ name:"WAS", port:8080, from:src(web), note:"웹서버: " + why(web) });
      if (was && db === p && was !== p) doors.push({ name:"DB", port:3306, from:src(was), note:"WAS: " + why(was) });
      return window.winfw({ title:PLACE[p], doors, rdp, smb, ip:IP[p] });
    });
    const img = !front ? "one" : web === "cloud" && !home(was) && !home(db) || !web && was === "cloud" && !home(db) ? "cloud" : [web, was, db].includes("cloud") ? "hybrid" : was && !web && !db ? "was" : new Set([web, was, db].filter(Boolean)).size > 1 ? "split" : "one";
    return { cmd, img, R, hop, fit, url, dbUrl, out };
  }
  const NM = { fix:"꼭 고치기", care:"조심", good:"좋은 점" };
  function check(move){
    if (!Object.values(S.at).some(Boolean)){ $id("planOut").hidden = true; say("조각을 하나 이상 놓은 뒤 확인하세요."); return; }
    const J = judge(), cnt = l => J.R.filter(r => r[0] === l).length, list = Object.keys(PART).map(k => PART[k][0] + (S.at[k] ? "는 " + PLACE[S.at[k]] : " 없음")).join(", ");
    $id("planName").textContent = list; $id("planFit").textContent = J.fit;
    $id("planFlow").innerHTML = J.hop.some(h => h[2] !== "adm") ? "<li><b>" + J.hop[0][0] + "<small>" + (J.out ? "회사 안팎" : "브라우저") + "</small></b></li>" + J.hop.filter(h => h[2] !== "adm").map(h => { const [n, at] = h[1].split(" · "); return '<li class="' + h[2] + '"><span><i>' + NET[h[2]].replace(/\(.*/, "") + "</i><i>" + h[3] + "번</i></span><b>" + n + "<small>" + at + "</small></b></li>"; }).join("") : "<li><b>이어진 길이 없습니다</b></li>";
    $id("planAddr").innerHTML = "<div><dt>주소창에 칠 것</dt><dd><code>" + J.url + "</code></dd></div>" + (J.dbUrl ? "<div><dt>WAS 설정의 DB 주소</dt><dd><code>" + J.dbUrl + "</code></dd></div>" : "");
    $id("planTips").innerHTML = ["fix","care","good"].flatMap(l => J.R.filter(r => r[0] === l)).map(r => '<li class="' + r[0] + '"><em>' + NM[r[0]] + "</em><div><b>" + r[1] + "</b><p>" + r[2] + "</p></div></li>").join("");
    $id("planPorts").innerHTML = J.hop.map(h => "<tr><td>" + h[0] + "</td><td>" + h[1] + "</td><td>" + h[3] + "</td><td>" + h[4] + "</td></tr>").join("");
    $id("planImg").src = "img/plan-" + J.img + ".webp"; $id("planImg").alt = { one:"컴퓨터 한 대 안에 화면, 처리, 자료 세 역할이 함께 들어 있고 노트북들이 이어진 그림", was:"회사 건물 안에서 노트북 세 대가 업무 프로그램이 든 컴퓨터 한 대에 이어진 그림", split:"회사 건물 안에서 화면과 처리를 맡은 컴퓨터와 자물쇠가 달린 자료 컴퓨터가 이어진 그림", hybrid:"회사 건물 속 컴퓨터와 구름 속 서버들이 자물쇠가 달린 통로로 이어진 그림", cloud:"구름 안에 세 역할이 모두 있고 회사, 집, 휴대폰이 이어진 그림" }[J.img];
    $id("planFwBox").hidden = !J.cmd.length; $id("planFw").textContent = ""; J.cmd.forEach(c => { const p = document.createElement("pre"); p.className = "lab-mono"; p.tabIndex = 0; p.textContent = c; $id("planFw").appendChild(p); });
    const on = OPT.filter(opt).map(k => $id("plan-" + k).parentElement.textContent.trim());
    $id("planAsk").value = "나는 서버를 처음 만드는 비개발자입니다. 아래 구성으로 만들고 싶습니다.\n- 배치: " + list + "\n- 쓰는 사람: " + (J.out ? "회사 밖에서도 접속" : "회사 사람만") + "\n- 통신 보호: " + TLS[mode()] + "\n- 원격 데스크톱(RDP): " + $id("plan-rdp").selectedOptions[0].textContent + ", 공유 폴더(SMB): " + $id("plan-smb").selectedOptions[0].textContent + "\n- 갖춘 것: " + (on.join(", ") || "아직 없음") +
      "\n- 걱정되는 점: " + (J.R.filter(r => r[0] === "fix").map(r => r[1]).join(" / ") || "특별히 없음") + "\n\n이 구성이 맞는지 먼저 봐 주고, 더 단순한 방법이 있으면 알려 주세요. 그다음 설치 순서를 한 단계씩, 단계마다 '잘 됐는지 확인하는 방법'과 함께 알려 주세요. 비밀번호나 실제 IP가 필요하면 묻지 말고 자리 표시로 적어 주세요.";
    $id("planOut").hidden = false;
    say(cnt("fix") ? "꼭 고칠 것 " + cnt("fix") + "개, 조심할 것 " + cnt("care") + "개가 있습니다." : "꼭 고칠 것은 없습니다. 조심할 것 " + cnt("care") + "개를 읽어 보세요.");
    if (move) $id("planOut").scrollIntoView({ block:"nearest", behavior:matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }
  $id("planFwCopy").onclick = async e => {
    const b = e.currentTarget, x = [...$id("planFw").children].map(p => p.textContent).join("\n\n\n"); let ok = true;
    try { await navigator.clipboard.writeText(x); } catch(err){ const r = document.createRange(); r.selectNodeContents($id("planFw")); const g = getSelection(); g.removeAllRanges(); g.addRange(r); ok = document.execCommand("copy"); }
    b.textContent = ok ? "복사했습니다" : "직접 복사해 주세요"; setTimeout(() => { b.textContent = "명령 복사"; }, 1800);
  };
  $id("planCopy").onclick = async e => {
    const t = $id("planAsk"), b = e.currentTarget; let ok = true;
    try { await navigator.clipboard.writeText(t.value); } catch(err){ t.focus(); t.select(); ok = document.execCommand("copy"); }
    b.textContent = ok ? "복사했습니다" : "직접 복사해 주세요"; setTimeout(() => { b.textContent = "질문 복사"; }, 1800);
  };
  paint();
})();
