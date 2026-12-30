/* ================================================================
   보안 옵션 — Windows 방화벽 명령 만들기(#fs13 · #lab07 공용) · 직접 암호화 체험(#lab08)
   명령은 글자로만 만든다. 이 화면이 PC 설정을 바꾸는 일은 없다.
   ================================================================ */
(function sec(){
  const $id = i => document.getElementById(i);

  /* 문(포트) 목록과 RDP · SMB 선택으로 관리자 PowerShell 명령을 만든다 */
  window.winfw = function({ title, doors, rdp, smb, ip }){
    const y = ["# " + title + " — 관리자 권한 PowerShell 에서 실행합니다", "# 회사가 관리하는 PC 라면 먼저 전산 담당자에게 알리세요", "Get-NetConnectionProfile      # NetworkCategory 가 Private 또는 DomainAuthenticated 인지 봅니다", "",
      "# 1. 방화벽을 켜고, 허용한 것 말고는 들어오지 못하게 합니다", "Set-NetFirewallProfile -Profile Domain,Private,Public -Enabled True -DefaultInboundAction Block", ""];
    if (doors.length) y.push("# 2. 서비스에 필요한 문");
    for (const d of doors) y.push('New-NetFirewallRule -DisplayName "MyServer ' + d.name + " " + d.port + '" -Direction Inbound -Action Allow -Protocol TCP -LocalPort ' + d.port + " -Profile Domain,Private -RemoteAddress " + d.from + (d.note ? "   # " + d.note : ""));
    if (doors.length) y.push("");
    const R = "RemoteDesktop-UserMode-In-TCP,RemoteDesktop-UserMode-In-UDP", K = "'HKLM:\\System\\CurrentControlSet\\Control\\Terminal Server";
    if (rdp === "off") y.push("# 3. 원격 데스크톱(RDP 3389) 끄기. 지금 원격으로 접속 중이라면 연결이 끊깁니다", "Set-ItemProperty " + K + "' -Name fDenyTSConnections -Value 1", "Disable-NetFirewallRule -Name " + R, "");
    else y.push("# 3. 원격 데스크톱(RDP 3389) 켜기. 같은 사무실에서만" + (rdp === "any" ? " (모든 곳에 여는 명령은 일부러 만들지 않았습니다)" : ""), "Set-ItemProperty " + K + "' -Name fDenyTSConnections -Value 0", "Set-ItemProperty " + K + "\\WinStations\\RDP-Tcp' -Name UserAuthentication -Value 1   # 로그인부터 확인(NLA)",
      "Set-NetFirewallRule -Name " + R + " -Enabled True -Profile Domain,Private -RemoteAddress LocalSubnet", "");
    if (smb === "off") y.push("# 4. 공유 폴더(SMB 445) 닫기", "Get-NetFirewallRule -Name FPS-SMB-In-TCP* -ErrorAction SilentlyContinue | Disable-NetFirewallRule", "");
    else y.push("# 4. 공유 폴더(SMB 445) 열기. 같은 사무실에서만" + (smb === "any" ? " (모든 곳에 여는 명령은 일부러 만들지 않았습니다)" : ""), "Set-SmbServerConfiguration -EnableSMB1Protocol $false -Force      # 오래되고 위험한 방식은 끕니다",
      "Get-NetFirewallRule -Name FPS-SMB-In-TCP* -ErrorAction SilentlyContinue | Disable-NetFirewallRule   # 넓게 열린 기본 규칙 대신", 'New-NetFirewallRule -DisplayName "MyServer SMB 445" -Direction Inbound -Action Allow -Protocol TCP -LocalPort 445 -Profile Domain,Private -RemoteAddress LocalSubnet',
      'New-SmbShare -Name "업무자료" -Path "D:\\share" -ChangeAccess "$env:COMPUTERNAME\\share-users"      # 폴더와 그룹은 미리 만듭니다', "");
    y.push("# 5. 확인", 'Get-NetFirewallRule -DisplayName "MyServer*" | Format-Table DisplayName,Enabled,Profile', "# 아직 열려 있는 3389 · 445 규칙이 더 있는지 봅니다. 회사 정책이 만든 규칙일 수 있으니 지우기 전에 물어보세요", "Get-NetFirewallPortFilter -Protocol TCP | Where-Object { $_.LocalPort -in '3389','445' } | Get-NetFirewallRule | Where-Object { $_.Enabled -eq 'True' -and $_.Direction -eq 'Inbound' } | Format-Table DisplayName,Profile");
    const t = doors[0]?.port || (rdp !== "off" ? 3389 : smb !== "off" ? 445 : 0); if (t) y.push("# 다른 PC 에서:  Test-NetConnection " + (ip || "192.168.0.10") + " -Port " + t);
    y.push("", "# 되돌리기 — 위에서 MyServer 로 이름 붙인 규칙만 지웁니다. 끈 규칙과 원격 데스크톱 설정은 그대로입니다", 'Remove-NetFirewallRule -DisplayName "MyServer*"');
    return y.join("\n");
  };

  /* ---------- 처음 만들기: 방화벽 문 정하기 ---------- */
  const fw = $id("fwBoard");
  if (fw){
    const v = n => fw.querySelector('[name="' + n + '"]').value;
    const draw = () => {
      const web = v("fwWeb"), rdp = v("fwRdp"), smb = v("fwSmb"), tip = [];
      const extra = v("fwIp").trim(), ok = !extra || extra.split(/\s*,\s*/).every(x => /^\d{1,3}(\.\d{1,3}){3}(\/\d{1,2})?$/.test(x) && x.split("/")[0].split(".").every(n => +n < 256) && (!x.includes("/") || +x.split("/")[1] <= 32));
      const from = extra && ok ? extra.split(/\s*,\s*/).join(",") : "LocalSubnet";
      $id("fwOut").textContent = window.winfw({ title:"서버 PC 방화벽", doors:web === "0" ? [] : web.split(",").map(p => ({ name:"Web", port:p, from })), rdp, smb });
      if (!ok) tip.push(["fix", "주소 형식을 확인하세요", "192.168.0.21 이나 192.168.0.0/24 처럼 적습니다. 여러 개는 쉼표로 나눕니다. 지금은 '같은 사무실 전체'로 만들었습니다."]);
      if (web === "80") tip.push(["care", "80번은 암호화되지 않습니다", "로그인이 있다면 443번(HTTPS)으로 바꾸세요. 인증서를 구할 수 없는 상황이면 아래 '통신을 지키는 방법'을 보세요."]);
      if (rdp === "any") tip.push(["fix", "원격 데스크톱을 모든 곳에 열면 안 됩니다", "인터넷에 보이는 3389번은 비밀번호 대입 공격을 끊임없이 받습니다. 집에서 접속해야 하면 VPN으로 먼저 회사에 들어온 뒤 연결하세요. 공유기에 3389 연결이 남아 있는지도 확인하세요."]);
      if (rdp === "in") tip.push(["care", "원격 데스크톱은 관리자만 씁니다", "긴 비밀번호를 쓰고, 몇 번 틀리면 잠기게 합니다. Windows Home은 원격 접속을 받을 수 없습니다. Pro 이상이 필요합니다."]);
      if (smb === "any") tip.push(["fix", "공유 폴더를 모든 곳에 열면 안 됩니다", "445번은 랜섬웨어가 퍼질 때 쓰는 대표적인 문입니다. 밖에서 파일이 필요하면 VPN이나 회사가 쓰는 클라우드 저장소를 이용하세요."]);
      if (smb === "in") tip.push(["care", "공유할 폴더를 하나로 좁히세요", "DB 자료, 웹 파일, 백업이 든 폴더는 공유하지 않습니다. 직원 PC 한 대가 랜섬웨어에 걸리면 쓰기 권한이 있는 공유 폴더까지 함께 잠깁니다."]);
      if (rdp === "off" && smb === "off") tip.push(["good", "가장 좁게 열었습니다", "서버 앞에 직접 앉아서 관리할 수 있다면 이 상태가 가장 안전합니다."]);
      $id("fwTips").innerHTML = tip.map(r => '<li class="' + r[0] + '"><em>' + ({ fix:"꼭 고치기", care:"조심", good:"좋은 점" })[r[0]] + "</em><div><b>" + r[1] + "</b><p>" + r[2] + "</p></div></li>").join("");
    };
    fw.addEventListener("input", draw); draw();
  }

  /* ---------- 직접 암호화 체험 ---------- */
  const eb = $id("encBoard"); if (!eb) return;
  const S = crypto.subtle, b64 = u => btoa(String.fromCharCode(...new Uint8Array(u))), cut = s => s.length > 46 ? s.slice(0, 46) + "…" : s, enc = new TextEncoder(), dec = new TextDecoder();
  const esc = s => s.replace(/[&<>"]/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" })[c]);
  let srv = null, last = null; const used = new Set();
  const show = (b, w, s, say, bad) => { $id("encBrowser").innerHTML = b; $id("encWire").innerHTML = w; $id("encServer").innerHTML = s; $id("encSay").textContent = say; $id("encWire").classList.toggle("bad", !!bad); };
  const mix = async (pri, pub) => S.deriveKey({ name:"ECDH", public:pub }, pri, { name:"AES-GCM", length:256 }, false, ["encrypt", "decrypt"]);
  async function send(){
    const pw = $id("encPw").value || "1234", on = eb.querySelector('[name="encMode"]:checked').value === "app", swap = $id("encSwap").checked, body = JSON.stringify({ id:"kim", password:pw });
    if (!on){ last = null; $id("encAgain").disabled = true; return show(esc(body), "<em>" + esc(body) + "</em>", esc(body), "그대로 보냈습니다. 같은 망에서 엿보는 사람도 비밀번호를 읽을 수 있습니다.", true); }
    if (!S) return show("", "", "", "이 주소는 HTTP라서 브라우저 기본 암호화 기능(crypto.subtle)이 꺼져 있습니다. 아래 예제처럼 라이브러리를 써야 하는 이유입니다.", true);
    if (swap){ last = null; $id("encAgain").disabled = true; return show("바뀐 secure.js 가 실행됨<br>" + esc(body), "<em>" + esc(body) + "</em><br>→ 공격자에게도 한 벌", "평소처럼 보이는 요청", "중간에서 secure.js 를 바꿔치기했습니다. 암호화하기 전의 비밀번호가 새어 나갑니다. HTTP로는 화면 파일이 진짜인지 확인할 방법이 없습니다.", true); }
    srv ??= await S.generateKey({ name:"ECDH", namedCurve:"P-256" }, false, ["deriveKey"]);
    const me = await S.generateKey({ name:"ECDH", namedCurve:"P-256" }, true, ["deriveKey"]), iv = crypto.getRandomValues(new Uint8Array(12));
    const box = await S.encrypt({ name:"AES-GCM", iv }, await mix(me.privateKey, srv.publicKey), enc.encode(body)), pub = await S.exportKey("raw", me.publicKey);
    last = { me, iv, box, pub, n:b64(iv) }; $id("encAgain").disabled = false;
    const open = dec.decode(await S.decrypt({ name:"AES-GCM", iv }, await mix(srv.privateKey, me.publicKey), box)); used.add(last.n);
    show(esc(body) + "<br>→ 서버의 공개키로 잠금", "pub: " + cut(b64(pub)) + "<br>nonce: " + last.n + "<br>box: " + cut(b64(box)), "비밀키로 열기 →<br>" + esc(open), "잠가서 보냈습니다. 엿보는 사람에게는 뜻 없는 글자만 보이고, 서버만 열 수 있습니다.");
  }
  $id("encGo").onclick = send;
  $id("encAgain").onclick = () => { if (last) show("(보내지 않음)", "엿본 편지를 그대로 다시 보냄<br>nonce: " + last.n, used.has(last.n) ? "이미 쓴 nonce 입니다 → 400 거절" : "", "내용을 몰라도 편지를 통째로 다시 보낼 수는 있습니다. 그래서 서버가 한 번 쓴 번호(nonce)를 기억하고 거절해야 합니다."); };
  eb.addEventListener("change", e => { if (e.target.id !== "encPw") { $id("encAgain").disabled = true; send(); } });
  $id("encAgain").disabled = true;
})();
