# guide-src/tools — 브라우저 없이 돌리는 검사와 보정

`npm run verify:guide` 는 **섹션·탭·SEC_LV/EZ/CAP 정합성만** 봅니다.
아래 네 개가 그 바깥을 막습니다(+ 삽입 도우미 ins). 전부 `web/` 에서 실행합니다.

```bash
# ① SVG 넘침·겹침 정적 검사 (브라우저 실측 대용)
node guide-src/tools/svgcheck.mjs guide-src/<가이드>/parts/panes
node guide-src/tools/svgcheck.mjs guide-src/kotlin/parts/panes/03-co.html co07,co14

# ② 탭 정합성 스모크 — 탭 버튼 ↔ pane ↔ navset ↔ TAB_LABEL ↔ TAB_ORDER
node guide-src/tools/smoke.mjs public/<가이드>-web/index.html

# ③ 소스 무결성 — 제어문자(NUL) · 코드블록 미이스케이프 태그
node guide-src/tools/integrity.mjs kotlin cpp rust      # 인자 없으면 전체

# ④ CUT 자동 보정 — viewBox 높이를 "마지막 baseline + 8" 로 올림
node guide-src/tools/fixcut.mjs guide-src/<가이드>/parts/panes
```

다이어그램을 새로 넣었다면 **④ → ① 순서**로 돌리는 것이 가장 빠릅니다.

## 휴대폰 그림 배치 (mobilefigs) — 그림을 고치거나 더했으면 꼭 한 번

```bash
node guide-src/build.mjs java && node guide-src/tools/mobilefigs.mjs java && node guide-src/build.mjs java
node guide-src/tools/mobilefigs.mjs --check      # 배치 없는 그림 수만 확인
```

PC 용 그림(폭 680)을 휴대폰에서 줄이면 글자가 6px 가 됩니다. 이 도구가 크롬으로 글자 폭을 실제로 재서
**읽는 순서대로 세로로 다시 놓는 배치**를 만들고 `<가이드>/parts/js/95-mfig.js` 에 적습니다(손으로 고치지 않음).
SVG 원본은 하나만 관리하면 됩니다. 크롬이 필요하고, 안 돌리면 새 그림은 휴대폰에서 옆으로 밀어 보는 모양으로 나옵니다.

- 상자는 글 상자로, 화살표는 ↓ 로, 마름모 판단 흐름도는 질문 → "예 →" 답 짝으로 바뀝니다. 그래프·표·타임라인은 자르지 않습니다.
- 자동 배치가 어색하면 원본에 자를 자리를 적습니다: `<svg data-mcut="340">` (x=340 에서 잘라 위아래로), `data-mcut="230,450"` (세 토막), `data-mcut="0"` (통째로). PC 화면은 바뀌지 않습니다.
- 화면 쪽 코드는 `shared/js/10-mobile.js`, 모양은 `shared/css/10-mobile.css`. 규칙은 모두 `html.lx-m` 아래에만 둡니다(폭 760 이하 또는 눕힌 휴대폰). PC 는 건드리지 않습니다.

## svgcheck 가 잡는 것

| 코드 | 뜻 |
|---|---|
| `OVER` | 글자가 viewBox(680) 밖으로 나감 |
| `BOX` | 글자가 소속 박스의 오른쪽 밖으로 나감 |
| `LAP` | 같은 줄(baseline 차 ≤3)에서 글자끼리 가로로 겹침 |
| `CUT` | 마지막 baseline 보다 viewBox 높이가 작아 잘림 (fixcut 으로 일괄 보정) |

세로쓰기(writing-mode)는 건너뛰고, text-anchor 는 start·middle·end 셋 다 계산합니다.
세로쓰기(writing-mode)는 건너뛰고, text-anchor 는 start·middle·end 셋 다 계산합니다.
글자 폭은 **한글/CJK = font-size × 0.95 · 그 밖 = × 0.60** 으로 추정합니다.
이 계수는 **브라우저 실측을 통과한 기존 다이어그램들을 기준선으로 역산**한 값입니다
(db·server·java 가 0건이 되는 지점). 실측이 아니라 근사이므로 **±5px 안쪽 차이는 못 잡습니다** —
Chrome MCP 를 쓸 수 있는 세션에서는 `HANDOFF.md` 의 실측 스크립트를 여전히 우선하세요.

넘침은 **x 를 옮기지 말고 문구를 줄여서** 해결합니다(옮기면 LAP 이 생깁니다).

## ④ CUT 자동 보정 — fixcut

```bash
node guide-src/tools/fixcut.mjs guide-src/<가이드>/parts/panes   # 폴더 또는 파일
```

`.diag` SVG 의 viewBox 높이를 **"마지막 baseline + 8"** 이상으로 올려 줍니다
(DIAGRAM-STYLE §5). 다이어그램을 새로 넣은 뒤 svgcheck 로 CUT 을 확인하는 대신
이것을 먼저 한 번 돌리면 높이 손보는 왕복이 사라집니다.

**높이만 건드립니다** — 좌표·문구는 그대로입니다. OVER/BOX/LAP 은 여전히 svgcheck 로 잡고,
넘침은 문구를 줄여서 해결하세요.

## ⑤ 다이어그램 삽입 도우미 — ins

```bash
node guide-src/tools/ins.mjs guide-src/js-ts/parts/panes/01-js.html 조각.html
```

조각 파일 안에서 `@@sec:<섹션id>` 줄로 블록을 구분하면, 각 블록을 그 섹션의 닫는 태그 직전에 넣습니다.
큰 HTML 조각은 bash 히어독에서 깨지므로 **Write 도구로 조각 파일을 만들고 이걸로 넣는 방식**이 안전합니다.

**한 조각 파일은 pane 하나만 다룹니다** — 다른 pane 의 섹션이 섞여 있으면 아무것도 쓰지 않고 멈춥니다(원자적).

## ⑥ 탭 등록 자동화 — reg.mjs

```bash
node guide-src/tools/reg.mjs <meta.json 경로>
```

meta.json 하나로 **7곳을 한 번에** 등록합니다 —
`parts.json` · `11-sidebar.html`(navgrp + navset) · `12-tabbar.html`(tabrow + tabsl + tabsg + **단축키 재부여**) ·
`js/20-tab-switch.js`(TAB_LABEL · SEC_LV · EZ · CAP · TAB_ORDER) · `js/00-core.js`(TAB_KW · SEC_KW) · 탭 색 CSS.

meta.json 스키마:
```json
{ "guide":"cpp", "tab":"srv", "pane":"panes/12-srv.html",
  "label":"🌐 백엔드 서버", "short":"백엔드 서버", "icon":"🌐", "cls":"wb",
  "grad":["#0ea5e9","#0c4a6e"], "group":4, "groupLabel":"실전 · 서버 · 성능",
  "groupIcs":"🌐🎮🚀", "groupTitle":"...", "sheetLabel":"실전", "after":"deep",
  "tabkw":"검색 키워드 40개 이상",
  "sections":[{"id":"w01","title":"사이드바 제목","star":true,"lv":"b",
               "ez":"쉽게 말하면 한 문장","cap":["p","도달점 한 문장"],"kw":"섹션 키워드"}] }
```

- `lv` = b(기초)/i(중급)/a(고급) · `cap[0]` = s(학습)/p(실무)/e(대규모) · `star` = 사이드바 ★
- `after` 에 기존 탭 id 를 주면 그 **뒤**에, `"^"` 면 **맨 앞**에 꽂힙니다
- `"append": true` 면 기존 탭에 **섹션만** 더합니다(label·cls·group 등은 생략 가능)
- **주의:** 이미 있는 그룹 버튼(`data-g="N"`)은 건드리지 않습니다. 그룹 아이콘·설명을 바꾸려면
  `11-sidebar.html` 의 해당 버튼을 직접 고치세요.

집필 지침은 `web/guide-src/AUTHORING.md` 입니다.

## lab.mjs — 시각화 모델 갤러리

```bash
npm run diag:lab      # shared/models/*.html → public/diag-lab/index.html
npm run check:lab     # 모델 30종 넘침·겹침 검사 (svgcheck 재사용)
node guide-src/tools/lab.mjs --list   # 모델 목록
```

시각화 모델 30종의 본보기를 모아 한 페이지로 만듭니다.
어떤 그림을 그릴지 고를 때 이 페이지를 먼저 열고, 소스를 복사해 라벨만 바꿔 씁니다.
카탈로그 문서는 `guide-src/DIAGRAM-MODELS.md` 입니다.

## preview.mjs — 손본 그림만 모은 미리보기

```bash
node guide-src/tools/preview.mjs server/y09 rust/b10   # → public/diag-preview/index.html
```

본문 페이지는 1.5~3MB 라 브라우저 캡처가 자주 타임아웃됩니다(getBBox 실측은 됩니다).
손본 그림 몇 개만 뽑아 작은 페이지로 만들어 눈으로 확인할 때 씁니다. 확인 후 폴더는 지워도 됩니다.

## chartcand.mjs — 차트로 바꿀 만한 그림 찾기

```bash
node guide-src/tools/chartcand.mjs            # 전체
node guide-src/tools/chartcand.mjs server rust
node guide-src/tools/chartcand.mjs --all      # 조건을 넓혀서
```

같은 단위의 서로 다른 수치가 3개 이상인데 차트 어휘를 안 쓴 그림을 찾습니다.
대개는 축·눈금을 붙이고 `.bx`→`.bar`, `.ln`→`.ax`/`.gr`, `.ann`→`.tk` 로 바꾸는 것으로 충분합니다.
자세한 것은 `guide-src/DIAGRAM-MODELS.md`.

## ④ CUT 자동 보정 — fixcut

```bash
node guide-src/tools/fixcut.mjs guide-src/<가이드>/parts/panes   # 폴더 또는 파일
```

`.diag` SVG 의 viewBox 높이를 **"마지막 baseline + 8"** 이상으로 올려 줍니다
(DIAGRAM-STYLE §5). 다이어그램을 새로 넣은 뒤 svgcheck 로 CUT 을 확인하는 대신
이것을 먼저 한 번 돌리면 높이 손보는 왕복이 사라집니다.

**높이만 건드립니다** — 좌표·문구는 그대로입니다. OVER/BOX/LAP 은 여전히 svgcheck 로 잡고,
넘침은 문구를 줄여서 해결하세요.

## ⑦ 정렬·모션 검사 — diagaudit (2026-10 추가)

```bash
node guide-src/tools/diagaudit.mjs guide-src/<가이드>/parts/panes            # 결함 목록
node guide-src/tools/diagaudit.mjs guide-src/<가이드>/parts/panes --summary  # 탭별 "박스형 %"
```

svgcheck 가 "글자가 넘치나"를 본다면 이것은 "줄이 맞나 · 움직임이 선을 따라가나"를 봅니다.

| 코드 | 뜻 |
|---|---|
| `TIP` | 화살표(.ar*) 끝이 박스 안에 묻힘 — 화살촉이 박스 밑에 깔림 |
| `PK` | 흐름 점(.pk) 경로의 시작/끝이 그려진 어떤 선 위에도 없음 — 점이 허공을 달림 |
| `CTR` | 박스 안 가운데 정렬 글자가 박스 중심에서 3px 넘게 비켜 있음 |
| `ROW` | 같은 크기 나란한 박스의 y 가 1~3px 어긋남 |
| `GAP` | 한 줄 박스 3개 이상의 간격이 3~12px 차이로 들쭉날쭉 |

`--summary` 의 **박스형 %** 는 "사각 박스 + 직선"만으로 그린 그림의 비율입니다. 한 탭에서 60% 를 넘으면
같은 모양 반복입니다 — DIAGRAM-MODELS.md 에서 더 맞는 모델로 바꾸세요.
위치가 곧 값인 그림(간트·막대)은 `<svg data-align="free">` 로 ROW/GAP/CTR 검사를 건너뜁니다.
