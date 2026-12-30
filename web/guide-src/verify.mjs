#!/usr/bin/env node
/**
 * 빌드 결과물 점검 (build.mjs 다음에 돌린다)
 *
 *   node guide-src/verify.mjs      ·  npm run verify:guide
 *
 * build.mjs 는 '조각이 결과물과 일치하는가'만 본다.
 * 이 스크립트는 그 다음 질문을 본다 —
 *   · 사이드바 링크와 섹션 id 가 서로 맞는가 (검색 색인의 원천)
 *   · 탭 버튼 · pane · navset · TAB_ORDER · 단축키 숫자가 한 벌로 맞는가
 *   · 섹션마다 난이도(SEC_LV) · 한 줄 요약(EZ) · 도달점(CAP) 이 있는가
 *   · 섹션 id 중복 · section 태그 균형
 *   · 한 번 고친 자리가 다시 무너지지 않았는가
 *     (딥링크 · 검색 하이라이트 · 탭 ARIA — 아래 '회귀' 묶음)
 *
 * 섹션이나 탭을 추가한 뒤 여기서 통과하면 화면·검색·요약이 모두 맞는다.
 */
import { readFile } from 'node:fs/promises'

import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const GUIDES = ['python-web', 'java-web', 'kotlin-web', 'js-ts-web', 'csharp-web', 'cpp-web', 'c-web', 'rust-web', 'db-web', 'server-web', 'cs-web']
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public')
let bad = 0

for (const g of GUIDES) {
  const html = await readFile(join(ROOT, g, 'index.html'), 'utf8')
  const err = []

  // 섹션 id
  const secIds = new Set([...html.matchAll(/<section class="sec" id="([^"]+)"/g)].map(m => m[1]))
  // 사이드바 링크 (navset 안)
  const navBlocks = [...html.matchAll(/<div class="navset[^"]*" data-nav="([^"]+)">([\s\S]*?)\n<\/div>/g)]
  const navIds = new Map()
  for (const [, tab, body] of navBlocks) {
    for (const m of body.matchAll(/<a href="#([^"]+)"/g)) navIds.set(m[1], tab)
  }
  for (const id of navIds.keys()) if (!secIds.has(id)) err.push(`사이드바 → 없는 섹션 #${id}`)
  for (const id of secIds) if (!navIds.has(id)) err.push(`섹션 #${id} 에 사이드바 링크 없음`)

  // 탭 ↔ pane 짝
  const panes = new Set([...html.matchAll(/<div class="pane[^"]*" id="pane-([^"]+)"/g)].map(m => m[1]))
  const tabs = new Set([...html.matchAll(/<button[^>]*data-t="([^"]+)"[^>]*role="tab"/g)].map(m => m[1]))
  for (const t of tabs) if (!panes.has(t)) err.push(`탭 ${t} 의 pane 없음`)
  for (const p of panes) if (!tabs.has(p)) err.push(`pane ${p} 의 탭 버튼 없음`)
  for (const [, tab] of navBlocks) if (!panes.has(tab)) err.push(`navset ${tab} 의 pane 없음`)

  // TAB_ORDER 유효성
  const ord = html.match(/const TAB_ORDER = \[([^\]]*)\]/)
  const orderKeys = ord ? [...ord[1].matchAll(/"([^"]+)"/g)].map(m => m[1]) : []
  for (const k of orderKeys) if (!panes.has(k)) err.push(`TAB_ORDER 의 ${k} pane 없음`)
  // 단축키 숫자와 TAB_ORDER 일치
  const keyNums = [...html.matchAll(/data-t="([^"]+)"[^>]*role="tab"[\s\S]{0,200}?<span class="k">(\d)<\/span>/g)]
  for (const [, t, n] of keyNums) {
    const i = '1234567890'.indexOf(n)
    if (orderKeys[i] !== t) err.push(`단축키 ${n} → 탭바는 ${t}, TAB_ORDER 는 ${orderKeys[i]}`)
  }

  // SEC_LV / EZ / CAP 커버리지
  const grab = (name, re) => {
    const m = html.match(re)
    if (!m) { err.push(`${name} 못 찾음`); return new Set() }
    return new Set([...m[1].matchAll(/(?:^|[\s,{])([a-z][a-z0-9]+):/gm)].map(x => x[1]))
  }
  const lv = grab('SEC_LV', /const SEC_LV = \{([\s\S]*?)\n\};/)
  const ez = grab('EZ', /const EZ = \{([\s\S]*?)\n\};/)
  const cap = grab('CAP', /const CAP = \{([\s\S]*?)\n\};/)
  for (const id of secIds) {
    if (!lv.has(id)) err.push(`SEC_LV 누락 ${id}`)
    if (!ez.has(id)) err.push(`EZ 누락 ${id}`)
    if (!cap.has(id)) err.push(`CAP 누락 ${id}`)
  }

  // 중복 id
  const allIds = [...html.matchAll(/<section class="sec" id="([^"]+)"/g)].map(m => m[1])
  const dup = allIds.filter((v, i) => allIds.indexOf(v) !== i)
  if (dup.length) err.push(`중복 섹션 id: ${[...new Set(dup)].join(',')}`)

  // section 태그 균형
  const open = (html.match(/<section\b/g) || []).length
  const close = (html.match(/<\/section>/g) || []).length
  if (open !== close) err.push(`section 태그 불균형 ${open} vs ${close}`)

  /* ── 한 번 고친 것이 다시 무너지지 않게 ──
     아래는 전부 실제로 깨져 있던 자리다. 조각을 그대로 이어 붙이는
     구조라 결과물에서 그 코드가 살아 있는지로 확인한다.
     (고칠 때 모양이 바뀌면 여기 문구도 같이 고쳐야 한다) */

  // 딥링크 — 숨은 탭(.pane{display:none}) 안의 섹션은 탭부터 열어야 갈 수 있다
  if (!html.includes('const pane = el.closest(".pane")'))
    err.push('goSec 이 탭을 열지 않음 → 다른 탭 섹션 링크가 맨 위로 튄다')
  // 첫 진입의 #절은 <head> 가 LX_OPEN 에 담고 주소에서 지운 뒤, openHash 가 그 절을 연다
  if (!html.includes('window.LX_OPEN=n==="navigate"?h:""') || !html.includes('hashId(window.LX_OPEN || "")') || !html.includes('function openHash()'))
    err.push('첫 진입 #해시 처리 없음 → 공유 링크가 그 섹션을 못 연다')
  // 읽던 위치는 저장하지 않는다 — 언제 열어도(새로고침 포함) 맨 위에서 시작
  if (!html.includes('history.scrollRestoration="manual"') || /replaceState\(null, "", "#" \+ id\)/.test(html))
    err.push('스크롤 위치가 주소나 브라우저에 남음 → 새로고침하면 맨 위가 아니라 읽던 자리로 튄다')
  if (/pre\.code\{[^}]*overscroll-behavior(-y)?:contain/.test(html))
    err.push('코드 상자가 스크롤을 가둠 → 좁은 화면에서 코드 위에 손가락을 대면 페이지가 멈춘다')
  if (/lx-resume|lx-done|이 절을 읽었습니다/.test(html))
    err.push('읽음 표시 · 이어 읽기 기능이 남아 있음 (2026-12 에 뺀 기능)')

  // 휴대폰 전용 배치 — 10-mobile(.css .js) 과 그림 배치(95-mfig.js) 가 함께 있어야 한다
  if (!html.includes('window.LX_MF = {') || !html.includes('LX.mobileAll') || !html.includes('html.lx-m body{'))
    err.push('휴대폰 배치가 빠짐 → parts.json 에 10-mobile.css · 95-mfig.js · 10-mobile.js 를 넣을 것')
  // 색칠 규칙이 아무 데서나 ; 를 주석으로 잡으면 &lt; 의 ; 까지 잡아 <VirtualHost 가 <;VirtualHost 로 바뀐다
  if (html.includes('|;[^\\\\n]*"'))
    err.push('conf 색칠 규칙이 &lt; 를 깨뜨림 → ; 주석은 줄 맨 앞에서만 찾을 것')

  // 검색 하이라이트 — 이스케이프한 뒤에 찾으면 엔티티·태그가 쪼개진다
  if (html.includes('let out = fEsc(text);'))
    err.push('fMark 가 이스케이프 뒤에 매칭 → 검색 결과 HTML 이 깨진다')

  // 탭 ARIA — tablist 에는 탭만, 그리고 내용 쪽과 서로 가리켜야 한다
  if (/class="tabbar" role="tablist"/.test(html))
    err.push('tablist 가 탭바 전체에 걸림 → 그룹 버튼·현재탭 라벨까지 탭으로 읽힌다')
  const tablists = (html.match(/role="tablist"/g) || []).length
  if (tablists !== 2) err.push(`role="tablist" 가 ${tablists}개 (헤더 줄 · 시트 목록 2개여야)`)
  if (!html.includes('function linkTabPanels()'))
    err.push('탭 ↔ 내용 연결 없음 → 낭독기가 탭과 본문을 못 묶는다')
  const selected = (html.match(/aria-selected="true"/g) || []).length
  if (selected !== 2) err.push(`aria-selected="true" 가 ${selected}개 (탭 줄마다 하나씩 2개여야)`)

  console.log(`${err.length ? '✗' : '✓'} ${g}  섹션 ${secIds.size} · 탭 ${panes.size}`)
  err.slice(0, 40).forEach(e => console.log('   -', e))
  if (err.length > 40) console.log(`   … 외 ${err.length - 40}건`)
  bad += err.length
}
process.exit(bad ? 1 : 0)
