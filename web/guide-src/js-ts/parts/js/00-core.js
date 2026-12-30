/* ============================================================
   0. 공통 유틸 (파이썬 가이드와 동일한 기반 · 하이라이터만 자바용)
   ============================================================ */
const $  = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => [...r.querySelectorAll(s)];
const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* --- FLIP 애니메이션: DOM을 바꾸면 요소가 '날아서' 이동 --- */
function flip(root, mutate, dur = 620) {
  const els = $$("[data-flip]", root);
  const first = new Map(els.map(e => [e.dataset.flip, e.getBoundingClientRect()]));
  mutate();
  if (REDUCED) return;
  $$("[data-flip]", root).forEach(e => {
    const f = first.get(e.dataset.flip);
    const l = e.getBoundingClientRect();
    if (!f) {                                   // 새로 생긴 요소 -> 페이드인
      e.animate([{opacity:0, transform:"scale(.88)"},{opacity:1, transform:"none"}],
                {duration:380, easing:"cubic-bezier(.2,.85,.25,1)"});
      return;
    }
    const dx = f.left - l.left, dy = f.top - l.top;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
    e.animate([{transform:`translate(${dx}px, ${dy}px)`},{transform:"none"}],
              {duration:dur, easing:"cubic-bezier(.2,.85,.25,1)"});
  });
}

/* --- 자바 문법 하이라이터 --- */
/* 정규식 '리터럴'로 한 번에 정의한다.
   (문자열을 이어붙여 new RegExp 로 만들면 백슬래시를 한 겹 더 써야 해서 실수가 잦다)
   그룹 순서: 1 주석 · 2 문자열 · 3 애너테이션 · 4 키워드 · 5 타입 · 6 메서드 · 7 숫자 */
const JV_RE = /(\/\/[^\n]*)|('[^'\n]*'|"[^"\n]*")|(@[A-Za-z]\w*)|\b(abstract|assert|boolean|break|byte|case|catch|char|class|const|continue|default|do|double|else|enum|extends|final|finally|float|for|goto|if|implements|import|instanceof|int|interface|long|native|new|package|private|protected|public|return|short|static|strictfp|super|switch|synchronized|this|throw|throws|transient|try|void|volatile|while|var|record|sealed|permits|yield|true|false|null)\b|\b([A-Z][A-Za-z0-9]*)\b|\.([a-z_]\w*)(?=\()|\b(\d[\d_]*\.?\d*[LlFfDd]?)\b/g;

/* root를 받아 '보이는 탭'만 처리 — 초기 로딩 비용을 1/9로 */
function highlight(root){
  $$("pre.code code", root || document).forEach(el => {
    if (el.dataset.hl) return;
    el.dataset.hl = "1";
    let s = el.textContent
      .replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
    s = s.replace(JV_RE, (m, com, str, ann, kw, typ, fn, num) => {
      if (com) return `<span class="t-com">${com}</span>`;
      if (str) return `<span class="t-str">${str}</span>`;
      if (ann) return `<span class="t-ann">${ann}</span>`;
      if (kw)  return `<span class="t-kw">${kw}</span>`;
      if (typ) return `<span class="t-mod">${typ}</span>`;
      if (fn)  return `.<span class="t-fn">${fn}</span>`;
      if (num) return `<span class="t-num">${num}</span>`;
      return m;
    });
    el.innerHTML = s;
  });
  injectCopy(root || document);
}

/* 화면에 다가온 코드 블록만 하이라이트한다.
   탭 하나에 코드 블록이 100개 가까이 되므로 한 번에 처리하면 전환이 끊긴다. */
let hlIO = null;
function highlightLazy(root){
  if (!("IntersectionObserver" in window)) { highlight(root); return; }
  if (!hlIO){
    hlIO = new IntersectionObserver(es => {
      es.forEach(e => {
        if (!e.isIntersecting) return;
        hlIO.unobserve(e.target);
        highlight(e.target.parentElement || document);   // 복사 버튼 주입까지 함께
      });
    }, { rootMargin:"700px 0px" });
  }
  const list = $$("pre.code", root || document).filter(pre => {
    if (pre.dataset.hlq) return false;
    pre.dataset.hlq = "1";
    hlIO.observe(pre);
    return true;
  });
  idleHighlight(list);
}

/* 안전망 — 화면에 걸리지 않은 블록도 '유휴 시간'에 조금씩 마저 칠한다.
   한 번에 6개만 처리해 스크롤·입력을 막지 않는다. */
const idleRun = window.requestIdleCallback
  ? (fn) => requestIdleCallback(fn, { timeout: 400 })
  : (fn) => setTimeout(() => fn(null), 120);
function idleHighlight(list){
  let i = 0;
  const step = (dl) => {
    /* 최소 3개는 반드시 처리한다 — 남은 시간이 0으로 보고되는 백그라운드 탭에서
       한 개도 못 하고 무한히 되돌아오는 것을 막기 위해서다. */
    let n = 0;
    do {
      const pre = list[i++];
      if (pre && !pre.querySelector("code[data-hl]")) highlight(pre.parentElement || document);
      n++;
    } while (i < list.length && n < 8 &&
             (n < 3 || !dl || !dl.timeRemaining || dl.timeRemaining() > 3));
    if (i < list.length) idleRun(step);
  };
  idleRun(step);
}

/* --- 코드 복사 버튼 주입 + 동작 --- */
function injectCopy(root){
  $$("pre.code", root).forEach(pre => {
    if (pre.querySelector(".cbtn")) return;
    const b = document.createElement("button");
    b.className = "cbtn"; b.type = "button"; b.textContent = "복사";
    pre.appendChild(b);
  });
}
document.addEventListener("click", e => {
  const b = e.target.closest(".cbtn");
  if (!b) return;
  const text = b.parentElement.querySelector("code").textContent;
  const done = ok => {
    b.textContent = ok ? "복사됨 ✓" : "실패";
    b.classList.add("done");
    setTimeout(() => { b.textContent = "복사"; b.classList.remove("done"); }, 1400);
  };
  if (navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(text).then(() => done(true), () => fallbackCopy(text, done));
  } else fallbackCopy(text, done);
});
function fallbackCopy(text, done){
  const ta = document.createElement("textarea");
  ta.value = text; ta.style.cssText = "position:fixed;opacity:0";
  document.body.appendChild(ta); ta.select();
  let ok = false;
  try { ok = document.execCommand("copy"); } catch(e){}
  ta.remove(); done(ok);
}

/* --- 환영 배너 --- */
function helloClose(){
  $("#hello").classList.add("off");
  try { localStorage.setItem("dvg-hello", "1"); } catch(e){}
}
try { if (localStorage.getItem("dvg-hello")) $("#hello").classList.add("off"); } catch(e){}

/* --- 인터랙티브 배지 --- */
$$(".stage-title").forEach(t => {
  if (t.querySelector(".int")) return;
  const s = document.createElement("span");
  s.className = "int"; s.textContent = "👆 직접 조작";
  t.appendChild(s);
});

/* ============================================================
   통합 검색 — 탭별 연관 키워드 사전 + 섹션 인덱스
   "JWT 인증" → Nest 가드·Express 미들웨어,  "메모리 누수" → 전문가 탭
   ============================================================ */
const TAB_KW = {
  js:"자바스크립트 javascript js 기초 문법 변수 let const 타입 함수 화살표 arrow this 스코프 클로저 closure 객체 프로토타입 prototype 배열 array map filter reduce 구조분해 스프레드 클래스 class 모듈 module esm commonjs import require 이벤트루프 event loop 비동기 async await promise 프로미스 에러 try catch 제너레이터 이터레이터 옵셔널체이닝 정규식 regex 날짜 date es2024",
  ts:"타입스크립트 typescript ts 타입 type 인터페이스 interface 제네릭 generic 유니온 union 내로잉 narrowing 유틸리티타입 partial pick omit record keyof typeof 조건부타입 conditional infer 매핑드 mapped 템플릿리터럴 타입가드 guard unknown any never 데코레이터 decorator 선언파일 d.ts tsconfig strict 컴파일 타입에러 satisfies enum",
  node:"노드 node nodejs 런타임 runtime 서버 모듈 esm commonjs 이벤트루프 event loop 논블로킹 fs 파일 file path 경로 스트림 stream buffer 버퍼 http 서버 이벤트이미터 emitter 프로세스 process 환경변수 env 워커 worker_threads 클러스터 cluster child_process 자식프로세스 비동기 동시성 에러 크래시 메모리 성능 npm 패키지 디버깅 pm2 deno 디노 bun 번 런타임비교 다른런타임 권한모델 allow-net 샌드박스 jsc 마이그레이션 hono 엣지 서버리스 node24 lts",
  express:"익스프레스 express 서버 api rest 라우팅 route 라우터 router 미들웨어 middleware 요청 request 응답 response 바디 body 파싱 검증 validation zod 에러처리 인증 jwt 세션 session 쿠키 업로드 multer 파일 prisma db 보안 helmet cors rate limit 테스트 supertest 배포 구조",
  nest:"네스트 nest nestjs 프레임워크 모듈 module di 의존성주입 injectable 컨트롤러 controller 프로바이더 provider 서비스 dto 파이프 pipe 검증 class-validator 예외필터 exception filter 가드 guard 인증 jwt passport 인터셉터 interceptor 미들웨어 config 설정 typeorm prisma 엔티티 트랜잭션 캐시 큐 bullmq 테스트 마이크로서비스 msa websocket graphql swagger 배포",
  rn:"리액트네이티브 react native rn 앱 모바일 안드로이드 android ios 아이폰 expo 컴포넌트 jsx props 상태 state hook 훅 스타일 flexbox 리스트 flatlist 내비게이션 navigation 화면이동 네트워크 fetch tanstack query 저장소 asyncstorage mmkv 권한 카메라 알림 push 애니메이션 reanimated 제스처 성능 최적화 네이티브모듈 브릿지 turbo 빌드 eas 스토어 배포 앱스토어 플레이스토어",
  electron:"일렉트론 electron 데스크탑 데스크톱 앱 프로그램 exe 창 window 메인프로세스 렌더러 renderer ipc 통신 preload contextbridge 보안 nodeintegration 메뉴 menu 트레이 tray 단축키 다이얼로그 dialog 파일 저장 electron-store sqlite 다중창 자동업데이트 updater 패키징 electron-builder 설치파일 msi dmg 서명 성능 메모리 사내도구",
  native:"네이티브 native 애드온 addon c++ cpp rust 러스트 napi node-addon-api napi-rs binding.gyp ffi koffi dll wasm webassembly 전문가 고급 아키텍처 vscode discord 디스코드 멀티프로세스 utilityprocess 격리 플러그인 messageport 공유메모리 sharedarraybuffer 오디오 audio audioworklet 음성 보이스 voice 통화 webrtc sfu turn opus 지터 에코제거 aec 노이즈억제 vad 마이크 시스템오디오 루프백 화면공유 화면캡처 desktopcapturer getdisplaymedia 녹화 osr 오프스크린 offscreen 오버레이 게임오버레이 sharedtexture gpu 그래픽 webgpu 하드웨어가속 디코딩 시작시간 startup 스냅샷 코드캐시 fuses 무결성 크래시 crashreporter minidump 배포채널 롤아웃",
  scale:"대규모 트래픽 대용량 성능 부하 확장 스케일 scale 캐시 cache redis 레디스 분산락 lock redlock 동시성 재고 선착순 멱등 idempotent 중복결제 큐 queue bullmq 카프카 kafka 메시지 이벤트 비동기 서킷브레이커 circuit breaker 타임아웃 폴백 재시도 백오프 rate limit 처리율제한 429 커넥션풀 수평확장 무상태 stateless 세션 pm2 클러스터 모니터링 관측 opentelemetry prometheus grafana pino 부하테스트 k6 autocannon p99 rps 병목 이벤트루프지연 도커 docker 쿠버네티스 k8s 무중단 배포 graceful",
  tool:"도구 패키지매니저 npm pnpm yarn 모노레포 monorepo workspace turborepo 번들러 bundler vite esbuild tsup rollup webpack eslint prettier biome 린트 포맷 테스트 vitest jest 커버리지 e2e playwright cypress zod 검증 스키마 axios ky fetch dayjs 날짜 lodash 유틸 로깅 pino winston 로그 환경변수 dotenv husky lint-staged 커밋 commitlint ci cd github actions 도커 docker 이미지 최적화 테스트심화 속성기반 propertybased fast-check 반례 shrinking 뮤테이션 mutation stryker 변이 계약테스트 contract pact broker 스냅샷 snapshot 테스트피라미드 msw testcontainers",
  html:"html 에이치티엠엘 마크업 태그 시맨틱 semantic 문서 구조 doctype head meta viewport charset 인코딩 utf8 제목 heading h1 문단 목록 ul ol li 링크 a href 이미지 img alt srcset lazy 지연로딩 폼 form input label placeholder 검증 validation required pattern formdata 전송 시맨틱 header main footer nav article section aside 접근성 a11y aria role aria-label aria-expanded 스크린리더 낭독기 키보드 tabindex 포커스 표 table caption scope thead 스크립트 defer async preload prefetch 메타태그 og 오픈그래프 opengraph canonical seo 공유 카카오톡 미리보기 dialog 모달 details 아코디언 popover datalist picture progress 웹표준",
  css:"css 스타일 스타일시트 캐스케이드 cascade 명시도 specificity important layer 선택자 selector class id 의사클래스 hover focus focus-visible has is where not nth-child 박스모델 box-sizing border-box padding margin 마진겹침 gap 단위 px rem em vw vh dvh ch clamp min max calc 변수 커스텀프로퍼티 custom property var flex flexbox 플렉스 justify-content align-items grid 그리드 template-columns auto-fit minmax areas position relative absolute fixed sticky z-index 쌓임맥락 stacking context 반응형 responsive 미디어쿼리 media query 컨테이너쿼리 container 모바일 타이포그래피 폰트 font-family line-height word-break keep-all 웹폰트 font-display 말줄임 ellipsis 애니메이션 animation transition transform opacity keyframes 다크모드 dark mode prefers-color-scheme 테마 theme aspect-ratio scroll-margin 중첩 nesting oklch 논리속성 bem tailwind css modules 초기화 reset",
  react:"리액트 react 컴포넌트 component jsx 상태 state usestate props 렌더링 render 리렌더 rerender 훅 hook useeffect 이펙트 정리 cleanup 의존성 배열 usememo usecallback memo 메모이제이션 리스트 key 키 배열 map 폼 form 제어 uncontrolled controlled formdata useactionstate 상태끌어올리기 lifting context usecontext provider 커스텀훅 custom hook 성능 profiler 가상스크롤 virtual 코드분할 lazy suspense usedeferredvalue 데이터 fetch tanstack query 캐시 mutation 라우팅 react router 넥스트 nextjs app router 서버컴포넌트 rsc use client ssr 하이드레이션 strictmode 컴파일러 react19 에러 디버깅 devtools",
  vue:"뷰 vue vue3 컴포넌트 sfc single file component script setup template style scoped 반응성 reactivity ref reactive value torefs shallowref 컴퓨티드 computed watch watcheffect 감시 디렉티브 directive v-if v-show v-for v-bind v-on v-model 양방향 defineprops defineemits definemodel withdefaults props emit 슬롯 slot 스코프슬롯 scoped slot 생명주기 lifecycle onmounted onunmounted nexttick 템플릿ref 컴포저블 composable 재사용 피니아 pinia 스토어 store storetorefs 상태관리 라우터 vue router 라우팅 가드 guard 네비게이션 keepalive teleport 텔레포트 suspense transition 트랜지션 deep 옵션api composition api 마이그레이션 devtools",
  deep:"전문가 초고급 고급 심화 내부동작 v8 엔진 engine jit 컴파일 히든클래스 hidden class 인라인캐시 최적화 deopt 메모리 memory gc 가비지컬렉션 힙 heap 누수 leak 스냅샷 마이크로태스크 microtask 매크로태스크 프로파일링 profiling flame cpu proxy reflect 메타프로그래밍 symbol weakmap weakref finalizationregistry 함수형 불변성 커링 합성 디자인패턴 pattern 싱글턴 팩토리 옵저버 타입레벨 동시성 abortcontroller 세마포어 보안 프로토타입오염 공급망 supply chain 아키텍처 헥사고날 ddd 계층",
  setup:"설치 세팅 환경설정 환경세팅 셋업 setup install 노드 node nodejs 노드제이에스 npm 엔피엠 npx pnpm 피엔피엠 yarn 얀 bun 번 deno 디노 corepack 코어팩 nvm fnm volta 버전관리자 버전매니저 lts 최신버전 windows 윈도우 윈도 msi 설치파일 macos 맥 맥오에스 homebrew 브루 linux 리눅스 ubuntu 우분투 apt wsl path 패스 경로 환경변수 envvar env dotenv 실행정책 executionpolicy powershell 파워셸 터미널 typescript 타입스크립트 tsc tsx tsconfig 컴파일 vscode 브이에스코드 에디터 확장 익스텐션 eslint 이에스린트 prettier 프리티어 biome 바이옴 린트 포맷 husky 허스키 lintstaged vite 바이트 비트 hmr 개발서버 tailwind 테일윈드 nodegyp 네이티브모듈 buildtools 빌드도구 python 파이썬 eacces eresolve enoent 포트충돌 3000 프록시 인증서 sslerror 초보 처음 시작하기 빈피시 트러블슈팅 오류해결 에러 안됨 명령어없음 notrecognized",
  next:"next nextjs next.js 넥스트 넥스트js 넥스트제이에스 앱라우터 approuter app-router pagesrouter 라우터 router 서버컴포넌트 rsc reactservercomponents useclient useserver 클라이언트컴포넌트 경계 boundary ssr ssg isr ppr csr 서버렌더링 정적생성 증분재생성 부분사전렌더 프리렌더 prerender 하이드레이션 hydration 스트리밍 streaming suspense loading error notfound layout template page route routehandler 라우트핸들러 미들웨어 middleware proxy matcher edge 엣지 런타임 runtime nodejs serveraction serveractions 서버액션 useactionstate useformstatus useoptimistic usetransition formaction 캐시 cache 캐싱 caching revalidate revalidatetag revalidatepath unstable_cache usecache cachelife cachetag datacache fullroutecache routercache 요청메모이제이션 memoization fetch nostore forcecache tags 태그 무효화 generatestaticparams dynamicparams dynamic forcedynamic forcestatic generatemetadata metadata sitemap robots opengraph og imageresponse nextog 공유카드 seo 검색노출 크롤러 lighthouse corewebvitals lcp inp cls 번들 bundle bundleanalyzer 번들분석 dynamicimport 코드분할 codesplitting lazy authjs nextauth auth.js nextauthv5 인증 로그인 세션 session jwt oauth github credentials clerk supabase betterauth prisma drizzle orm 마이그레이션 migration 커넥션풀 connectionpool pgbouncer supavisor neon serverlessdriver postgres postgresql sql n+1 엔플러스원 트랜잭션 transaction tailwind tailwind4 shadcn shadcnui radix cssmodules 다크모드 darkmode nextthemes nextfont nextimage 폰트 이미지 avif webp sharp priority sizes placeholder blur 배포 deploy vercel 버셀 도커 docker standalone dockerfile nginx 리버스프록시 reverseproxy 자체호스팅 selfhosting 환경변수 env nextpublic 빌드캐시 buildcache turbopack instrumentation 관측 observability 로그 logging pino sentry params searchparams cookies headers redirect notfound usepathname userouter usesearchparams link prefetch 병렬라우트 parallelroutes 인터셉트 interceptingroutes 라우트그룹 routegroup 동적세그먼트 catchall 블로그 관리자 admin crud zod 검증 validation 폼 form",
  edge:"hono 호노 혼오 edge 엣지 에지 엣지런타임 edgeruntime 경량 경량서버 웹표준 webstandard fetch fetchapi request response 리퀘스트 리스폰스 표준요청 이식성 portable 런타임 runtime bun 번 번런타임 bunjs bunsh oven javascriptcore jsc bunserve bunfile bunsqlite bunpassword bunshell bunx buninstall buntest bunbuild bunhot compile 단일실행파일 deno 데노 데노2 deno2 denodeploy denokv denoserve denocompile 권한 permission allownet allowread allowwrite allowenv 샌드박스 sandbox jsr denojson denotask npm지정자 npmspecifier cloudflare 클라우드플레어 workers 워커스 cloudflareworkers wrangler 랭글러 workerd 아이솔레이트 isolate v8isolate 콜드스타트 coldstart 서버리스 serverless faas 바인딩 binding kv kvnamespace d1 r2 durableobjects durableobject do 내구성객체 queues 큐 cron crontrigger smartplacement 스마트배치 hyperdrive 하이퍼드라이브 nodejscompat compatibilitydate vercel 버셀 verceledge netlify fastly deployctl 미들웨어 middleware 양파 onion awaitnext cset cget cenv cvar variables bindings 제네릭 generic createmiddleware 팩토리 factory httpexception onerror notfound secureheaders cors compress logger bearerauth jwt basicauth etag requestid timing prettyjson csrf cache zod 검증 validation zvalidator honozod openapi zodopenapi scalar swagger 문서자동생성 rpc hc honoclient inferrequesttype inferresponsetype 타입공유 typesharing 체이닝 chaining trpc 비교 drizzle 드리즐 drizzleorm drizzlekit prisma prismaaccelerate accelerate 드라이버어댑터 driveradapter neon 네온 turso 투르소 libsql planetscale supabase postgres postgresql sqlite 커넥션풀 connectionpool 커넥션 pgbouncer supavisor 트랜잭션 transaction batch 조건부업데이트 마이그레이션 migration 캐시 cacheapi cachescontrol swr 데이터지역성 datalocality 리전 region colo 스트리밍 streaming readablestream transformstream sse eventsource streamsse 서버전송이벤트 websocket 웹소켓 upgradewebsocket hibernation llm 토큰스트리밍 tokenstreaming 역압 backpressure 테스트 test apprequest testclient vitest vitestpoolworkers miniflare supertest 관측 observability wranglertail logs logpush tailworker 로그 opentelemetry otel traceparent 트레이스 sentry toucan 요청id requestid 배포 deploy 롤백 rollback versions 점진배포 canary 시크릿 secret devvars 환경변수 env 커스텀도메인 customdomain 도커 docker 멀티스테이지 multistage 비용 요금 pricing 요청당과금 cpu시간 url단축 urlshortener 단축주소 클릭통계 리다이렉트 redirect waituntil executioncontext webcrypto pbkdf2 bcrypt대체 express비교 expressvs 이식",
  log:"로깅 로그 log logging 로거 logger console console.log console.error stdout stderr 파일서술자 fd 동기쓰기 블로킹 이벤트루프 event loop util.inspect pino 피노 winston 윈스턴 bunyan 버니언 roarr debug consola tslog signale 라이브러리비교 채택 npm trends 다운로드 pino-http pino-pretty pino-roll nestjs-pino 트랜스포트 transport 워커스레드 worker thread sonic-boom 자식로거 child logger base level redact 레닥트 마스킹 민감정보 토큰 비밀번호 password authorization 쿠키 cookie 카드번호 JWT 유출 winston-daily-rotate-file logrotate 회전 rotation combine format errors stack json printf 구조적로깅 structured logging JSON 필드 field 검색 쿼리 ECS OpenTelemetry OTel semantic conventions 로그레벨 level fatal error warn info debug trace silent 샘플링 sampling 표본 필드사전 Express 익스프레스 Fastify 패스티파이 NestJS 네스트 Next.js 넥스트 morgan 모건 접근로그 access log 미들웨어 middleware server-only Edge runtime 런타임 AsyncLocalStorage ALS 비동기컨텍스트 요청ID reqId requestId x-request-id traceparent traceId spanId 상관관계 correlation mixin OpenTelemetry TypeScript 타입 리터럴유니온 판별유니온 초과속성검사 브랜드타입 Record any 타입안전 성능 p99 루프지연 event loop delay 백프레셔 backpressure 유실 drop sync 비동기 minLength flush SIGTERM 종료 graceful 브라우저 browser 링버퍼 breadcrumb 발자국 소스맵 sourcemap Script error crossorigin Sentry 센트리 RUM 비콘 beacon sendBeacon 클라이언트로그 log injection 로그위조 수집기 collector Vector 벡터 Fluent Bit 플루언트비트 Promtail Alloy Loki 로키 Elasticsearch OpenSearch ClickHouse Datadog CloudWatch 12-factor 이벤트스트림 라벨 label 카디널리티 매핑폭발 알림 alert 비율 SLO 비용 보존 retention",
  pf:"프론트실무 프런트엔드 frontend 실서비스 운영 트러블슈팅 troubleshooting 장애 성능 보안 신입 Core Web Vitals CWV LCP INP CLS TTFB FID web-vitals RUM p75 Lighthouse 번들 bundle 다이어트 visualizer 코드스플리팅 code splitting lazy dynamic import 트리셰이킹 tree-shaking size-limit API 계층 fetch 래퍼 AbortController 타임아웃 재시도 백오프 401 토큰 재발급 refresh 레이스 race condition 경쟁상태 중복제출 멱등 idempotency 낙관적업데이트 useOptimistic TanStack Query 리액트쿼리 staleTime gcTime invalidate 무효화 무한스크롤 페이지네이션 zod react-hook-form 폼검증 서버검증 XSS CSRF CSP DOMPurify HttpOnly 쿠키 localStorage SameSite Sentry 센트리 소스맵 sourcemap 에러바운더리 메모리누수 memory leak 힙스냅샷 heap snapshot detached MemLab 접근성 a11y aria axe 포커스 dialog 모달 대비 Intl 시간대 timezone UTC Temporal 통화 다국어 i18n 모노레포 monorepo pnpm workspace tsconfig paths references 환경변수 VITE_ NEXT_PUBLIC_ 코드리뷰 체크리스트 배포 프론트트러블슈팅 프론트엔드실무 프론트 실무",
  sq:"스택 stack 큐 queue 덱 deque 데크 디큐 우선순위큐 priority queue 힙 heap 이진힙 binary heap 원형버퍼 circular buffer ring buffer 링버퍼 shift unshift push pop at(-1) peek FIFO LIFO denque yocto-queue mnemonist tinyqueue datastructures-js p-limit p-queue fastq 동시성제한 concurrency 채널 channel async queue 비동기큐 배압 backpressure highWaterMark drain Streams ReadableStream AbortController AbortSignal 이벤트루프 event loop 마이크로태스크 microtask nextTick setImmediate Worker worker_threads MessageChannel MessagePort SharedArrayBuffer Atomics SPSC 생산자소비자 producer consumer poison pill 단조스택 monotonic stack 단조덱 sliding window 슬라이딩윈도우 BFS 0-1 BFS 다익스트라 dijkstra top-k undo redo toSorted toReversed toSpliced with elements kind HOLEY PACKED_SMI 레이트리미터 rate limiter 재시도 retry backoff 배치 batch 스텍 큐스택 덱큐",
  struct:"프로젝트 구조 프로젝트구조 폴더 구조 폴더구조 디렉터리 디렉토리 directory layout 레이아웃 project structure folder structure src 폴더 package.json tsconfig paths 경로 별칭 alias imports 필드 subpath imports project references tsc -b composite 종류별 기능별 by type by feature features 폴더 Feature-Sliced Design FSD 피처 슬라이스 app pages widgets entities shared 공개 API index.ts 배럴 barrel Vue 구조 views composables stores Pinia Nuxt Next.js App Router app 폴더 route group 라우트 그룹 비공개 폴더 _components server-only use client Express 구조 Hono 구조 NestJS 모듈 modules routes service repository 계층별 Electron 구조 main preload renderer shared Tauri src-tauri 모노레포 monorepo pnpm workspace workspace:* Turborepo turbo 캐시 apps packages 내부 패키지 라이브러리 exports 필드 ERR_PACKAGE_PATH_NOT_EXPORTED ESM CJS 이중 배포 dual package require(esm) tsup tsdown publint attw 테스트 위치 .test.ts e2e 폴더 vitest include playwright .env .env.example env-file 설정 파일 위치 eslint.config.js no-restricted-imports eslint-plugin-boundaries dependency-cruiser depcruise Steiger 구조 규칙 강제 순환 의존 프로잭트 구조 폴더구조 잡기",
  smooth:"웹성능 성능 최적화 버벅임 버벅거림 끊김 렉 랙 느림 느려요 프레임 프레임드랍 프레임드롭 frame drop jank fps 60fps 120hz 16.7ms 렌더링 rendering 레이아웃 layout reflow 리플로우 repaint 페인트 합성 composite transform opacity will-change contain 스래싱 thrashing 긴작업 long task LoAF long animation frames scheduler.yield setTimeout web worker 워커 passive 스크롤 scroll throttle 스로틀 debounce 디바운스 requestAnimationFrame rAF IntersectionObserver content-visibility 가상스크롤 virtual scroll 이미지 lazy AVIF WebP fetchpriority 코드분할 메모리 메모리누수 memory leak heap snapshot AbortController WeakMap LCP INP CLS web-vitals devtools performance 개발자도구",
};
const FIND_CHIPS = ["JWT 인증 만들기","이벤트 루프 순서","제네릭","유틸리티 타입",
                    "스트림으로 큰 파일","메모리 누수 잡기","NestJS 트랜잭션","FlatList 성능",
                    "Electron IPC","C++ 애드온 만들기","음성 채팅 구현","화면 공유",
                    "Docker 배포","Zod 검증","ESM 전환","타입 에러"];
const SEC_KW = {
  /* 하려는 일을 한글로 쳤을 때 걸리게 하는 보강 키워드 */
  j03:"this 바인딩 화살표함수 콜백 undefined bind call apply",
  j04:"클로저 스코프 렉시컬 호이스팅 var let 반복문 setTimeout 함정",
  j05:"프로토타입 상속 __proto__ 객체복사 얕은복사 깊은복사 structuredClone",
  j06:"배열메서드 map filter reduce find sort 정렬 중복제거 그룹핑 groupBy",
  j09:"esm commonjs import require 모듈전환 dual package __dirname top-level await",
  j10:"이벤트루프 실행순서 setTimeout promise 마이크로태스크 콜스택 논블로킹",
  j11:"promise async await 병렬 allSettled race 순차 에러",
  j12:"에러처리 try catch finally 커스텀에러 cause unhandledrejection",
  j14:"옵셔널체이닝 널병합 structuredClone at toSorted 최신문법 es2022 es2023",
  t04:"내로잉 타입좁히기 유니온 리터럴 판별유니온 discriminated in typeof",
  t06:"제네릭 타입파라미터 extends 제약 기본값 추론",
  t07:"partial required readonly pick omit record exclude extract returntype awaited",
  t09:"조건부타입 infer extends 재귀타입 분배",
  t11:"타입가드 is asserts unknown any never 단언 as 사용자정의",
  t14:"tsconfig strict target module moduleresolution paths 별칭 컴파일옵션",
  t16:"타입에러 2345 2322 2339 초과속성 인덱스시그니처 빨간줄",
  n03:"이벤트루프 페이즈 timers poll check nexttick setimmediate 블로킹",
  n05:"스트림 파이프 pipeline backpressure 백프레셔 큰파일 readable writable transform",
  n09:"워커스레드 worker_threads 클러스터 cluster cpu 멀티코어 병렬처리",
  n11:"동시실행제한 concurrency p-limit 배치처리 순차 병렬 rate",
  n12:"크래시 uncaughtexception unhandledrejection 프로세스종료 graceful 재시작",
  n13:"메모리 힙 성능 누수 gc heapdump 프로파일",
  n17:"deno 디노 bun 번 런타임비교 다른런타임 jsc 권한모델 allow-net 샌드박스 npm호환 마이그레이션 bun install bun test deno deploy hono 표준 fetch 서버리스 엣지",
  x03:"미들웨어 next 순서 커스텀미들웨어 에러미들웨어",
  x06:"에러핸들러 전역 asyncHandler 404 상태코드",
  x13:"실시간 sse eventsource 서버센트이벤트 websocket 알림 진행률 pubsub redis 스트리밍응답",
  x14:"리버스터널 터널 ngrok 대체 websocket 멀티플렉싱 에이전트 중계서버 사내망 프록시 재연결 백오프",
  x15:"대용량 스트리밍 range 206 부분응답 동영상 재개업로드 tus 프리사인 presigned s3 멀티파트 백프레셔",
  x16:"결제 웹훅 webhook 서명검증 hmac 멱등성 idempotency 중복결제 타이밍공격 재시도 폴링 pci",
  x10:"보안 helmet cors ratelimit csrf xss sql인젝션 취약점",
  s03:"모듈 di 의존성주입 provider inject forwardRef 순환참조 scope",
  s06:"dto 검증 class-validator classtransformer validationpipe whitelist",
  s08:"가드 jwt 인증 passport strategy 토큰 리프레시 roles 권한",
  s11:"typeorm prisma 엔티티 마이그레이션 repository 관계 eager lazy",
  s13:"캐시 cachemodule redis 큐 bullmq job worker 재시도 지연작업",
  r01:"동작원리 브릿지 bridge jsi turbomodule fabric newarchitecture hermes",
  r06:"flatlist flashlist 리스트성능 키 keyExtractor 무한스크롤 페이징",
  r11:"애니메이션 reanimated gesture worklet 60fps 스와이프",
  r12:"성능 리렌더 memo usecallback 이미지최적화 번들 startup 느림",
  r14:"빌드 eas 배포 스토어 심사 서명 프로비저닝 apk aab ipa 코드푸시",
  e01:"메인프로세스 렌더러 프로세스구조 chromium nodejs 아키텍처",
  e03:"ipc invoke handle send on 통신 양방향 브로드캐스트",
  e04:"보안 contextisolation nodeintegration preload contextbridge csp 원격코드",
  e12:"딥링크 프로토콜 커스텀스킴 단일인스턴스 secondinstance openurl 자동시작 트레이상주 파일연결 점프리스트",
  e13:"터미널 nodepty xterm pty conpty 콘솔 셸 자식프로세스 execfile 명령주입 빌드로그",
  e14:"확장 플러그인 extensionhost utilityprocess 매니페스트 activationevents 격리 샌드박스 vscode",
  e15:"창상태 복원 세션 위치기억 멀티모니터 getnormalbounds safestorage 키체인 핫엑싯",
  e16:"코드서명 서명 공증 notarize smartscreen gatekeeper ev인증서 azuretrustedsigning 채널 델타업데이트 blockmap 스테이징",
  e17:"오프라인 동기화 아웃박스 큐 낙관적ui 충돌해결 crdt lww 델타싱크 재연결 백오프 sqlite 로컬퍼스트",
  e18:"체크리스트 사내도구 배포전 점검 오탐 프록시",
  e10:"패키징 electron-builder nsis dmg 설치파일 서명 공증 배포",
  v01:"아키텍처 vscode discord 구조 멀티프로세스 확장호스트 격리 플러그인 설계",
  v02:"프로세스모델 utilityprocess worker_threads child_process 격리 서비스이름 하트비트 vm샌드박스",
  v03:"고성능ipc messageport messagechannelmain transferable sharedarraybuffer 링버퍼 직렬화비용 교차출처격리",
  v04:"c++ 애드온 napi node-addon-api binding.gyp asyncworker threadsafefunction 네이티브모듈 gyp",
  v05:"rust napi-rs cargo 크로스컴파일 타입자동생성 threadsafefunction 네이티브",
  v06:"ffi koffi dll 호출 wasm webassembly simd 이식성 선택기준",
  v07:"abi electron-rebuild prebuild asarunpack 재빌드 glibc msvc 런타임 로드실패",
  v08:"오디오 audioworklet 지연 latency 디바이스 devicechange 마이크권한 샘플레이트 글리치",
  v09:"음성채팅 음성 보이스 통화 webrtc sfu turn stun opus 지터버퍼 에코제거 aec 노이즈억제 vad getstats 손실률 discord 디스코드",
  v10:"시스템오디오 루프백 loopback wasapi screencapturekit 가상오디오 blackhole 게임소리",
  v11:"화면공유 desktopcapturer getdisplaymedia 녹화 mediarecorder 인코딩 contenthint 권한",
  v12:"osr 오프스크린 offscreen paint sharedtexture gpu텍스처 오버레이 게임오버레이 sendinputevent 합성 임베딩",
  v13:"gpu 그래픽 가속 chrome://gpu 하드웨어디코딩 webgpu webgl 드라이버 크래시 스위치 commandline",
  v14:"시작시간 부팅 startup 지연require 코드캐시 v8스냅샷 mksnapshot 프로파일링 최적화",
  v15:"보안강화 fuses runasnode asar무결성 integrity csp 권한핸들러 난독화 바이트코드",
  v16:"크래시 crashreporter minidump 심볼 render-process-gone 채널 점진배포 롤아웃 강제업데이트 지표",
  k01:"싱글스레드 논블로킹 트래픽 처리량 rps 오해 cpu바운드",
  k02:"병목 이벤트루프지연 lag 커넥션풀 측정 느림",
  k05:"분산락 redlock 재고 선착순 동시성 경쟁조건 racecondition",
  k06:"멱등성 중복요청 idempotency key 재시도 중복결제",
  k07:"큐 bullmq kafka 비동기처리 워커 재시도 dlq 지연",
  k08:"서킷브레이커 타임아웃 재시도 백오프 지터 폴백 장애전파 opossum",
  k11:"수평확장 무상태 세션 스티키 sticky 파일업로드 s3 pm2",
  k12:"관측 모니터링 opentelemetry 추적 traceid pino 구조화로그 메트릭",
  k14:"도커 dockerfile 멀티스테이지 쿠버네티스 헬스체크 graceful shutdown pm2 무중단",
  o01:"npm pnpm yarn 패키지매니저 lock 설치속도 workspace",
  o05:"테스트 vitest jest mock 커버리지 단위테스트 스냅샷",
  o07:"zod 검증 스키마 런타임 파싱 타입추론 폼검증 환경변수검증",
  o09:"로깅 pino winston json로그 환경변수 dotenv 설정검증",
  o13:"도구찾기 라이브러리추천 뭘써야하지 색인",
  o14:"테스트심화 속성기반테스트 propertybased pbt fast-check 반례 shrinking 뮤테이션테스트 mutation stryker 변이 커버리지거짓말 계약테스트 contract pact broker 소비자 제공자 스냅샷 snapshot 인라인스냅샷 테스트피라미드 무엇을테스트 testcontainers",
  d01:"v8 엔진 파싱 ignition turbofan jit 바이트코드 최적화",
  d02:"히든클래스 인라인캐시 최적화해제 deopt 모노모픽 성능",
  d04:"메모리누수 힙스냅샷 리스너 클로저 캐시 detached devtools",
  d05:"마이크로태스크 큐 nexttick 우선순위 실행순서 심화",
  d07:"abortcontroller 취소 signal 세마포어 동시성제어 타임아웃",
  d08:"proxy reflect 메타프로그래밍 트랩 get set 프록시",
  d13:"보안 프로토타입오염 공급망 supplychain npm audit 악성패키지 postinstall",
  d15:"아키텍처 계층 헥사고날 클린 ddd 의존성역전 폴더구조",
  d16:"webassembly wasm 네이티브애드온 napi-rs rust node-gyp wasi 고속화",
  d17:"스트림 백프레셔 highwatermark pipeline drain webstreams 대용량 csv 메모리",
  d18:"번들 트리셰이킹 sideeffects 코드스플리팅 동적import 청크 lodash moment 번들크기",
  s17:"cqrs 명령 조회 분리 이벤트소싱 동적모듈 configurablemodule cls asynclocalstorage 요청스코프",
  st01:"브라우저 콘솔 devtools f12 repl snippets node bun deno 런타임 비교 lts current 버전선택 24 26 eol engines 실행환경 무엇을깔까 시작",
  st02:"윈도우 windows msi 설치마법사 addtopath 네이티브모듈도구 winget 설치경로 programfiles appdata roaming npm corepack 확인 nodev npmv 업그레이드 삭제 재설치",
  st03:"fnm nvm nvmwindows volta asdf 버전관리자 버전전환 nvmrc nodeversion usoncd 셸훅 profile zshrc 전역설치 packagemanager 프로젝트별버전",
  st04:"macos 맥 homebrew brew nodepkg linux ubuntu debian apt nodesource snap wsl wsl2 sudo eacces prefix npmglobal chown 도커 dockerfile setupnode github actions alpine",
  st05:"path 환경변수 sysdmcpl 사용자변수 시스템변수 whereexe which typea getcommand powershell 실행정책 executionpolicy remotesigned ps1차단 npx막힘 zshrc bashrc zprofile processenv envfile dotenv gitignore",
  st06:"npm pnpm yarn berry bun 패키지매니저 corepack enable packagemanager packagejson scripts dependencies devdependencies lockfile packagelock pnpmlock 캐릿 틸드 semver 유령의존성 phantom npmci frozenlockfile npmrc 레지스트리 미러 프록시 캐시 store prune workspace 모노레포",
  st07:"typescript 타입스크립트 tsc tsx tsnode tsconfig strict target module moduleresolution nodenext bundler noemit typecheck typesnode 타입스트리핑 stripTypes erasableSyntaxOnly enum 확장자 esm paths 별칭 sourcemap skiplibcheck",
  st08:"vscode 브이에스코드 확장 extensions eslint prettier errorlens pathintellisense volar 세팅 settingsjson formatonsave codeactionsonsave workspace tsdk 워크스페이스버전 restarttsserver launchjson 디버깅 중단점 breakpoint inspectbrk editorconfig autocrlf",
  st09:"eslint 9 flatconfig eslintconfigjs typescripteslint recommendedtypechecked nofloatingpromises prettier prettierrc eslintconfigprettier biome 바이옴 린트 포맷 husky 허스키 lintstaged precommit commitlint ci verify",
  st10:"vite 비트 바이트 createvite vuets reactts 개발서버 devserver hmr 핫리로드 preview build proxy cors host 5173 포트 devtools network elements application tailwind 테일윈드 importmetaenv viteprefix 환경변수",
  st11:"nodegyp gyperr 네이티브모듈 nativemodule sharp bettersqlite3 bcrypt canvas nodesass prebuilt 바이너리 buildtools vsbuildtools windowsbuildtools 폐기 python3 buildessential xcodeselect alpine musl slim onlyBuiltDependencies approvebuilds",
  st12:"오류 에러 트러블슈팅 notrecognized commandnotfound eacces eperm eresolve legacypeerdeps gyperr eaddrinuse 포트점유 netstat lsof taskkill selfsignedcertinchain nodeextracacerts strictssl 프록시 cannotfindmodule errmodulenotfound typemodule 한글경로 공백경로 nodemodules삭제 npmdoctor 재설치 체크리스트",
  f01:"csr spa seo 검색노출 첫화면 ssg ssr isr ppr 렌더링전략 비교 선택흐름도 astro reactrouter7 remix vite createnextapp pagesrouter 마이그레이션 getserversideprops",
  f02:"approuter app폴더 page layout template loading error notfound route default 라우트그룹 group 동적세그먼트 catchall slug 병렬라우트 slot 인터셉트 모달 params await link userouter navigation",
  f03:"rsc 서버컴포넌트 클라이언트컴포넌트 useclient 경계 번들 직렬화 props 함수전달금지 children 슬롯 serveronly clientonly provider hydration window dynamic ssrfalse queryclient 전역변수",
  f04:"fetch await 캐시 nostore forcecache revalidate tags revalidatetag revalidatepath unstable_cache usecache 요청메모이제이션 reactcache 데이터캐시 라우트캐시 라우터캐시 워터폴 promiseall next15 로그",
  f05:"serveraction useserver formaction useactionstate useformstatus useoptimistic usetransition zod 검증 에러반환 redirect try catch bind csrf 권한 인가 보안 revalidate 낙관적업데이트",
  f06:"generatestaticparams dynamicparams revalidate dynamic forcedynamic forcestatic cookies headers connection suspense loading 스트리밍 ppr cachecomponents 빌드출력표 static dynamic 기호 스켈레톤 cls",
  f07:"routehandler route.ts get post request response nextresponse 웹훅 webhook 서명검증 stripe csv 스트림 미들웨어 middleware matcher redirect rewrite next 엣지 edge cors ratelimit upstash sitemap robots proxy",
  f08:"authjs nextauth v5 로그인 세션 jwt database strategy providers github credentials callbacks authorized signin signout middleware 보호 role 권한 clerk supabase betterauth authsecret bcrypt",
  f09:"prisma drizzle orm schema 마이그레이션 migrate deploy studio 커넥션풀 connectionlimit pgbouncer supavisor directurl neon serverless 드라이버 어댑터 n+1 include reactcache 트랜잭션 무중단 스키마변경",
  f10:"tailwind tailwind4 theme oklch shadcn radix cssmodules clsx twmerge nextfont localfont 한글폰트 서브셋 nextimage sizes priority fill placeholder avif webp remotepatterns sharp 다크모드 nextthemes cssinjs",
  f11:"성능 번들분석 bundleanalyzer analyze dynamicimport 코드분할 generatemetadata metadatabase canonical sitemap robots opengraph imageresponse nextog jsonld 구조화데이터 lcp inp cls corewebvitals lighthouse webvitals rum",
  f12:"배포 vercel 도커 docker dockerfile standalone multistage nginx 리버스프록시 proxybuffering xforwardedproto 환경변수 nextpublic buildarg zod env 검증 cachehandler isr공유 빌드캐시 githubactions instrumentation 헬스체크 pino sentry",
  f13:"실전 프로젝트 블로그 관리자 admin crud 폴더구조 features drizzle schema queries actions zod 폼 postform isr revalidatetag generatestaticparams generatemetadata authjs 미들웨어 docker 배포 체크리스트 로드맵",
  g01:"웹표준 request response 이식성 노드전용 nodehttp 런타임지형도 컨테이너 아이솔레이트 콜드스타드 콜드스타트 서버리스 요청당과금 인스턴스과금 선택흐름도 workers vercel denodeploy 비용모델",
  g02:"설치 createhono 첫서버 creq cjson ctext chtml 파라미터 param query parsebody 라우팅 route basepath 라우터분리 어댑터 nodeserver denoserve bunserve appfetch express대조 대응표 return404",
  g03:"미들웨어 양파 awaitnext appuse 등록순서 경로범위 내장미들웨어 logger cors securehealders securehearders bearerauth jwt cache etag requestid cset cget bindings variables 제네릭 createmiddleware httpexception onerror notfound 전역변수금지 지연로딩",
  g04:"zod 검증 zvalidator creqvalid hook 에러형태 masssignment massassignment rpc hc appType 체이닝 inferrequesttype inferresponsetype url 모노레포 타입공유 openapi openapihono createroute scalar securityschemes trpc비교 추론속도",
  g05:"bun 설치 bunrun buninstall buntest bunbuild bunhot compile 단일실행파일 javascriptcore bunserve bunfile bunwrite bunsqlite bunpassword bunshell bunenv worker bunsql 노드호환 nodeapi 네이티브애드온 apm 관측미지원 도입순서 autocannon setupbun",
  g06:"deno deno2 설치 권한 allownet allowread allowwrite allowenv denywrite 샌드박스 denojson imports tasks npm지정자 jsr denoinstall denoadd fmt lint check test bench doc coverage compile denokv atomic sum enqueue listenqueue denoserve servestatic 비교표",
  g07:"cloudflare workers wrangler wranglerjsonc compatibilitydate nodejscompat wranglerdev remote deploy tail secretput 아이솔레이트 v8 컨테이너비교 콜드스타트 바인딩 kv d1 r2 durableobjects queues service cenv waituntil executioncontext scheduled crontrigger wranglertypes vitestpoolworkers miniflare",
  g08:"cpu시간 실행시간상한 메모리128mb 파일시스템없음 r2 사전서명url 정적자산 커넥션풀 toomanyconnections httpdriver hyperdrive pgbouncer supavisor rdsproxy smartplacement 데이터지역성 지역분산 읽기복제본 번들크기 서브리퀘스트 지연로딩",
  g09:"drizzle drizzlekit schema relations infer 마이그레이션 generate migrate studio d1 batch neon neonhttp turso libsql supabase prisma accelerate driveradapter 대화형트랜잭션없음 조건부업데이트 낙관적잠금 cacheapi kv 캐시무효화 selectstar n+1 앞뒤호환",
  g10:"readablestream transformstream 스트리밍 streamsse writesse onabort sse eventsource lasteventid llm 토큰 중계 pipethrough 브라우저reader websocket upgradewebsocket bunserve denoupgrade durableobjects websocketpair hibernation acceptwebsocket 역압 backpressure abortsignal notransform r2스트리밍",
  g11:"apprequest testclient vitest buntest denotest supertest비교 cloudflaretest env self vitestpoolworkers miniflare 구조화로그 json console cfray colo country wranglertail workerslogs 샘플링 logpush tailworker opentelemetry otel traceparent sentry toucan waituntil onerror servertiming",
  g12:"deploy wranglerdeploy versionsupload versionsdeploy rollback deployments 환경분리 env staging routes customdomain 인증서 deployctl denodeploy vercel handle 도커 dockerfile 멀티스테이지 ovenbun distroless healthcheck 시크릿 secret devvars gitignore rotation githubactions 요금 요청당 cpu시간 egress 체크리스트",
  g13:"url단축 urlshortener 클릭통계 리다이렉트 302 폴더구조 wranglerjsonc drizzle schema links events jwt honojwt webcrypto pbkdf2 zvalidator 체이닝 apptype hc kv캐시 waituntil batch 집계 groupby cron 테스트 self env 배포 비교표 콜드스타트 응답시간",
  lg01:"console console.log console.warn console.error console.debug stdout stderr 파일서술자 fd 1 2 리다이렉트 2>&1 동기 synchronous 블로킹 이벤트루프 event loop 파이프 pipe TTY util.inspect 지연평가 객체참조 스냅샷 breadcrumb 발자국 검색 grep 일회성 CLI 사용자출력 기준",
  lg02:"비교 라이브러리 pino 피노 winston 윈스턴 bunyan roarr debug consola tslog signale 히트맵 JSON계열 콘솔계열 채택 npm trends 다운로드수 유지보수 Fastify 기본 pino-http nestjs-pino DEBUG 환경변수 pino-pretty 결정표 신규채택 멈춘프로젝트",
  lg03:"pino logger.info 인자순서 객체먼저 메시지 문자열조립 JSON.stringify 사전컴파일 level base redact child 자식로거 문맥 고정필드 transport 트랜스포트 pino-pretty 개발 운영 워커스레드 worker sonic-boom isLevelEnabled 지연평가 expensive err 키 스택 serializers sync flush AsyncLocalStorage",
  lg04:"winston format combine errors stack json printf timestamp 순서 transports Console File Http 목적지 레벨 npm levels error warn info http verbose debug silly 반대 pino 비교 child 자식로거 winston-daily-rotate-file 회전 logrotate 컨테이너 원격트랜스포트 마이그레이션 얇은인터페이스 병행",
  lg05:"구조적로깅 structured logging JSON 필드 field 검색 필터 문장 메시지 고정문구 ECS @elastic/ecs-pino-format OpenTelemetry semantic conventions time @timestamp level log.level msg message trace.id 일관성 매핑폭발 mapping explosion 필드사전 dictionary 코드로관리 레벨설계 fatal error warn info debug trace 샘플링 sampled 단위 durationMs sizeBytes",
  lg06:"Express 익스프레스 Fastify 패스티파이 NestJS 네스트 Next.js 넥스트 pino-http nestjs-pino morgan 모건 접근로그 미들웨어 middleware 요청진입 요청스코프 응답완료 onResponse hook logger:true bufferLogs Logger 중복로그 server-only Edge runtime Node runtime 클라이언트컴포넌트 worker_threads 형식맞추기 console",
  lg07:"AsyncLocalStorage ALS 비동기컨텍스트 async_hooks run getStore 요청ID reqId requestId 전파 propagation mixin child 콜백 서버시작 문맥유실 x-request-id traceparent W3C OpenTelemetry trace.getActiveSpan traceId spanId 상관관계 correlation 오류코드 사용자노출 지연측정 응답완료 한곳",
  lg08:"TypeScript 타입 리터럴유니온 literal union 판별유니온 discriminated union 초과속성검사 excess property check 인터페이스 interface Record any 브랜드타입 branded type 오타 필수필드 컴파일오류 런타임 as 타입주장 unknown 제네릭 로그스키마 이벤트이름 event",
  lg09:"성능 performance 이벤트루프 event loop 루프지연 delay p99 동기 sync 비동기 async 블로킹 파이프 stdout 파일 sonic-boom minLength 버퍼 백프레셔 backpressure 유실 drop mode=non-blocking flush SIGTERM kill -9 종료 graceful shutdown 감사로그 결제 best-effort LOG_LEVEL silent 벤치마크 측정",
  lg10:"민감정보 PII redact 마스킹 masking 토큰 token 비밀번호 password authorization Bearer 쿠키 cookie 세션 카드번호 주민번호 JWT eyJ 유출 leak 통째로넘기기 req res err.config headers process.env sql params 쿼리스트링 originalUrl 정규식 성능 수집기 Vector Fluent Bit 무효화 rotate 사고대응 절차 Slack",
  lg11:"브라우저 browser 클라이언트 client 링버퍼 ring buffer breadcrumb 발자국 비콘 beacon sendBeacon fetch keepalive 엔드포인트 /api/client-logs 신뢰하지않는입력 로그위조 log injection 크기제한 rate limit 소스맵 sourcemap Script error crossorigin CORS release 버전 Sentry RUM OpenTelemetry 브라우저 tracePropagationTargets sentry-trace 세션리플레이 마스킹 개인정보",
  lg12:"수집기 collector 에이전트 agent Vector 벡터 Fluent Bit 플루언트비트 Promtail Alloy Fluentd 저장소 Loki 로키 LogQL Elasticsearch OpenSearch ClickHouse Datadog CloudWatch 12-factor 이벤트스트림 stdout 파이프 라벨 label 인덱스 카디널리티 매핑폭발 OpenTelemetry OTLP pino-opentelemetry-transport trace_id Tempo 알림 alert 비율 SLO 소음 비용 볼륨 GB 보존 retention 샘플링",
  pf01:"Core Web Vitals CWV LCP INP CLS TTFB FID 대체 web-vitals attribution sendBeacon visibilitychange RUM 필드 랩 Lighthouse CrUX p75 백분위 fetchpriority preload lazy scheduler.yield 긴작업 long task useDeferredValue aspect-ratio font-display 레이아웃밀림",
  pf02:"번들 bundle 다이어트 rollup-plugin-visualizer source-map-explorer treemap 트리맵 코드스플리팅 React.lazy Suspense dynamic import 동적임포트 prefetch tree-shaking 트리셰이킹 sideEffects 배럴 barrel lodash-es es-toolkit moment dayjs size-limit 예산 dedupe",
  pf03:"API 계층 fetch 래퍼 http 클라이언트 ApiError 에러정규화 AbortController AbortSignal.timeout AbortSignal.any 타임아웃 재시도 retry 백오프 지터 backoff jitter Retry-After 401 토큰재발급 refresh 큐 single flight res.ok Failed to fetch",
  pf04:"레이스 race condition 경쟁상태 자동완성 응답순서 abort AbortController ignore 깃발 cleanup 정리함수 StrictMode 언마운트 setState 중복제출 double submit useActionState Idempotency-Key 멱등 낙관적업데이트 useOptimistic onMutate 롤백 cancelQueries",
  pf05:"TanStack Query 리액트쿼리 서버상태 staleTime gcTime cacheTime refetchOnWindowFocus invalidateQueries setQueryData 키공장 query key factory keepPreviousData placeholderData prefetchQuery useInfiniteQuery 커서 cursor maxPages 재시도",
  pf06:"폼 form 검증 validation zod Zod4 스키마공유 react-hook-form zodResolver safeParse flattenError fieldErrors 422 409 setError root.server onTouched aria-invalid aria-describedby 에러메시지 UX 임시저장 beforeunload",
  pf07:"보안 security XSS dangerouslySetInnerHTML DOMPurify javascript URL 스킴 safeUrl 열린리다이렉트 open redirect 토큰저장 localStorage HttpOnly Secure SameSite 쿠키 CSRF 더블서브밋 CSP Content-Security-Policy Report-Only nonce strict-dynamic Trusted Types 보안헤더",
  pf08:"에러모니터링 Sentry 센트리 init release environment 소스맵 sourcemap hidden sentryVitePlugin 에러바운더리 ErrorBoundary reactErrorHandler onUncaughtError onCaughtError replay breadcrumbs ignoreErrors beforeSend Script error crossorigin 알림 우선순위 사분면",
  pf09:"메모리누수 memory leak 힙스냅샷 heap snapshot Comparison Delta Retainers retained size Detached DOM 떨어진DOM 이벤트리스너 removeEventListener AbortController signal setInterval clearInterval ResizeObserver disconnect WeakMap LRU 클로저 MemLab Performance monitor",
  pf10:"접근성 accessibility a11y 키보드 포커스 focus-visible dialog showModal inert 포커스트랩 포커스복귀 aria aria-label aria-expanded aria-live aria-current WCAG 2.2 대비 contrast 4.5:1 axe @axe-core/playwright eslint-plugin-jsx-a11y 스크린리더 NVDA VoiceOver",
  pf11:"Intl DateTimeFormat NumberFormat RelativeTimeFormat PluralRules ListFormat Collator Segmenter 시간대 timezone UTC ISO 8601 서머타임 DST toISOString 날짜문자열 Temporal PlainDate Instant 폴리필 통화 currency KRW JPY 금액 다국어 i18n react-i18next FormatJS",
  pf12:"모노레포 monorepo pnpm workspace workspace:* catalog filter tsconfig extends paths 별칭 alias vite-tsconfig-paths project references composite tsc -b 환경변수 env VITE_ NEXT_PUBLIC_ import.meta.env ImportMetaEnv 런타임설정 config.json 비밀유출",
  pf13:"코드리뷰 code review 체크리스트 checklist PR 나쁜예 좋은예 stale closure 함수형업데이트 key index 0 렌더 비밀키 publishable key 배포전 점검 롤백 rollback 배포후모니터링 리뷰코멘트",
  sq01:"지도 선택 결정 권장 레거시 표준 없음 Deque Queue PriorityQueue denque p-limit BullMQ 분산큐 무엇을쓸까",
  sq02:"stack push pop peek at(-1) LIFO 빈스택 undefined Stack래퍼 tryPop 재귀 명시적스택 TCO RangeError spread",
  sq03:"queue FIFO shift O(n) 벤치마크 측정 left-trim 인덱스포인터 두스택큐 two stack queue 분할상환 poll offer",
  sq04:"deque 원형버퍼 circular ring buffer head tail mask 2의거듭제곱 grow 재배치 pushFront popBack denque mnemonist ArrayDeque 메모리누수",
  sq05:"priority queue heap 이진힙 최소힙 최대힙 comparator 다중키 stable 안정성 top-k 다익스트라 dijkstra lazy deletion decrease-key tinyqueue",
  sq06:"worker_threads Worker MessageChannel MessagePort postMessage transfer SharedArrayBuffer Atomics wait notify SPSC 링버퍼 poison pill 경쟁상태 race await",
  sq07:"event loop 이벤트루프 microtask nextTick setImmediate p-limit createLimit channel 채널 for await AbortController backpressure 배압 highWaterMark drain pipeline ReadableStream",
  sq08:"괄호검사 monotonic stack 단조스택 next greater BFS 슬라이딩윈도우 sliding window max 0-1 BFS undo redo useReducer toSorted toReversed with 불변",
  sq09:"elements kind PACKED_SMI HOLEY DebugPrint 숨은클래스 hidden class TypedArray Int32Array 메모리 바이트 포인터압축 연결리스트 linked list 캐시지역성 GC",
  sq10:"실수 함정 sort 사전순 comparator length=0 splice 순회중수정 for of push forEach RangeError Maximum call stack 공유참조",
  sq11:"비교 Java ArrayDeque Python deque heapq C# Queue PriorityQueue Channel C++ std::deque Rust VecDeque BinaryHeap Go container/heap Kotlin",
  sq12:"실무 링버퍼 recent N 레이트리미터 rate limit sliding window 재시도 retry exponential backoff DLQ 배치 batch flush 동시성제한 allSettled",
  ps01:"package.json tsconfig src 폴더 ESM type module paths 별칭 imports 필드 ERR_MODULE_NOT_FOUND project references tsc -b TS6305 규모 진화 신호",
  ps02:"React 폴더 구조 종류별 기능별 features shared Feature-Sliced Design FSD app pages widgets features entities shared 세그먼트 ui model api 공개 API index.ts 배럴",
  ps03:"Vue 폴더 구조 views components composables stores Pinia router modules 기능별 Nuxt app 디렉터리 자동 import create-vue",
  ps04:"Next.js App Router app 폴더 src/app route group 라우트 그룹 비공개 폴더 _components colocation features server-only use client use server 경계",
  ps05:"Node 백엔드 구조 Express Hono app.route NestJS 모듈 exports imports forwardRef 순환 의존 routes service repository 계층별 기능별 modules",
  ps06:"Electron 구조 electron-vite main preload renderer shared IPC 채널 contextBridge exposeInMainWorld 보안 경계 Tauri src-tauri capabilities",
  ps07:"모노레포 monorepo pnpm workspace pnpm-workspace.yaml workspace:* Turborepo turbo.json 캐시 apps packages ui schema eslint-config tsconfig 내부 패키지 pnpm pack",
  ps08:"라이브러리 npm 패키지 exports 필드 ERR_PACKAGE_PATH_NOT_EXPORTED types 조건 files sideEffects ESM 전용 CJS 이중 배포 dual package hazard require(esm) tsup tsdown publint attw",
  ps09:"테스트 위치 colocation test.ts spec.ts e2e 폴더 vitest include playwright testDir 설정 파일 eslint.config.js prettier .env .env.example env-file gitignore",
  ps10:"요약 권장 구조 결정 no-restricted-imports eslint-plugin-boundaries Nx enforce-module-boundaries dependency-cruiser depcruise no-circular Steiger FSD 린터 구조 규칙 강제",
  sm01:"버벅임 끊김 프레임 frame drop jank fps 60hz 120hz 16.7ms 8.3ms 주사율 플립북 렉",
  sm02:"데모 fps 측정 메인스레드 main thread 막기 left transform 애니메이션 animate 합성스레드 compositor 공 슬라이더",
  sm03:"렌더링 파이프라인 스타일 레이아웃 페인트 합성 reflow repaint composite contain will-change paint flashing layer 레이어",
  sm04:"devtools performance 개발자도구 녹화 긴작업 long task 50ms bottom-up self time LoAF long animation frames flame chart cpu throttling",
  sm05:"레이아웃 스래싱 thrashing forced reflow 강제 offsetWidth getBoundingClientRect ResizeObserver 읽기 쓰기 배치 느린 반복문",
  sm06:"긴작업 쪼개기 scheduler.yield yieldToMain setTimeout requestIdleCallback web worker 워커 postMessage transferable 멀티스레드 청크",
  sm07:"스크롤 scroll 입력 passive throttle 스로틀 debounce 디바운스 requestAnimationFrame rAF IntersectionObserver content-visibility contain-intrinsic-size touchmove wheel",
  sm08:"가상스크롤 virtual scroll virtualization windowing 대량 목록 리스트 표 5만줄 tanstack virtual dom 노드수 aria-rowcount",
  sm09:"이미지 image width height lazy loading AVIF WebP srcset sizes fetchpriority 폰트 글꼴 font-display unicode-range 코드분할 dynamic import 번들",
  sm10:"메모리 누수 memory leak heap snapshot 스냅샷 detached dom 분리된 리스너 타이머 setInterval 캐시 AbortController WeakMap retainers GC revokeObjectURL",
  sm11:"LCP INP CLS core web vitals 2.5초 200ms 0.1 web-vitals 측정 performance.measure RUM CrUX pagespeed p75 실사용자",
  sm12:"점검표 체크리스트 증상 해결 느려요 끊겨요 밀려요 ai 질문 프롬프트 챗gpt 클로드 물어보기 디버깅 순서",
};
let FIDX = null;

/* 인덱스는 검색을 처음 열 때 한 번만 만든다 (초기 로딩 비용 0) */
function findIndex(){
  if (FIDX) return FIDX;
  FIDX = [];
  $$(".navset").forEach(ns => {
    const tab = ns.dataset.nav;
    const kw  = ((TAB_KW[tab] || "") + " " + (TAB_LABEL[tab] || "")).toLowerCase();
    $$('a[href^="#"]', ns).forEach(a => {
      const id  = a.getAttribute("href").slice(1);
      const num = a.querySelector("em")?.textContent.trim() || "";
      const title = a.textContent.replace(num, "").trim();
      const sec = document.getElementById(id);
      // 섹션의 '제목급' 텍스트만 색인한다 (본문 전체를 들고 있지 않기 위해)
      const sub = sec
        ? $$("h3.sub, h4.mini, .sec-head .lead", sec).map(h => h.textContent).join(" ").slice(0, 600)
        : "";
      const skw = (SEC_KW[id] || "").toLowerCase();
      FIDX.push({ tab, id, num, title,
                  t:   title.toLowerCase(),
                  sub: sub.toLowerCase(),
                  kw, skw,
                  hay: (title + " " + sub + " " + kw + " " + skw).toLowerCase() });
    });
  });
  return FIDX;
}
const fEsc = t => t.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
/* '엑셀'이 pandas 키워드에는 낱말로, auto 키워드에는 '엑셀자동화' 안에만 있을 때
   낱말 쪽을 우선하기 위한 검사 */
const fWord = (hay, t) => (" " + hay + " ").includes(" " + t + " ");
/* 검색어에 형광펜. 자리는 '원문'에서 찾고 이스케이프는 마지막에 한다.
   이스케이프한 뒤에 찾으면 사람 눈에 안 보이는 글자에 걸린다 —
   '&' 는 '&amp;' 가 되어 amp 로 검색하면 엔티티 한가운데가 잘리고,
   mark 로 검색하면 앞서 넣은 <mark> 태그 자체를 쪼개 화면이 깨졌다. */
function fMark(text, toks){
  const low = text.toLowerCase();
  const hits = [];
  toks.forEach(t => {
    if (!t) return;
    const i = low.indexOf(t);
    if (i >= 0) hits.push([i, i + t.length]);
  });
  if (!hits.length) return fEsc(text);

  hits.sort((a, b) => a[0] - b[0]);          // 겹치는 구간은 하나로 합친다
  const span = [];
  for (const h of hits){
    const last = span[span.length - 1];
    if (last && h[0] <= last[1]) last[1] = Math.max(last[1], h[1]);
    else span.push(h);
  }

  let out = "", at = 0;
  for (const [s, e] of span){
    out += fEsc(text.slice(at, s)) + "<mark>" + fEsc(text.slice(s, e)) + "</mark>";
    at = e;
  }
  return out + fEsc(text.slice(at));
}
function findRun(){
  const q   = $("#findInput").value.trim().toLowerCase();
  const box = $("#findRes"), chips = $("#findChips");
  if (!q){ chips.style.display = ""; box.innerHTML = ""; return; }
  chips.style.display = "none";
  const toks = q.split(/\s+/).filter(Boolean);
  const hit = [];
  for (const it of findIndex()){
    let sc = 0, ok = true;
    for (const t of toks){
      if (!it.hay.includes(t)) { ok = false; break; }
      if (it.t.includes(t))         sc += 10;  // 섹션 제목에 있으면 최우선
      else if (fWord(it.skw, t))    sc += 9;   // 섹션 전용 키워드
      else if (fWord(it.kw, t))     sc += 6;   // 탭 키워드에 '낱말 단위'로 있으면
      else if (it.sub.includes(t))  sc += 4;   // 소제목에 있으면
      else                          sc += 1;   // 그 외(부분 일치)
    }
    if (ok) hit.push({ it, sc });
  }
  hit.sort((a, b) => b.sc - a.sc || a.it.tab.localeCompare(b.it.tab));
  if (!hit.length){
    box.innerHTML = `<div class="fnone">찾는 내용이 없습니다.<br>
      <b>다른 낱말로</b> 검색해 보세요 — 예: 인증, 캐시, 타입, 배포, 테스트</div>`;
    return;
  }
  box.innerHTML = hit.slice(0, 40).map((h, i) =>
    `<div class="fitem${i ? "" : " sel"}" data-tab="${h.it.tab}" data-id="${h.it.id}">
       <span class="tg">${fEsc(TAB_LABEL[h.it.tab] || h.it.tab)}</span>
       <span class="tt">${fMark(h.it.title, toks)}
         <small>${h.it.num ? h.it.num + " · " : ""}${fEsc(TAB_LABEL[h.it.tab] || "")} 탭</small></span>
       <span class="go">↵</span>
     </div>`).join("");
}
function findGo(el){
  if (!el) return;
  const tab = el.dataset.tab, id = el.dataset.id;
  findClose();
  if (tab !== currentTab) switchTab(tab);
  setTimeout(() => goSec(id), 30);
}
function findMove(d){
  const items = $$("#findRes .fitem");
  if (!items.length) return;
  let i = items.findIndex(e => e.classList.contains("sel"));
  i = Math.max(0, Math.min(items.length - 1, (i < 0 ? 0 : i) + d));
  items.forEach(e => e.classList.remove("sel"));
  items[i].classList.add("sel");
  items[i].scrollIntoView({ block:"nearest" });
}
function findOpen(preset){
  const ov = $("#find");
  ov.classList.add("on");
  document.body.style.overflow = "hidden";
  const inp = $("#findInput");
  inp.value = preset || "";
  findRun();
  setTimeout(() => inp.focus(), 30);
}
function findClose(){
  $("#find").classList.remove("on");
  document.body.style.overflow = "";
}
(function findInit(){
  const ov = document.createElement("div");
  ov.id = "find";
  ov.innerHTML = `<div class="fsheet">
      <div class="fbar"><span class="ic">🔍</span>
        <input id="findInput" type="search" autocomplete="off" spellcheck="false"
               placeholder="찾고 싶은 것을 한글로 — 예: 데스크탑 프로그램, 엑셀, 자동화">
        <span class="x" onclick="findClose()" title="닫기">✕</span></div>
      <div id="findChips"><b>이런 걸 찾고 계신가요?</b><div class="row">${
        FIND_CHIPS.map(c => `<button type="button" data-q="${c}">${c}</button>`).join("")
      }</div></div>
      <div id="findRes"></div>
    </div>`;
  ov.addEventListener("click", e => {
    if (e.target === ov) { findClose(); return; }
    const chip = e.target.closest("#findChips button");
    if (chip){ $("#findInput").value = chip.dataset.q; findRun(); $("#findInput").focus(); return; }
    const item = e.target.closest(".fitem");
    if (item) findGo(item);
  });
  document.body.appendChild(ov);
  ov.querySelector("#findInput").addEventListener("input", findRun);
  ov.querySelector("#findInput").addEventListener("keydown", e => {
    if (e.key === "ArrowDown"){ e.preventDefault(); findMove(1); }
    else if (e.key === "ArrowUp"){ e.preventDefault(); findMove(-1); }
    else if (e.key === "Enter"){ e.preventDefault(); findGo($("#findRes .fitem.sel")); }
  });
})();
document.addEventListener("keydown", e => {
  const tag = e.target.tagName;
  const typing = tag === "INPUT" || tag === "TEXTAREA";
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k"){
    e.preventDefault(); findOpen(); return;
  }
  if (e.key === "/" && !typing && !e.ctrlKey && !e.metaKey && !e.altKey){
    e.preventDefault(); findOpen(); return;
  }
  if (e.key === "Escape" && $("#find")?.classList.contains("on")) findClose();
});

/* --- 목차 모달 (≤1080px 헤더 목차 버튼 전용 · PC는 사이드바가 목차) --- */
(function tocInit(){
  const ov = document.createElement("div");
  ov.id = "toc";
  ov.innerHTML = `<div class="sheet"><div class="grab"></div>
    <div class="thead"><b id="tocTitle">목차</b>
      <span class="x" onclick="tocClose()" title="닫기">✕</span></div>
    <div id="tocBody"></div></div>`;
  ov.addEventListener("click", e => { if (e.target === ov) tocClose(); });
  document.body.appendChild(ov);
})();
function tocOpen(){
  const nav = $(`.navset[data-nav="${currentTab}"]`);
  if (!nav) return;
  let html = "";
  [...nav.children].forEach(el => {
    if (el.classList.contains("grp")) html += `<h4>${el.textContent}</h4>`;
    else if (el.tagName === "A")
      html += `<a href="${el.getAttribute("href")}">${el.innerHTML}</a>`;
  });
  $("#tocBody").innerHTML = html;
  const t = $("#tocTitle");
  if (t) t.textContent = (TAB_LABEL[currentTab] || "") + " · 목차";
  $("#toc").classList.add("on");
  document.body.style.overflow = "hidden";
}
function tocClose(){
  $("#toc").classList.remove("on");
  document.body.style.overflow = "";
}
document.addEventListener("click", e => {
  if (e.target.closest("#toc a")) tocClose();     // 이동 후 시트 닫기
});
document.addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  if ($("#toc")?.classList.contains("on")) tocClose();
  if ($("#opt")?.classList.contains("on")) optClose();
  if ($("#tabbar")?.classList.contains("open")) tabDrop(false);
});

/* --- 화면 밖 마이크로 시각화는 애니메이션을 멈춘다 (CPU·배터리) --- */
let zzIO = null;
function pauseOffscreenViz(root){
  if (!("IntersectionObserver" in window)) return;
  if (!zzIO){
    zzIO = new IntersectionObserver(es => {
      es.forEach(e => e.target.classList.toggle("zz", !e.isIntersecting));
    }, { rootMargin:"250px 0px" });
  }
  $$(".mv", root || document).forEach(mv => {
    if (mv.dataset.zz) return;
    mv.dataset.zz = "1";
    mv.classList.add("zz");        // 관찰 결과가 오기 전까지는 멈춘 상태로 시작
    zzIO.observe(mv);
  });
}

/* --- 브라우저 탭이 가려지면 데모 재생을 멈춘다 (배터리·CPU 절약) --- */
document.addEventListener("visibilitychange", () => {
  if (document.hidden && typeof AV !== "undefined") AV.stopAll();
});

/* --- 탭바 실제 높이를 CSS 변수로 (줄바꿈 시 sticky/anchor 오프셋 자동 보정) --- */
(function tabH(){
  const tb = $(".tabbar");
  if (!tb) return;
  const set = () => document.documentElement.style
    .setProperty("--tabh", tb.offsetHeight + "px");
  set();
  if (window.ResizeObserver) new ResizeObserver(set).observe(tb);
  window.addEventListener("resize", set);
})();

/* --- 가로 스크롤 가능한 표에 힌트 배지 (첫 스크롤 시 제거) --- */
/* 가로로 넘치는 표에 '밀어서 보세요' 표시를 붙인다.
   예전에는 요소마다 rAF 를 따로 걸어 두고 그 안에서 재고 고치기를 반복했다.
   표가 80개면 콜백도 80개, 강제 레이아웃도 80번이었다.
   한 프레임에 모아서 재고, 그다음에 모아서 고친다. */
function markScrollables(root){
  const list = $$(".tw, .scw, .diag", root || document).filter(tw => {
    if (tw.dataset.sc) return false;
    tw.dataset.sc = "1";
    return true;
  });
  if (!list.length) return;
  requestAnimationFrame(() => {
    const over = list.filter(tw => tw.scrollWidth > tw.clientWidth + 8);   // ① 읽기만
    for (const tw of over){                                               // ② 쓰기만
      tw.classList.add("scrollable");
      tw.addEventListener("scroll",
        () => tw.classList.remove("scrollable"), { once:true, passive:true });
    }
  });
}

/* --- 섹션 앵커 이동 (content-visibility 보정) ---------------------------
   section.sec 는 화면 밖일 때 렌더를 건너뛰므로(contain-intrinsic-size 900px),
   브라우저 기본 앵커 점프는 실제 위치보다 수천 px 어긋난다.
   → 한 번 뛴 뒤 실제 좌표를 다시 재서 안정될 때까지 보정한다. */
function secTop(){
  const v = getComputedStyle(document.documentElement).scrollPaddingTop;
  const n = parseFloat(v);
  return isNaN(n) ? 84 : n;
}
/* 화면에 걸린 .rv 를 즉시 드러낸다.
   화면 밖의 것들은 IntersectionObserver 가 스크롤하며 알아서 처리하므로
   여기서는 '지금 눈에 보이는 것'만 서둘러 드러내면 된다.

   ★ 두 가지를 지킨다 —
   ① 재는 것과 고치는 것을 섞지 않는다.
      번갈아 하면 고칠 때마다 레이아웃이 무효화되어 다음 측정이 또 레이아웃을
      강제한다(layout thrashing).
   ② 문서 아래쪽이 연달아 나오면 그만 잰다.
      탭을 막 열었을 때는 맨 위에 있으므로 화면에 드는 것은 몇 개뿐인데,
      예전에는 그 몇 개를 찾겠다고 탭 안의 수십~수백 개를 전부 쟀다.
      실측으로 이 함수 한 번이 35ms 였고, 얻는 것은 한 개였다.
      (앞의 일부만 재는 것으로 0.3ms 가 됐다 — 놓친 것은 관찰기가 곧 처리한다) */
function revealIn(){
  const list = $$(".pane.on .rv:not(.in)");
  if (!list.length) return;
  const h = innerHeight;

  const box = [];
  let below = 0;
  for (let i = 0; i < list.length; i++){                    // ① 읽기만
    const r = list[i].getBoundingClientRect();
    box.push(r);
    if (r.top <= h + 80) below = 0;
    else if (++below > 12) break;                           // 화면 아래가 계속 → 그만
  }
  for (let i = 0; i < box.length; i++){                     // ② 쓰기만
    const r = box[i];
    if (r.top < h + 80 && r.bottom > -80) list[i].classList.add("in");
  }
}
let goSecRun = 0;                    // 연속 클릭 시 이전 보정 루프를 무효화
function goSec(id){
  const el = document.getElementById(id);
  if (!el) return;
  /* ★ 숨어 있는 탭 안의 섹션이면 그 탭부터 연다.
     .pane 은 display:none 이라 열기 전에는 좌표가 0 으로 나온다.
     그래서 탭을 안 열고 스크롤하면 맨 위로 튀고 끝났다 —
     공유받은 링크(#s09)로 들어오거나 뒤로 가기를 누를 때가 그랬다. */
  const pane = el.closest(".pane");
  if (pane && !pane.classList.contains("on") && typeof switchTab === "function")
    switchTab(pane.id.replace(/^pane-/, ""));
  const my = ++goSecRun;
  const html = document.documentElement;
  const pad = secTop();
  /* ★ html{scroll-behavior:smooth} 를 잠시 끈다.
     ScrollToOptions 의 behavior:"auto" 는 "CSS 값을 따른다"는 뜻이라
     smooth 가 걸린 상태에선 매 프레임 애니메이션이 재시작돼 제자리에 머문다. */
  html.style.scrollBehavior = "auto";

  /* 사용자가 직접 스크롤하면 보정을 멈춘다 — 끝까지 붙잡고 있으면 휠이 먹지 않는다 */
  const INPUT = ["wheel", "touchstart", "keydown", "mousedown"];
  const quit = () => { if (my === goSecRun){ goSecRun++; done(); } };
  const unhook = () => INPUT.forEach(t => removeEventListener(t, quit, true));
  INPUT.forEach(t => addEventListener(t, quit, {capture:true, passive:true}));

  let ended = false;
  const done = () => {
    if (ended) return;
    ended = true;
    unhook();
    html.style.scrollBehavior = "";     // 스타일시트의 smooth 로 복귀
    /* 누른 목차를 직접 켠다. 스크롤 스파이는 '띠에 새로 들어온' 섹션만 켜므로
       보정 도중 이전 섹션이 먼저 켜지면 그대로 남거나,
       문서 끝의 짧은 섹션은 띠까지 올라오지 못해 앞 섹션이 켜진 채로 남았다. */
    document.querySelectorAll('nav.side a[href^="#"]').forEach(a =>
      a.classList.toggle("on", a.getAttribute("href") === "#" + id));
    revealIn();
  };
  /* ★ 한두 프레임 제자리라고 끝내지 않는다.
     section.sec 는 content-visibility:auto 라 처음 보는 섹션은 900px 자리만 차지하다가,
     화면 근처로 오면 한두 프레임 '뒤에' 실제 높이로 렌더된다.
     바로 위 섹션이 늦게 커지면 목표가 1~3천 px 아래로 밀려,
     예전(2프레임 안정 = 끝)에는 앞 섹션 한가운데에 멈추고 목차도 앞 섹션이 켜졌다.
     (처음 여는 탭에서 무작위로 누르면 3번 중 1번꼴로 재현됐다)
     → 10프레임 연속 제자리일 때만 끝낸다. 문서 끝이라 더 못 내려가는 자리는 max 로 자른다. */
  let n = 0, calm = 0;
  const fix = () => {
    if (my !== goSecRun){ unhook(); return; }    // 더 최신 요청이 들어옴 → 중단
    const max = html.scrollHeight - innerHeight;
    const y = Math.max(0, Math.min(max,
      Math.round(el.getBoundingClientRect().top + window.scrollY - pad)));
    if (Math.abs(y - Math.round(window.scrollY)) < 2){
      if (++calm >= 10){ done(); return; }
    } else {
      calm = 0;
      window.scrollTo(0, y);
    }
    if (++n > 150){ done(); return; }            // 약 2.5초 — 계속 흔들리면 포기
    requestAnimationFrame(fix);
  };
  fix();
  setTimeout(() => { if (my === goSecRun) done(); }, 3000);   // rAF 가 멈춘 경우의 안전핀
}
document.addEventListener("click", e => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  const id = a.getAttribute("href").slice(1);
  if (!id || !document.getElementById(id)) return;
  e.preventDefault();
  try { history.replaceState(null, "", "#" + id); } catch(err){}
  setTimeout(() => goSec(id), 0);          // 목차 시트가 먼저 닫히도록 한 틱 양보
});
/* 주소창의 #조각. 한글 앵커가 %ED.. 로 들어오므로 되돌려 읽는다
   (망가진 시퀀스면 원문 그대로 쓴다 — 던지게 두면 이동 자체가 죽는다) */
function hashId(){
  const raw = location.hash.slice(1);
  try { return decodeURIComponent(raw); } catch(e){ return raw; }
}
window.addEventListener("hashchange", () => {
  const id = hashId();
  if (id && document.getElementById(id)) goSec(id);
});
/* 첫 진입 때의 #조각 — 공유받은 링크를 그 섹션까지 열어 준다.
   탭 복원(99-init)보다 뒤여야 해시가 이기므로 마지막 스크립트까지 기다린다. */
(function openHash(){
  const go = () => { const id = hashId(); if (id && document.getElementById(id)) goSec(id); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go, {once:true});
  else go();
})();

/* --- 맨 위로 버튼 (모바일) --- */
(function topBtn(){
  const b = document.createElement("div");
  b.className = "topbtn"; b.textContent = "↑"; b.title = "맨 위로";
  b.onclick = () => window.scrollTo({ top:0, behavior:"smooth" });
  document.body.appendChild(b);
  let ticking2 = false;
  window.addEventListener("scroll", () => {
    if (ticking2) return;
    ticking2 = true;
    requestAnimationFrame(() => {
      b.classList.toggle("show", window.scrollY > innerHeight * 1.5);
      ticking2 = false;
    });
  }, { passive:true });
})();

/* --- 코드 블록 텍스트 교체 후 재하이라이트 --- */
function setCode(sel, text){
  const el = $(sel + " code");
  el.dataset.hl = "";
  el.textContent = text;
  highlight(el.parentElement);
}

/* ============================================================
   2. 스크롤 · 리빌 · 진행바
   ============================================================ */
(function scrollFx(){
  const bar = $("#progress > i");
  const secs = $$("section.sec, header.hero");
  const links = $$("nav.side a");

  /* rAF 스로틀 + scaleX: 스크롤 이벤트마다 레이아웃을 건드리지 않음 */
  let ticking = false;
  const paint = () => {
    const h = document.documentElement;
    const max = h.scrollHeight - h.clientHeight;
    const p = max > 0 ? h.scrollTop / max : 0;
    bar.style.transform = "scaleX(" + Math.min(1, Math.max(0, p)) + ")";
    ticking = false;
  };
  const onScroll = () => { if (!ticking){ ticking = true; requestAnimationFrame(paint); } };
  window.addEventListener("scroll", onScroll, {passive:true});
  paint();

  // 리빌
  const rv = new IntersectionObserver(es => {
    es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); rv.unobserve(e.target); } });
  }, {threshold:.12, rootMargin:"0px 0px -40px 0px"});
  $$(".rv").forEach(e => rv.observe(e));

  // 스크롤 스파이
  const spy = new IntersectionObserver(es => {
    es.forEach(e => {
      if (!e.isIntersecting) return;
      const id = e.target.id;
      links.forEach(a => a.classList.toggle("on", a.getAttribute("href") === "#" + id));
      /* 주소도 지금 섹션으로 맞춘다 — 주소창을 복사해 보내면
         받는 쪽이 그 탭 그 자리에서 시작한다.
         이미 돌고 있는 관찰기에 얹은 것이라 스크롤 비용은 늘지 않는다.
         replaceState 라 뒤로 가기 기록도 쌓이지 않는다. */
      if ("#" + id !== location.hash){
        try { history.replaceState(null, "", "#" + id); } catch(err){}
      }
    });
  }, {rootMargin:"-25% 0px -65% 0px"});
  secs.forEach(s => { if (s.id) spy.observe(s); });
})();

