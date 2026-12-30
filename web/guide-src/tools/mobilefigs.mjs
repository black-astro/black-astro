#!/usr/bin/env node
/* 휴대폰용 그림 배치 만들기 → <가이드>/parts/js/95-mfig.js
   ---------------------------------------------------------------------------
     node guide-src/tools/mobilefigs.mjs            전부
     node guide-src/tools/mobilefigs.mjs java db    고른 가이드만
     node guide-src/tools/mobilefigs.mjs --check    배치 없는 그림이 몇 개인지만 본다 (쓰지 않는다)
   그림(SVG)을 고치거나 더했으면 빌드한 뒤 한 번 돌리고 다시 빌드한다.
   안 돌려도 깨지지는 않는다 — 지문이 안 맞는 그림은 휴대폰에서 옆으로 밀어 보는 방식으로 나온다.
   크롬이 있어야 한다(글자 폭을 실제로 재기 때문). 못 찾으면 CHROME 환경 변수로 알려 준다. */
import { spawn } from "node:child_process"; import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { fileURLToPath } from "node:url";
import { plan, enc } from "./mobilefigs-plan.mjs";
const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), PUB = path.join(SRC, "..", "public");
const ALL = ["c","cpp","cs","csharp","db","java","js-ts","kotlin","python","rust","server"], arg = process.argv.slice(2), CHECK = arg.includes("--check"), pick = arg.filter(a => ALL.includes(a)), G = pick.length ? pick : ALL;
const sleep = ms => new Promise(r => setTimeout(r, ms));

function chrome(){
  const h = os.homedir(), L = [process.env.CHROME], pw = [path.join(h, "AppData/Local/ms-playwright"), path.join(h, ".cache/ms-playwright"), path.join(h, "Library/Caches/ms-playwright")];
  for (const d of pw) if (fs.existsSync(d)) for (const x of fs.readdirSync(d).filter(x => /^chromium/.test(x)).sort().reverse()) for (const e of ["chrome-headless-shell-win64/chrome-headless-shell.exe","chrome-win64/chrome.exe","chrome-win/chrome.exe","chrome-headless-shell-linux64/chrome-headless-shell","chrome-linux/chrome"]) L.push(path.join(d, x, e));
  L.push("C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "/usr/bin/google-chrome", "/usr/bin/chromium", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome");
  const f = L.find(x => x && fs.existsSync(x)); if (!f) throw new Error("크롬을 찾지 못했습니다. CHROME 환경 변수에 실행 파일 경로를 넣어 주세요."); return f;
}
async function browser(){
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mfig-")), p = spawn(chrome(), ["--headless=new", "--remote-debugging-port=0", "--user-data-dir=" + dir, "--hide-scrollbars", "--no-first-run", "about:blank"], { stdio:["ignore", "ignore", "pipe"] });
  const url = await new Promise((r, j) => { let b = ""; p.stderr.on("data", d => { b += d; const m = b.match(/ws:\/\/\S+/); if (m) r(m[0]); }); setTimeout(() => j(new Error("크롬이 뜨지 않습니다")), 20000); });
  const ws = new WebSocket(url); await new Promise(r => ws.onopen = r); let id = 0; const wait = new Map(), subs = new Set();
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id){ const w = wait.get(d.id); wait.delete(d.id); d.error ? w[1](new Error(d.error.message)) : w[0](d.result); } else subs.forEach(f => f(d)); };
  const send = (method, params = {}, sessionId) => new Promise((r, j) => { wait.set(++id, [r, j]); ws.send(JSON.stringify({ id, method, params, sessionId })); });
  return { async open(u){ const { targetId } = await send("Target.createTarget", { url:"about:blank" }), { sessionId } = await send("Target.attachToTarget", { targetId, flatten:true }), S = (m, a) => send(m, a, sessionId); await S("Page.enable");
      await S("Emulation.setDeviceMetricsOverride", { width:1440, height:900, deviceScaleFactor:1, mobile:false }); const done = new Promise(r => { const f = d => { if (d.sessionId === sessionId && d.method === "Page.loadEventFired"){ subs.delete(f); r(); } }; subs.add(f); }); await S("Page.navigate", { url:u }); await done;
      return { async ev(x){ const r = await S("Runtime.evaluate", { expression:x, awaitPromise:true, returnByValue:true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; }, close:() => send("Target.closeTarget", { targetId }) }; },
    async close(){ try { await send("Browser.close"); } catch(e){} p.kill(); await sleep(300); try { fs.rmSync(dir, { recursive:true, force:true }); } catch(e){} } };
}
// 페이지 안에서 돈다: 그림마다 도형 · 글자의 상자를 SVG 좌표로 뽑는다 (요소 번호는 10-mobile.js 의 leaf() 와 같은 순서)
const measure = `(()=>{const out=[],R=v=>Math.round(v*10)/10;document.querySelectorAll('main .diag').forEach(d=>{const v=d.querySelector('svg');if(!v||d.closest('.stage'))return;const M=v.getScreenCTM().inverse(),it=[];let N=-1;
  for(const e of v.querySelectorAll('rect,circle,ellipse,line,path,polyline,polygon,text,image,use,foreignObject')){if(e.closest('defs,marker,clipPath,mask,symbol'))continue;N++;const an=e.querySelector('animateMotion')||e.closest('g')?.querySelector(':scope>animateMotion');let b;try{b=e.getBBox()}catch(x){continue}if(!/^(line|path|polyline)$/.test(e.tagName)&&!b.width&&!b.height)continue;
    const m=M.multiply(e.getScreenCTM()),P=[[b.x,b.y],[b.x+b.width,b.y],[b.x,b.y+b.height],[b.x+b.width,b.y+b.height]].map(([x,y])=>[m.a*x+m.c*y+m.e,m.b*x+m.d*y+m.f]),X=P.map(q=>q[0]),Y=P.map(q=>q[1]),s=getComputedStyle(e),o={n:N,k:e.tagName,c:e.getAttribute('class')||'',x:R(Math.min(...X)),y:R(Math.min(...Y)),X:R(Math.max(...X)),Y:R(Math.max(...Y))};if(an)o.an=1;
    if(e.tagName==='text'){const q=[...e.querySelectorAll('tspan')];o.t=(q.length>1&&q.some(x=>x.hasAttribute('dy')||x.hasAttribute('x'))?q.map(x=>x.textContent.trim()).join(' '):e.textContent).replace(/\\s+/g,' ').trim();o.f=parseFloat(s.fontSize);o.a=s.textAnchor}
    else{o.fill=s.fill==='none'?0:1;o.st=s.stroke==='none'?0:1;if(s.markerEnd!=='none')o.mk=1;if(s.markerStart!=='none')o.ms=1;if(/^(line|path|polyline)$/.test(e.tagName)){try{const T=e.getTotalLength(),q=t=>{const u=e.getPointAtLength(t);return[R(m.a*u.x+m.c*u.y+m.e),R(m.b*u.x+m.d*u.y+m.f)]};o.p0=q(0);o.p1=q(T)}catch(x){}}}it.push(o)}
  out.push({key:LX.figKey(v),it,cut:v.dataset.mcut||''})});return out})()`;

const srv = await new Promise(r => { const s = http.createServer((q, a) => { let p = decodeURIComponent(q.url.split("?")[0]).replace(/^\/black-astro/, ""); if (p.endsWith("/")) p += "index.html"; const f = path.join(PUB, p); if (!fs.existsSync(f)){ a.writeHead(404); return a.end(); } a.writeHead(200, { "content-type":/html$/.test(f) ? "text/html; charset=utf-8" : "application/octet-stream" }); fs.createReadStream(f).pipe(a); }).listen(0, "127.0.0.1", () => r(s)); });
const B = await browser(); let bad = 0;
async function one(g){
  const p = await B.open("http://127.0.0.1:" + srv.address().port + "/black-astro/" + g + "-web/");
  await p.ev("(()=>{const c=document.createElement('style');c.textContent='.sec{content-visibility:visible!important}.pane{display:block!important;animation:none!important;transform:none!important}*{animation:none!important;transition:none!important}';document.head.append(c);return document.fonts.ready.then(()=>new Promise(r=>setTimeout(r,900)))})()");
  if (CHECK){ const r = await p.ev("(()=>{const m=window.LX_MF||{},k=[...document.querySelectorAll('main .diag')].filter(d=>!d.closest('.stage')&&d.querySelector('svg')).map(d=>LX.figKey(d.querySelector('svg')));return [k.length,k.filter(x=>!m[x]).length,Object.keys(m).filter(x=>!k.includes(x)).length]})()"); console.log(g + ": 그림 " + r[0] + " · 배치 없음 " + r[1] + " · 쓰이지 않는 배치 " + r[2]); if (r[2]) bad++; await p.close(); return; }
  const F = await p.ev(measure); await p.close(); const o = [], seen = new Set(); let no = 0;
  for (const f of F){ if (seen.has(f.key)) continue; let r = null; try { r = plan(f); } catch(e){ console.error(g, f.key, e.message); } if (!r){ no++; continue; } seen.add(f.key); o.push(JSON.stringify(f.key) + ":" + enc(f, r)); }
  const txt = "/* 휴대폰용 그림 배치 — tools/mobilefigs.mjs 가 만든다. 손으로 고치지 않는다.\n   지문: [블록…]  형식은 tools/mobilefigs-plan.mjs 의 enc() 참고 */\nwindow.LX_MF = {\n" + o.join(",\n") + "\n};\n";
  fs.writeFileSync(path.join(SRC, g, "parts/js/95-mfig.js"), txt); console.log(g + ": 그림 " + F.length + " · 배치 " + o.length + " · 그대로 " + no + " · " + (txt.length / 1024).toFixed(0) + "KB");
}
try { const q = [...G]; await Promise.all([0, 1, 2].map(async () => { while (q.length) await one(q.shift()); })); } finally { await B.close(); srv.close(); }
process.exit(bad ? 1 : 0);
