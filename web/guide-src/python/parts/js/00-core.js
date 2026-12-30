/* ============================================================
   0. 공통 유틸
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

/* --- 파이썬 문법 하이라이터 --- */
const PY_KW = /\b(import|from|as|def|return|for|in|if|elif|else|not|and|or|None|True|False|lambda|with|class|while|try|except|pass|is)\b/;
/* root를 받아 '보이는 탭'만 처리 — 초기 로딩 비용을 1/7로 */
function highlight(root){
  $$("pre.code code", root || document).forEach(el => {
    if (el.dataset.hl) return;
    el.dataset.hl = "1";
    let s = el.textContent
      .replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
    const RE = new RegExp(
      "(#[^\\n]*)"                          + "|" +   // 1 주석
      "('[^'\\n]*'|\"[^\"\\n]*\")"          + "|" +   // 2 문자열
      PY_KW.source                          + "|" +   // 3 키워드
      "\\b(pd|np|plt|df|df1|df2|d)\\b"      + "|" +   // 4 모듈/변수
      "\\.([a-zA-Z_]\\w*)(?=\\()"           + "|" +   // 5 메서드
      "\\b(\\d[\\d_]*\\.?\\d*)\\b",                   // 6 숫자
      "g");
    s = s.replace(RE, (m, com, str, kw, mod, fn, num) => {
      if (com) return `<span class="t-com">${com}</span>`;
      if (str) return `<span class="t-str">${str}</span>`;
      if (kw)  return `<span class="t-kw">${kw}</span>`;
      if (mod) return `<span class="t-mod">${mod}</span>`;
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
   "데스크탑 프로그램" → PySide6,  "엑셀 자동화" → Pandas·GUI 자동화
   ============================================================ */
const TAB_KW = {
  python:"파이썬 python 기본 기초 입문 문법 변수 자료형 타입 문자열 리스트 딕셔너리 튜플 세트 배열 반복문 for while 조건문 if 함수 def 클래스 객체 상속 모듈 임포트 import 예외 에러 파일 읽기 쓰기 제너레이터 데코레이터 컴프리헨션 정규식 regex 타입힌트 자바 java 슬라이싱 정렬 sort 람다 lambda 복사 참조",
  uv:"uv 환경 가상환경 venv 설치 세팅 셋업 패키지 라이브러리 의존성 버전 파이썬설치 pip 관리 pyproject toml lock 잠금 초기화 프로젝트 마이그레이션 uvx 실행 requirements",
  pandas:"판다스 pandas 데이터 분석 엑셀 excel csv 표 테이블 데이터프레임 dataframe 시리즈 집계 그룹 groupby 병합 merge 조인 join 피벗 pivot 정렬 결측치 nan 통계 시계열 날짜 필터 조회 컬럼 행 인덱스 통합 리포트 보고서",
  numpy:"넘파이 numpy 배열 array 행렬 매트릭스 벡터 수치 계산 연산 브로드캐스팅 축 axis shape 차원 슬라이싱 선형대수 난수 랜덤 통계 성능 벡터화",
  img:"이미지 사진 그림 img image 썸네일 리사이즈 크기조절 크롭 자르기 회전 워터마크 로고 필터 흑백 화질 포맷 변환 pillow pil opencv 픽셀 색상 rgb 합성 압축 일괄처리 배치",
  auto:"자동화 매크로 반복작업 업무자동화 클릭 마우스 키보드 입력 화면 스크래핑 크롤링 크롤러 웹 브라우저 셀레니움 selenium 스케줄 예약 rpa 엑셀자동화 화면인식 좌표 단축키 창제어",
  qt:"gui 데스크탑 데스크톱 프로그램 앱 어플 애플리케이션 소프트웨어 윈도우 창 화면 버튼 위젯 입력창 폼 다이얼로그 팝업 메뉴 툴바 레이아웃 인터페이스 ui ux 디자인 pyside pyside6 pyqt qt exe 실행파일 배포 설치파일 프로그램만들기 화면개발 클라이언트",
  toolbox:"도구 도구상자 툴 라이브러리 추천 실전 로그 로깅 설정 config json 요청 requests api http 스케줄러 테스트 유틸 패턴 파일처리 압축 zip 암호화 환경변수 cli",
  algo:"알고리즘 코딩테스트 코테 문제풀이 정렬 탐색 이분탐색 이진탐색 완전탐색 dp 동적계획법 그래프 bfs dfs 재귀 스택 큐 힙 해시 시간복잡도 빅오 자료구조 그리디 백트래킹 투포인터",
  db:"데이터베이스 db sql 쿼리 select 조회 join 조인 인덱스 index 트랜잭션 락 잠금 격리수준 데드락 mysql postgresql oracle 정규화 성능 튜닝 스키마 테이블 orm 무결성",
  web:"웹 web http https 서버 백엔드 api rest restful 요청 응답 request response 메서드 get post put patch delete 상태코드 200 201 400 401 403 404 409 422 500 헤더 header 쿠키 cookie 쿼리스트링 querystring 바디 body json content-type url 주소 도메인 dns 포트 라우팅 routing 엔드포인트 fastapi uvicorn 파이단틱 pydantic 검증 validation 스키마 문서 swagger openapi docs 인증 authentication 인가 authorization 로그인 login 로그아웃 회원가입 세션 session jwt 토큰 token bearer 리프레시 refresh 비밀번호 password 해시 hash bcrypt argon2 salt 솔트 oauth cors 크로스오리진 preflight 동일출처 samesite csrf xss 보안 security ssl tls 인증서 django 장고 flask 플라스크 웹프레임워크 서버만들기 api서버 백엔드입문",
  test:"테스트 test testing pytest 파이테스트 단위테스트 유닛테스트 unit 통합테스트 integration e2e assert 어서트 검증 fixture 픽스처 conftest scope parametrize 파라미터화 매개변수화 raises 예외테스트 approx 근사 경계값 mock 목 모킹 patch monkeypatch 몽키패치 magicmock 가짜 스텁 stub respx responses 시간고정 time-machine testclient 에이피아이테스트 httpx asgi pytest-asyncio 비동기테스트 db테스트 롤백 rollback 트랜잭션 testcontainers 커버리지 coverage pytest-cov 회귀 regression 리팩터링 ci 지속적통합 github actions 워크플로 자동화 pre-commit xdist 병렬 aaa given when then tdd 플레이키 flaky 안티패턴 좋은테스트",
  deep:"전문가 초고급 고급 심화 내부동작 cpython 바이트코드 dis 인터프리터 객체모델 pyobject 참조카운팅 refcount 메모리 gc 가비지컬렉션 순환참조 weakref 누수 leak tracemalloc memray objgraph slots 디스크립터 descriptor property 메타클래스 metaclass 데코레이터 functools wraps 제너레이터 코루틴 yield asyncio 이벤트루프 취소 cancel taskgroup contextvars gil free-threading 멀티프로세싱 c확장 cython numba rust pyo3 maturin 타입 protocol typevar generic overload paramspec typeddict mypy pyright 함수형 불변 frozen dataclass 디자인패턴 어댑터 리포지토리 보안 pickle 역직렬화 공급망 supply chain bandit pip-audit 아키텍처 계층 헥사고날 ddd 의존성역전",
  scale:"대규모 트래픽 서버 백엔드 웹 api fastapi 비동기 async await asyncio gil 멀티프로세싱 프로세스 스레드 동시성 uvicorn gunicorn asgi wsgi django flask sqlalchemy 커넥션풀 캐시 redis 레디스 분산락 멱등 중복결제 celery 셀러리 큐 워커 배치 airflow 스케줄 대용량 polars duckdb parquet 배포 도커 docker 쿠버네티스 k8s 무중단 관측 모니터링 로깅 structlog 프로메테우스 prometheus 부하테스트 locust py-spy 프로파일링 성능 최적화 p99 rps 병목 확장",
  ml:"머신러닝 machine learning ml 인공지능 ai 모델 학습 예측 분류 회귀 지도학습 비지도학습 sklearn scikit-learn 사이킷런 랜덤포레스트 random forest 부스팅 xgboost lightgbm 결정트리 로지스틱 svm knn kmeans 군집 클러스터링 pca 이상탐지 과적합 교차검증 하이퍼파라미터 튜닝 gridsearch optuna 정확도 정밀도 재현율 f1 auc 혼동행렬 피처 feature 전처리 스케일링 인코딩 데이터누수 shap 중요도 파이프라인 pipeline joblib 서빙",
  dl:"딥러닝 deep learning dl 신경망 뉴럴넷 neural network 파이토치 pytorch torch 텐서 tensor gpu cuda 뉴런 층 레이어 활성화 relu 역전파 backpropagation 경사하강 gradient 옵티마이저 adam adamw 학습률 손실함수 loss 에포크 배치 cnn 합성곱 convolution 이미지분류 rnn lstm 시계열 어텐션 attention 트랜스포머 transformer 전이학습 미세조정 finetuning 파인튜닝 허깅페이스 huggingface transformers 드롭아웃 정규화 batchnorm mnist onnx 양자화 임베딩",
  llm:"llm 대규모언어모델 생성형 ai gpt chatgpt 클로드 claude anthropic openai gemini api 챗봇 프롬프트 prompt 프롬프트엔지니어링 토큰 token 컨텍스트 context 스트리밍 streaming sse 구조화출력 json pydantic tool use 툴 함수호출 function calling 에이전트 agent mcp 임베딩 embedding 벡터 vector 유사도 rag 검색증강 벡터db 챗 요약 번역 추출 분류 환각 hallucination 파인튜닝 lora 올라마 ollama 로컬llm 양자화 평가 eval 비용 캐시 프롬프트캐시 인젝션 보안",
  setup:"설치 세팅 셋업 setup install 파이썬설치 python설치 python.org 다운로드 download 인스톨 installer 마법사 wizard AddToPATH PATH 패스 환경변수 environment variable 시스템변수 사용자변수 where which py런처 pylauncher py-0p PY_PYTHON 버전 version 3.14 3.13 3.12 여러버전 멀티버전 가상환경 venv virtualenv activate deactivate 액티베이트 pip 핍 pipinstall requirements requirements.txt wheel 휠 sdist 소스빌드 conda anaconda miniconda miniforge pyenv uv winget homebrew brew apt dnf deadsnakes wsl macOS 맥 리눅스 linux ubuntu fedora windows 윈도우 윈도우즈 vscode 브이에스코드 pycharm 파이참 jupyter 주피터 cursor 커서 인터프리터 interpreter selectinterpreter settings.json launch.json 디버그 debug ruff mypy pyright pytest precommit pre-commit pyproject pyproject.toml 코드품질 lint 린트 포맷 format numpy pandas matplotlib scikit-learn sklearn pytorch torch cuda nvidia-smi gpu 딥러닝 pyinstaller nuitka exe 실행파일 docker 도커 slim systemd 서버배포 에러 오류 트러블슈팅 troubleshooting notrecognized 내부또는외부명령 MicrosoftStore 스토어 실행정책 ExecutionPolicy RemoteSigned SSL 인증서 certificate 프록시 proxy 사내미러 nexus VisualC++ buildtools ModuleNotFoundError ensurepip externally-managed cp949 한글경로 32비트 64비트 ARM64",
  log:"로깅 로그 log logging 로거 logger getLogger __name__ print 프린트 Logger Handler Formatter Filter LogRecord 핸들러 포매터 필터 레벨 loglevel DEBUG INFO WARNING ERROR CRITICAL NOTSET 디버그 setLevel isEnabledFor basicConfig dictConfig fileConfig 딕트컨피그 disable_existing_loggers propagate 전파 NullHandler 로그두번 중복로그 로그안나옴 logging_tree structlog 스트럭트로그 loguru 로구루 picologging python-json-logger jsonlogger JSON 구조적로깅 structured 키값 extra bind contextvars 컨텍스트 request_id 요청id X-Request-Id 미들웨어 LoggerAdapter RotatingFileHandler TimedRotatingFileHandler 로테이션 rotation logrotate 파일로그 디스크 stdout 컨테이너 도커 쿠버네티스 12factor QueueHandler QueueListener 큐 비동기 성능 lazy f-string G004 ruff py-spy Django Flask FastAPI uvicorn gunicorn werkzeug 액세스로그 민감정보 개인정보 마스킹 masking SecretStr repr 유출 Sentry 센트리 OpenTelemetry OTel OTLP Fluent Bit fluentbit Vector Loki OpenSearch 수집기 exception exc_info stack_info 트레이스백 traceback excepthook threading.excepthook asyncio caplog pytest logging.shutdown atexit 종료",
  prod:"실무 프로젝트 운영 production prod 프로덕션 서비스 배치 회사 첫출근 투입 src레이아웃 src layout 패키지구조 프로젝트구조 순환import circular import import-linter __init__ pydantic-settings BaseSettings 설정 환경변수 .env 비밀 시크릿 SecretStr secrets mypy pyright 타입힌트 strict Protocol TypedDict NewType 제네릭 reveal_type ruff pre-commit 프리커밋 GitHub Actions CI 깃헙액션 품질자동화 예외설계 도메인예외 raise from 예외체이닝 재시도 retryable asyncio 이벤트루프 블로킹 TaskGroup timeout Semaphore to_thread 취소 CancelledError httpx 타임아웃 tenacity 백오프 지터 jitter 커넥션풀 멱등키 Idempotency-Key 배치 스케줄 크론 cron CronJob 체크포인트 청크 advisory lock 분산락 중복실행 하트비트 py-spy memray tracemalloc cProfile snakeviz 플레임그래프 메모리누수 프로파일링 Docker 도커 멀티스테이지 multi-stage non-root 헬스체크 healthcheck readiness liveness gunicorn uvicorn 워커수 우아한종료 SIGTERM pydantic v2 TypeAdapter validate_json dataclass attrs msgspec 코드리뷰 체크리스트 가변기본인자 늦은바인딩 Decimal 운영체크리스트 배포 롤백 카나리 런북 runbook 알람 Prometheus 지표 RED 장애대응 온콜",
  sq:"스택 큐 덱 stack queue deque 데크 덱큐 collections.deque deque maxlen popleft appendleft rotate list append pop pop(0) insert(0) 분할상환 amortized heapq 힙 우선순위큐 priority queue heappush heappop heapify nlargest nsmallest merge heappush_max 최대힙 최소힙 queue.Queue LifoQueue PriorityQueue SimpleQueue task_done join shutdown ShutDown asyncio.Queue QueueShutDown TaskGroup multiprocessing.Queue Manager JoinableQueue 생산자 소비자 producer consumer 배압 backpressure poison pill sentinel 스레드안전 thread safe free-threaded 단조스택 단조덱 슬라이딩윈도우 BFS 0-1 BFS undo redo 레이트리미터 rate limiter 재시도 retry 데드레터 스케줄러 명시적스택 재귀 setrecursionlimit 스텍 큐우 데큐 dequeue enqueue LIFO FIFO ArrayDeque",
  struct:"프로젝트 구조 project structure layout 폴더 구조 디렉터리 디렉토리 directory src 레이아웃 src layout flat layout 평평한 레이아웃 pyproject.toml 패키지 모듈 __init__.py __main__.py __all__ py.typed project.scripts gui-scripts 진입점 entry point 라이브러리 CLI FastAPI routers services repositories schemas models core Depends 계층 기능별 feature folder Django startproject startapp settings base dev prod services.py selectors.py 데이터 ML cookiecutter-data-science ccds data/raw notebooks 재현성 seed PySide6 resources PyInstaller Nuitka pydantic-settings .env .env.example 설정 conftest.py tests 미러링 marker 모노레포 monorepo uv workspace 워크스페이스 packages apps 순환 import circular import import-linter ruff TID252 INP001 pylint cyclic-import 아키텍처 규모 진화 프로젝트구조 프로잭트 구조 폴더구조 패키지구조 스트럭처",
  adv:"중급 고급 중고급 advanced intermediate 파이썬다운 pythonic 관용구 idiom 언패킹 unpacking 별표 star 바다코끼리 walrus := match case 패턴매칭 structural pattern matching 컴프리헨션 comprehension itertools chain islice pairwise batched groupby accumulate product combinations permutations zip strict enumerate 이터레이터 iterator iterable __iter__ __next__ StopIteration 제너레이터 generator yield yield from send 파이프라인 스코프 scope LEGB nonlocal global 클로저 closure 늦은바인딩 late binding UnboundLocalError 데코레이터 decorator wraps functools 인자데코레이터 클래스데코레이터 컨텍스트매니저 context manager with __enter__ __exit__ contextmanager ExitStack suppress closing nullcontext 던더 dunder 매직메서드 magic method __repr__ __str__ __eq__ __hash__ __lt__ total_ordering NotImplemented 연산자오버로딩 __add__ __radd__ __iadd__ __len__ __getitem__ __contains__ __call__ __bool__ property setter classmethod staticmethod __slots__ 상속 super MRO 다중상속 믹스인 mixin dataclass field default_factory frozen slots kw_only __post_init__ replace asdict NamedTuple Enum StrEnum IntFlag auto ABC abstractmethod __init_subclass__ 플러그인 registry __getattr__ 디스크립터 descriptor __set_name__ 예외계층 raise from add_note ExceptionGroup except* TaskGroup cache lru_cache cached_property partial Placeholder reduce singledispatch itemgetter attrgetter methodcaller cmp_to_key 동시성 concurrency 스레드 thread ThreadPoolExecutor ProcessPoolExecutor asyncio GIL contextvars 성능 timeit 함정 pitfall 버그 ruff bugbear",
  types:"타입 타입힌트 type hint typing annotation 어노테이션 정적타입 static typing mypy pyright pylance ty pyrefly 검사기 type checker strict 점진적 gradual int str list[int] dict[str,int] tuple Optional Union X | None None 처리 collections.abc Iterable Sequence Mapping Collection Iterator Generator 좁히기 narrowing isinstance TypeIs TypeGuard assert_never cast Literal Final ClassVar final Annotated Callable ParamSpec Concatenate 콜백 데코레이터타입 제네릭 generic TypeVar [T] bound 제약 기본값 Self 변성 variance 공변 covariant 반공변 contravariant 불변 invariant Protocol 구조적타이핑 structural runtime_checkable ABC TypedDict NotRequired Required ReadOnly Unpack kwargs NamedTuple overload NewType Any object Never NoReturn override deprecated LiteralString TYPE_CHECKING 순환import 지연평가 PEP 649 annotationlib from __future__ import annotations get_type_hints get_origin get_args reveal_type type: ignore 에러메시지 pydantic TypeAdapter FastAPI TypeScript Java Kotlin 비교",
};
const FIND_CHIPS = ["데스크탑 프로그램","엑셀","자동화","이미지 리사이즈","가상환경",
                    "리스트 정렬","클래스","SQL 조인","코딩테스트","정규식",
                    "FastAPI 비동기","GIL","Celery 큐","대용량 처리","부하 테스트",
                    "머신러닝","랜덤포레스트","PyTorch","RAG 챗봇","프롬프트"];
const SEC_KW = {
  u09:"uv 워크스페이스 모노레포 락파일 uvlock locked ci 캐시 도커 멀티스테이지 재현성",
  i11:"이미지 배치 대량처리 썸네일 webp exif 회전 프로세스풀 멀티프로세싱 libvips 디컴프레션폭탄",
  i12:"ocr 문자인식 tesseract 영수증 명함 스캔 전처리 이진화 기울기보정 그림자제거 신뢰도",
  a11:"무인실행 스케줄러 작업스케줄러 실패알림 스크린샷 재시도 상태초기화 로깅 매크로운영",
  a12:"playwright 웹자동화 브라우저자동화 셀레니움대체 headless 다운로드 엑셀보고서 openpyxl",
  x11:"testcontainers 통합테스트 진짜db 롤백픽스처 계약테스트 respx 목 freezegun 시간고정",
  x12:"플레이키 flaky 랜덤순서 pytestrandomly xdist 병렬 재시도 reruns 커버리지 ci속도 마커",
  w01:"웹동작 요청응답 클라이언트 서버 dns 도메인 ip 포트 tcp tls keep-alive 무상태 stateless 브라우저 개발자도구 network",
  w02:"http메서드 get post put patch delete 멱등성 idempotent 상태코드 200 201 204 301 400 401 403 404 409 422 429 500 502 503 인증실패 권한없음",
  w03:"헤더 header 쿼리스트링 querystring 바디 body content-type json form-data urlencoded 파일업로드 curl url인코딩 authorization accept 쿠키",
  w04:"rest restful api설계 url규칙 자원 명사 복수형 버전 v1 페이징 안티패턴 에러응답 에러코드 응답형식",
  w05:"첫서버 fastapi 설치 uv init uvicorn 실행 hello world docs swagger 포트 8000 0.0.0.0 폴더구조 프로젝트구조",
  w06:"라우팅 경로파라미터 쿼리파라미터 바디 pydantic 모델 annotated query path body 검증 apirouter 파일업로드 폼 헤더 field_validator",
  w07:"응답모델 response_model 상태코드 httpexception 전역예외 exception_handler 검증실패 422 에러포맷 도메인예외 204",
  w08:"세션 session 쿠키 cookie jwt 토큰 httponly secure samesite 비교 선택 무상태 로그아웃 블랙리스트 인증방식",
  w09:"비밀번호 password 해시 hash bcrypt argon2 argon2id scrypt pbkdf2 salt 솔트 평문저장 sha256 금지 pwdlib 타이밍공격 로그인시도제한",
  w10:"jwt 발급 검증 리프레시 refresh 회전 rotation pyjwt access_token bearer oauth2passwordbearer depends 현재사용자 권한 admin 로그아웃 쿠키",
  w11:"cors 크로스오리진 동일출처 preflight options origin allow_origins https tls 인증서 letsencrypt sql인젝션 xss csrf 보안헤더 hsts 시크릿 env",
  w12:"django 장고 flask 플라스크 fastapi 비교 선택기준 orm 관리자 admin drf 최소앱 streamlit gradio 프레임워크선택",
  w13:"websocket 웹소켓 실시간 채팅 알림 sse eventsource server sent events 브로드캐스트 connectionmanager 하트비트 ping 재접속 인증 토큰 close broadcaster redis pubsub 워커 sse-starlette 폴링 양방향",
  x01:"테스트왜 회귀 regression 리팩터링 자신감 수동확인 테스트피라미드 단위 통합 e2e 문서",
  x02:"pytest 설치 실행 assert 파일규칙 test_ 네이밍 -k -x --lf 마커 marker skip xfail pyproject 설정 modulenotfound",
  x03:"fixture 픽스처 conftest yield 정리 teardown scope session function autouse tmp_path monkeypatch caplog capsys 의존",
  x04:"parametrize 매개변수화 케이스 표 id pytest.param 조합 상태전이 반복제거",
  x05:"pytest.raises 예외테스트 match 경계값 boundary 빈리스트 approx 부동소수점 오차 decimal warns",
  x06:"mock 모킹 patch magicmock side_effect assert_called monkeypatch setenv setattr 시간고정 time-machine 랜덤 respx responses 외부api 의존성주입",
  x07:"fastapi테스트 testclient httpx asgitransport dependency_overrides 인증테스트 토큰 lifespan pytest-asyncio 비동기 api통합테스트",
  x08:"db테스트 트랜잭션 롤백 savepoint sqlalchemy 테스트db docker-compose postgres tmpfs testcontainers 팩토리 시드데이터 격리",
  x09:"커버리지 coverage pytest-cov cov-fail-under htmlcov ci github actions 워크플로 setup-uv 캐시 required check xdist 병렬 pre-commit",
  x10:"좋은테스트 aaa arrange act assert first 플레이키 flaky 순서의존 sleep 안티패턴 무엇을테스트 private 구현테스트 체크리스트",
  k01:"gil 전역인터프리터락 wsgi asgi 동기 비동기 파이썬느림 인스타그램",
  k02:"fastapi pydantic 의존성주입 depends 응답모델 swagger docs 설정검증",
  k03:"async await 블로킹 이벤트루프 requests httpx to_thread gather 세마포어 타임아웃",
  k04:"멀티프로세싱 processpool 코어 워커수 gunicorn uvicorn cpu바운드",
  k05:"sqlalchemy asyncpg 커넥션풀 pool_size n+1 selectinload 커서페이징 pgbouncer",
  k06:"redis 캐시 스탬피드 ttl 랜덤 락 로컬캐시 cachetools",
  k07:"동시성 재고 마이너스 경쟁조건 분산락 멱등성 idempotency 중복결제 for_update",
  k08:"celery 셀러리 작업큐 워커 재시도 beat flower arq dramatiq 백그라운드",
  k09:"대용량 청크 chunksize parquet polars duckdb 메모리 스트리밍 dtype",
  k10:"배치 스케줄 크론 airflow dag 중복실행 재시작 백필 apscheduler",
  k11:"배포 도커 dockerfile uv 쿠버네티스 무중단 graceful preStop 헬스체크 pythonunbuffered",
  k12:"관측 모니터링 로깅 structlog json로그 요청id 프로메테우스 메트릭 추적 opentelemetry 알람",
  k13:"부하테스트 locust 성능테스트 rps p99 slo 스트레스 스파이크",
  k14:"프로파일링 py-spy memray 성능최적화 orjson lru_cache 벡터화 병목",
  k15:"체크리스트 아키텍처 면접 전체그림 대규모설계",
  z01:"cpython 바이트코드 dis 컴파일 인터프리터 pyc 인터닝 specializing",
  z02:"객체모델 pyobject 참조카운팅 refcount getsizeof slots 메모리절약",
  z03:"gc 가비지컬렉션 순환참조 세대별 weakref 수거 gc.collect",
  z04:"메모리누수 tracemalloc memray objgraph 스냅샷 비교 rss",
  z05:"디스크립터 property cached_property __get__ __set__ getattr orm필드",
  z06:"메타클래스 metaclass type __init_subclass__ 클래스생성 abcmeta 자동등록",
  z07:"데코레이터 functools wraps 매개변수 재시도 컨텍스트매니저 paramspec",
  z08:"제너레이터 코루틴 yield from send 파이프라인 비동기제너레이터 itertools",
  z09:"asyncio 이벤트루프 취소 cancellederror shield taskgroup contextvars uvloop 디버그",
  z10:"gil 전역인터프리터락 free-threading 3.14 pep779 멀티프로세싱 하위인터프리터 서브인터프리터 interpreterpoolexecutor jit",
  z11:"c확장 cython numba rust pyo3 maturin 네이티브 wheel 고속화",
  z12:"타입 protocol typevar generic overload paramspec typeddict self mypy pyright 구조적타이핑",
  z13:"함수형 불변성 frozen dataclass partial singledispatch result 패턴",
  z14:"디자인패턴 싱글턴 전략 팩토리 어댑터 리포지토리 의존성주입 파이썬다운",
  z15:"보안 pickle 역직렬화 rce yaml eval subprocess 공급망 타이포스쿼팅 sql인젝션 경로순회 redos",
  z16:"아키텍처 계층 헥사고날 클린 ddd 의존성역전 폴더구조 유스케이스",
  p00:"처음 시작 첫프로젝트 헬로월드 hello main.py 메인 __main__ __name__ __init__ 생성자 self 폴더 터미널 실행방법 입문 왕초보",
  p01:"실행 들여쓰기 인덴트 주석 docstring repl 스크립트 첫코드 헬로월드",
  p02:"변수 자료형 타입 int str float bool 형변환 캐스팅 타입힌트 연산자 나눗셈 몫 나머지",
  p03:"문자열 텍스트 글자 f-string 포맷 서식 자르기 붙이기 split join replace strip 정규식 re 치환 슬라이싱 슬라이스 slice 인덱스 마스킹 뒤집기 encode decode ord chr endswith startswith",
  p04:"리스트 list 딕셔너리 dict 세트 set 튜플 tuple 배열 자료구조 중복제거 정렬 sort 카운터 counter defaultdict deque heapq bisect 슬라이싱 인덱스 언패킹",
  p05:"반복문 루프 for while 조건문 if else 분기 enumerate zip itertools match break continue 순회 and or not 논리 연산자 복합 조건 단락평가 우선순위 all any 검증 guard 드모르간 삼항 walrus 바다코끼리 eafp try 다중비교 연쇄비교 none is 비교 dict매핑 switch 스위치 안티패턴 elif 문자열비교 문자열 비교 == != in startswith endswith 사전순 대소문자 casefold lower strip 부분문자열 fnmatch 정규식 fullmatch strenum compare_digest 자연정렬 collation strxfrm",
  p06:"컴프리헨션 한줄 축약 리스트컴프리헨션 제너레이터식 필터 map",
  p07:"함수 def 인자 파라미터 매개변수 반환 return 람다 lambda 클로저 기본값 가변인자 데코레이터 캐시 functools 재사용",
  p08:"복사 참조 얕은복사 깊은복사 deepcopy 가변 불변 원본 주소 공유",
  p09:"클래스 객체 self 상속 dataclass 생성자 메서드 속성 oop 인스턴스",
  p10:"모듈 패키지 import 임포트 경로 main 순환참조 폴더구조",
  p11:"예외 에러 오류 try except finally raise 파일 읽기 쓰기 open with 인코딩 utf-8 저장",
  p12:"제너레이터 yield 데코레이터 컨텍스트매니저 with 타입힌트 프로토콜 제네릭 메모리",
  p13:"가져온 코드 복사 붙여넣기 검증 확인 포인트 환경 버전 최소 재현 의존성 악성 패키지 리뷰 반올림 시간대",
  p14:"에러 오류 traceback 트레이스백 빨간글씨 디버깅 디버그 breakpoint 예외 syntaxerror nameerror typeerror valueerror indexerror keyerror 안될때 해결",
  p15:"내장함수 builtin len sum sorted zip enumerate any all range print input 진리값 truthy 삼항 기본기 레퍼런스 사전",
  p16:"치트시트 요약 로드맵 학습순서 java 자바 대조 비교 문법정리 한장 템플릿 스크립트 뼈대",
  s19:"문자열 텍스트 글자 str 접근자 공백제거 strip split 나누기 replace 치환 extract 추출 정규식 contains 포함 검색 zfill 코드 전화번호 주소 파싱 이메일",
  s20:"구간 등급 분류 cut qcut 범주형 category 중복 duplicated drop_duplicates 교차표 crosstab 더미 get_dummies 순위 rank 상위 nlargest 표본 sample where mask clip explode",
  s21:"에러 오류 경고 warning keyerror settingwithcopy 빨간글씨 안될때 해결 truth value ambiguous 인코딩 깨짐 utf-8 cp949 nan 병합 중복",
  s22:"찾기 색인 인덱스 목록 기능 사전 뭐부터 어떻게 방법 검색 목적별 하고싶은",
  s08:"벡터화 속도 성능 빠르게 느림 apply 반복문 파생컬럼 컬럼연산",
  a01:"매크로 좌표 컨트롤 pywinauto pyautogui 선택 비교",
  q01:"설치 시작 데스크탑 프로그램 첫걸음",
  q02:"첫창 윈도우 창만들기 실행",
  m01:"ai ml dl llm 차이 구분 용어 인공지능 지도 포함관계 언제 뭘",
  m03:"첫모델 fit predict score 붓꽃 iris 랜덤포레스트 10줄 시작",
  m04:"train test split 분할 데이터누수 leakage stratify 시험용 학습용",
  m05:"전처리 pipeline columntransformer 스케일링 standardscaler onehot 인코딩 결측치 imputer",
  m08:"랜덤포레스트 부스팅 xgboost lightgbm catboost 앙상블 결정트리 표데이터",
  m09:"평가 정확도 정밀도 재현율 recall precision f1 auc roc 혼동행렬 불균형",
  m10:"교차검증 crossval kfold gridsearch randomizedsearch optuna 튜닝 하이퍼파라미터",
  m13:"피처엔지니어링 파생변수 집계 날짜 불균형 smote class_weight 오버샘플링",
  m14:"해석 설명 중요도 feature importance permutation shap xai",
  m15:"저장 배포 joblib pickle 서빙 fastapi 예측api 드리프트 재학습",
  l02:"뉴런 퍼셉트론 층 레이어 활성화함수 relu sigmoid softmax 가중치 편향",
  l04:"autograd 자동미분 역전파 backward 기울기 gradient 경사하강 학습률",
  l05:"학습루프 training loop 순전파 forward loss zero_grad optimizer step 에포크 배치",
  l09:"cnn 합성곱 컨볼루션 풀링 pooling 필터 이미지분류 conv2d",
  l10:"전이학습 transfer learning 사전학습 pretrained resnet 미세조정 finetuning 얼리기 freeze",
  l12:"어텐션 attention 트랜스포머 transformer 셀프어텐션 qkv 멀티헤드 위치인코딩 gpt bert",
  l13:"체크포인트 저장 재개 amp 혼합정밀도 cuda oom 메모리부족 디버깅 nan",
  l14:"허깅페이스 huggingface transformers pipeline trainer 사전학습모델 한국어 bert",
  l15:"추론 배포 최적화 compile 양자화 quantization onnx torchscript 서빙",
  c01:"llm 원리 다음토큰 예측 환각 hallucination 한계 생성형",
  c02:"토큰 token 컨텍스트 윈도우 비용 가격 요금 계산 count_tokens",
  c03:"api 호출 시작 anthropic openai sdk 키 환경변수 에러처리",
  c04:"대화 이력 히스토리 무상태 stateless system 시스템프롬프트 역할 role 멀티턴 기억",
  c05:"프롬프트 엔지니어링 작성법 few-shot 예시 구분자 지시 형식",
  c06:"구조화출력 structured output json 스키마 pydantic parse 추출 파싱",
  c07:"스트리밍 streaming sse text_stream 실시간 타자 fastapi 중계 ttft",
  c08:"tool use 도구 함수호출 function calling beta_tool tool_runner 실행",
  c09:"임베딩 embedding 벡터 vector 유사도 코사인 의미검색 sentence-transformers",
  c10:"rag 검색증강생성 벡터db 청크 chunk 문서챗봇 사내문서 retrieval 리랭킹",
  c11:"에이전트 agent 루프 자율 mcp 안전장치 승인 워크플로",
  c12:"로컬 llm ollama 올라마 오픈모델 양자화 오프라인 프라이버시",
  c13:"파인튜닝 fine-tuning lora qlora peft 미세조정 언제 판단",
  c14:"평가 eval 테스트 골든셋 llm judge 채점 회귀 프롬프트테스트",
  c15:"운영 비용절감 프롬프트캐시 cache 배치api 라우팅 보안 프롬프트인젝션 injection 개인정보",
  q17:"QML Qt Quick QWidget 비교 선언형 명령형 GPU 씬그래프 scene graph 렌더스레드 render thread RHI 소프트웨어렌더 QSG_RHI_BACKEND 터치 애니메이션 러닝커브 선택 흐름도 큐엠엘",
  q18:"QQmlApplicationEngine QGuiApplication main.qml ApplicationWindow visible rootObjects 로드실패 qmllint qmlformat pyside6-qml 핫리로드 hot reload clearComponentCache QFileSystemWatcher 폴더구조 qmldir 대문자 컴포넌트 Qt Design Studio",
  q19:"QML 문법 오브젝트 트리 프로퍼티 property alias readonly id 바인딩 binding 의존성추적 시그널핸들러 onClicked signal 화살표함수 JavaScript 표현식 Qt.binding Component.onCompleted qsTr 바인딩루프 binding loop console.log",
  q20:"anchors fill centerIn margins Row Column Grid RowLayout ColumnLayout GridLayout Layout.fillWidth preferredWidth alignment Repeater required property modelData 반응형 responsive 미디어쿼리 implicitWidth 배치 레이아웃",
  q21:"Qt Quick Controls ApplicationWindow header footer ToolBar TabBar Drawer SplitView StackView Button TextField ComboBox Slider Switch CheckBox SpinBox Dialog Popup Menu ToolTip Overlay contentItem background 커스터마이즈 컨트롤",
  q22:"QQuickStyle setStyle QT_QUICK_CONTROLS_STYLE qtquickcontrols2.conf Basic Fusion Material Universal FluentWinUI3 macOS iOS Imagine Material.theme accent primary roundedScale elevation 다크모드 라이트모드 colorScheme 첨부프로퍼티 스타일 우선순위",
  q23:"QObject Property Slot Signal notify setContextProperty rootContext QmlElement QML_IMPORT_NAME QML_IMPORT_MAJOR_VERSION QmlSingleton Connections QThread moveToThread QVariantList QVariantMap 브리지 bridge 파이썬 연동",
  q24:"ListView GridView TableView delegate section header ScrollBar clip QAbstractListModel roleNames beginResetModel pandas DataFrame numpy item cacheBuffer reuseItems onReused DelegateModel QSortFilterProxyModel 지연로딩 무한스크롤 성능",
  q25:"NumberAnimation PropertyAnimation ColorAnimation SequentialAnimation ParallelAnimation Behavior on states transitions PropertyChanges Easing OutQuad InOutCubic OutBack Animator RotationAnimator OpacityAnimator StackView pushEnter 로딩스피너 페이지전환 모션",
  q26:"MultiEffect blur shadow colorization brightness saturation QtQuick.Effects QtGraphicalEffects ShaderEffect frag qsb pyside6-qsb GLSL uniform Shape ShapePath CurveRenderer PathAngleArc Canvas requestPaint layer.enabled 오버드로 sourceSize QSG_RENDER_TIMING",
  q27:"Material Symbols 가변폰트 variableAxes FontLoader 코드포인트 Lucide SVG 아이콘 IconImage MultiEffect colorization AppIcon Theme.qml pragma Singleton qmldir 색토큰 디자인시스템 폰트임베딩 Pretendard OFL 라이선스 sourceSize",
  q28:"qrc resources.qrc pyside6-rcc rc_resources qmldir conf 누락 PyInstaller collect-all PySide6 hidden-import onefile 폴더배포 용량줄이기 exclude-module imageformats 플러그인 QQuickWidget 위젯섞기 QApplication 배포 트러블슈팅",
  st01:"설치방법 비교 python.org uv MicrosoftStore Anaconda Miniforge pyenv 버전선택 3.14 3.13 3.12 EOL CPython PyPy 32비트 64비트 ARM64 설치경로 추천",
  st02:"윈도우설치 installer 마법사 AddToPATH Customize AdvancedOptions pylauncher tcltk IDLE DisablePathLengthLimit 앱실행별칭 Store별칭 winget 무인설치 quiet PrependPath 확인 where.exe",
  st03:"macOS Homebrew brew pkg universal2 InstallCertificates Ubuntu apt deadsnakes PPA python3-venv Fedora dnf RHEL Arch pacman zypper pyenv shim WSL python3 python-is-python3 시스템파이썬",
  st04:"PATH 환경변수 사용자변수 시스템변수 sysdm.cpl 고급시스템설정 where.exe GetCommand which -a type -a sys.executable 우선순위 pythonmpip 실행정책 ExecutionPolicy RemoteSigned Bypass zshrc bashrc",
  st05:"py런처 pylauncher py-0p listpaths PY_PYTHON py.ini 셔뱅 shebang VIRTUAL_ENV 버전고정 .python-version requires-python 여러버전 멀티버전 버전업그레이드 마이그레이션 setx",
  st06:"가상환경 venv virtualenv activate deactivate Activate.ps1 activate.bat pyvenv.cfg site-packages 격리 requirements.txt pipfreeze gitignore uv poetry pipenv conda 비교 sys.prefix base_prefix",
  st07:"pip install uninstall list freeze show check debug 버전지정 wheel 휠 sdist 소스빌드 manylinux cp314 pip.ini pip.conf indexurl extraindexurl trustedhost cert 프록시 proxy 캐시 cache nocachedir 폐쇄망 오프라인 findlinks noindex editable -e pyproject extras",
  st08:"VSCode 확장 Python Pylance Ruff Jupyter SelectInterpreter 인터프리터 settings.json launch.json debugpy formatOnSave codeActionsOnSave pytest PyCharm Community Professional JupyterLab ipykernel 커널 Cursor Zed Spyder Colab",
  st09:"ruff mypy pyright pytest pytest-cov pre-commit precommit pyproject.toml 설정 lint 린트 format 포맷 isort black flake8 타입검사 strict GitHubActions CI 커버리지 coverage blameignorerevs",
  st10:"numpy pandas matplotlib scikit-learn sklearn scipy pyarrow openpyxl seaborn 한글폰트 Agg 백엔드 PyTorch torch torchvision cuda cu128 nvidia-smi 드라이버 indexurl mps rocm conda Miniforge condaforge GDAL RDKit geopandas autoactivatebase",
  st11:"배포 deploy PyInstaller Nuitka onefile windowed spec 코드서명 백신오탐 systemd service venv 서버 Ubuntu PYTHONUNBUFFERED Docker 도커 Dockerfile python3.14-slim alpine musl distroless 멀티스테이지 캐시 uv이미지",
  st12:"에러 오류 트러블슈팅 notrecognized 내부또는외부명령 commandnotfound MicrosoftStore 앱실행별칭 ensurepip nomodulenamedpip venv없음 실행정책 ExecutionPolicy externally-managed VisualC++14 buildtools SSL CERTIFICATE_VERIFY_FAILED ModuleNotFoundError PermissionDenied UnicodeDecodeError cp949 한글경로 python3만있음 두버전섞임 0x80070643 buildwheels 진단스크립트 doctor",
  lg01:"print 프린트 logging 표준로깅 Logger Handler Formatter Filter LogRecord 부품 getLogger __name__ 로거이름 계층 부모자식 root 루트로거 NullHandler 라이브러리 basicConfig 진입점 설정 %s lazy 트레이스백 exception log4j stdout 버퍼",
  lg02:"레벨 loglevel DEBUG INFO WARNING ERROR CRITICAL NOTSET 10 20 30 40 50 setLevel getEffectiveLevel 상속 로거레벨 핸들러레벨 두번검사 isEnabledFor LOG_LEVEL 환경변수 서드파티 urllib3 botocore addLevelName 커스텀레벨 표본 샘플링 RateLimitFilter 억제 logging_tree",
  lg03:"basicConfig dictConfig fileConfig logging.ini 설정 config force=True Jupyter 노트북 disable_existing_loggers False propagate version formatters handlers filters loggers root () 특수키 ext:// cfg:// sys.stdout stderr addHandler 핸들러중복 로그두번 removeHandler YAML 환경별 logging_tree",
  lg04:"비교 선택 라이브러리 표준logging structlog 스트럭트로그 loguru 로구루 picologging python-json-logger logbook InterceptHandler enqueue logger.catch bind serialize rotation retention 서드파티로그 사라짐 pypistats pepy 다운로드 star-history 채택 NullHandler 결정기준",
  lg05:"구조적로깅 structured JSON JSONL jsonlines 필드 키값 python-json-logger JsonFormatter rename_fields json_ensure_ascii extra KeyError 예약어 structlog processors 처리기 foreign_pre_chain ProcessorFormatter merge_contextvars TimeStamper JSONRenderer ConsoleRenderer cache_logger_on_first_use 표준필드 timestamp event service 카디널리티 Loki OpenSearch BigQuery",
  lg06:"로테이션 rotation RotatingFileHandler TimedRotatingFileHandler maxBytes backupCount when midnight utc encoding utf-8 cp949 UnicodeEncodeError delay rotator namer gzip 압축 디스크 디스크풀 파일로그 멀티프로세스 gunicorn 워커 PermissionError WatchedFileHandler logrotate copytruncate concurrent-log-handler stdout 컨테이너 json-file max-size 12factor",
  lg07:"성능 performance lazy 포매팅 %s f-string G004 ruff isEnabledFor timeit 벤치마크 QueueHandler QueueListener 큐 리스너 respect_handler_level getHandlerByName 3.12 atexit listener.stop flush 유실 logging.disable logProcesses logThreads raiseExceptions propagate 핫패스 py-spy flame cProfile p99 병목",
  lg08:"Django settings.LOGGING DEFAULT_LOGGING LOGGING_CONFIG django.request django.db.backends mail_admins RequireDebugFalse Flask app.logger flask.app werkzeug FastAPI Starlette uvicorn uvicorn.error uvicorn.access gunicorn --log-config=None log_config handlers=[] propagate 액세스로그 AccessLogMiddleware route.path duration_ms 로그두번 진단 logging_tree",
  lg09:"요청추적 request_id request-id X-Request-Id 상관관계 correlation contextvars ContextVar set reset token Filter 필터 핸들러에붙이기 미들웨어 middleware BaseHTTPMiddleware Django 미들웨어 uuid LoggerAdapter process extra structlog bind_contextvars bound_contextvars clear_contextvars asyncio gather threading.local httpx event_hooks Celery 백그라운드 BackgroundTasks",
  lg10:"민감정보 개인정보 PII 유출 비밀번호 password token 카드번호 ssn 마스킹 masking MaskFilter 정규식 SECRET_KEYS repr __repr__ dataclass field(repr=False) Pydantic SecretStr get_secret_value SQLAlchemy sqlalchemy.engine 바인드파라미터 httpx Authorization 헤더 mask_processor Sentry send_default_pii before_send scrub diagnose 점검표 caplog 보관기간",
  lg11:"내보내기 export Sentry 센트리 sentry_sdk LoggingIntegration event_level breadcrumb release environment new_scope set_tag OpenTelemetry OTel OTLP LoggerProvider LoggingHandler BatchLogRecordProcessor trace_id 수집기 collector Fluent Bit fluentbit Vector VRL remap Loki 라벨 label 카디널리티 OpenSearch Elasticsearch S3 아카이브 뜨거운저장소 차가운저장소 Grafana journalctl DaemonSet Datadog SaaS 비용 HttpLogHandler 동기전송 큐 maxsize DropOldest",
  lg12:"예외 exception 트레이스백 traceback logger.exception exc_info stack_info str(e) NoneType:None 한번만찍기 raise from __context__ 원인사슬 경계 excepthook sys.excepthook threading.excepthook unraisablehook asyncio set_exception_handler KeyboardInterrupt SystemExit ExceptionGroup TaskGroup except* 여러줄 caplog pytest at_level records logging.shutdown atexit SIGTERM signal flush 종료",
  pj01:"src레이아웃 src layout 프로젝트구조 패키지 domain adapters services api 경계 Protocol __init__ 순환import circular partially initialized TYPE_CHECKING import-linter lint-imports 계층 헥사고날",
  pj02:"pydantic-settings BaseSettings SettingsConfigDict env_prefix env_file env_nested_delimiter secrets_dir .env .env.local 환경변수 우선순위 SecretStr hide_input_in_errors lru_cache get_settings 환경별설정 비밀 시크릿 유출 쿼리스트링 Sentry",
  pj03:"mypy pyright 타입힌트 strict overrides ignore_errors disallow_untyped_defs 단계도입 Protocol TypedDict ReadOnly NotRequired NewType TypeIs 제네릭 PEP695 reveal_type union-attr import-untyped cast Any type ignore",
  pj04:"ruff lint format select B006 S113 ASYNC DTZ BLE pre-commit repo local uv run GitHub Actions setup-uv enable-cache concurrency timeout-minutes 필수검사 branch protection 커버리지 cov-fail-under CI 파이프라인",
  pj05:"예외설계 도메인예외 BillingError 예외계층 raise from __cause__ __context__ from None add_note retryable 재시도가능 except Exception pass 삼키기 exception_handler ExceptionGroup except* CancelledError BaseException B904",
  pj06:"asyncio 이벤트루프 블로킹 slow_callback_duration debug PYTHONASYNCIODEBUG TaskGroup gather timeout Semaphore 동시성제한 CancelledError 취소 shield create_task RUF006 to_thread run_in_executor ProcessPoolExecutor ASYNC210 FastAPI def async",
  pj07:"httpx Timeout connect read write pool Limits AsyncClient lifespan 커넥션풀 tenacity 재시도 지수백오프 지터 jitter wait_random_exponential Retry-After 429 503 멱등키 Idempotency-Key 서킷브레이커 requests timeout",
  pj08:"배치 스케줄 크론 cron 멱등성 upsert ON CONFLICT 체크포인트 청크 키셋 재시작 중복실행 advisory lock pg_try_advisory_lock Redis 락 SET NX flock CronJob concurrencyPolicy Forbid 하트비트 데드맨스위치 알림 종료코드",
  pj09:"py-spy dump record top memray flamegraph leaks tracemalloc snapshot compare_to cProfile pstats snakeviz tottime cumtime 플레임그래프 메모리누수 OOMKilled 프로파일링 SYS_PTRACE pytest-memray limit_memory 서버커서 스트리밍",
  pj10:"Docker 도커 Dockerfile 멀티스테이지 multi-stage slim alpine uv sync --locked no-install-project 레이어캐시 dockerignore non-root USER HEALTHCHECK liveness readiness startupProbe gunicorn uvicorn-worker 워커수 WEB_CONCURRENCY cgroup SIGTERM preStop graceful",
  pj11:"pydantic v2 BaseModel ConfigDict extra forbid field_validator model_validator Annotated Field TypeAdapter validate_json model_dump_json response_model 입력모델 출력모델 ValidationError dataclass slots frozen attrs msgspec 직렬화성능 경계검증",
  pj12:"코드리뷰 체크리스트 가변기본인자 B006 늦은바인딩 클로저 B023 예외삼키기 타임아웃없음 리소스누수 with ExitStack datetime 시간대 UTC zoneinfo Decimal float 금액 SQL인젝션 assert PR템플릿 리뷰질문",
  pj13:"운영체크리스트 배포 카나리 롤백 rollout undo 마이그레이션호환 기능플래그 장애대응 첫15분 온콜 런북 runbook 알람 Prometheus prometheus_client RED 오류율 p99 포화 Pushgateway 대시보드 사후검토",
  sq01:"스택 큐 덱 선택 결정 list deque heapq queue.Queue asyncio.Queue multiprocessing 레거시 치트시트 비교표",
  sq02:"스택 stack list append pop peek 빈스택 IndexError 분할상환 amortized 재할당 over-allocation getsizeof LifoQueue 래퍼 제네릭",
  sq03:"큐 queue FIFO deque popleft pop(0) insert(0) O(n) memmove timeit 측정 예외 특수값 put_nowait get_nowait Full Empty peek",
  sq04:"deque 내부구조 BLOCKLEN 64 블록 이중연결리스트 leftindex rightindex 인덱싱 O(n) maxlen rotate extendleft islice 원자적 스레드안전 RuntimeError",
  sq05:"heapq 힙 우선순위큐 heappush heappop heapify nlargest nsmallest merge heappushpop heapreplace 최대힙 heappush_max 3.14 튜플비교 TypeError 순번 itertools.count dataclass order 지연삭제 lazy deletion",
  sq06:"queue.Queue 스레드 thread 생산자 소비자 producer consumer maxsize 배압 backpressure task_done join shutdown ShutDown poison pill sentinel LifoQueue PriorityQueue SimpleQueue 재진입 Condition Lock free-threaded",
  sq07:"asyncio.Queue TaskGroup QueueShutDown shutdown asyncio.timeout call_soon_threadsafe to_thread PriorityQueue LifoQueue multiprocessing.Queue Manager Queue pickle Pool RuntimeError JoinableQueue concurrent.interpreters create_queue",
  sq08:"괄호검사 단조스택 monotonic stack 다음큰수 next greater BFS 너비우선 0-1 BFS 슬라이딩윈도우 최댓값 단조덱 monotonic deque undo redo 코딩테스트",
  sq09:"성능 벤치마크 timeit tracemalloc 메모리 ns 락비용 queue.Queue 느림 array 박싱 연결리스트 캐시 지역성 재할당 원소객체 int 28바이트",
  sq10:"실수 함정 버그 힙수정 maxlen 유실 경쟁조건 race empty qsize task_done finally join 교착 deadlock 순회중수정 extendleft deque문자열 sentinel None setrecursionlimit",
  sq11:"언어비교 Java ArrayDeque Stack 레거시 C# PriorityQueue Channels C++ priority_queue std::deque Rust VecDeque BinaryHeap Go chan container/heap JS shift 원형배열",
  sq12:"실무 최근로그 deque maxlen 레이트리미터 rate limiter 슬라이딩윈도우 재시도 retry 지수백오프 backoff 데드레터 스케줄러 sched 배치 batch flush 명시적스택 재귀 RecursionError 후위순회",
  ps01:"pyproject.toml src 레이아웃 flat layout 평평한 패키지 모듈 __init__.py 네임스페이스 패키지 INP001 규모 진화 uv init --package",
  ps02:"라이브러리 CLI project.scripts __main__ python -m __all__ 재노출 공개 API _private 밑줄 py.typed PEP 561 argparse importtime",
  ps03:"FastAPI 구조 routers routes deps.py Depends services repositories schemas pydantic models ORM SQLAlchemy core config security 계층 기능별 feature",
  ps04:"Django startproject startapp config settings base dev prod DJANGO_SETTINGS_MODULE INSTALLED_APPS 앱 분리 services.py selectors.py HackSoft styleguide",
  ps05:"데이터 프로젝트 ML cookiecutter-data-science CCDS data raw interim processed notebooks autoreload models configs 재현성 seed DVC",
  ps06:"PySide6 데스크톱 구조 ui core resources importlib.resources gui-scripts PyInstaller add-data Nuitka pyside6-rcc QThread pytest-qt",
  ps07:"설정 pydantic-settings BaseSettings SettingsConfigDict env_prefix .env .env.example gitignore lru_cache get_settings SecretStr 환경변수 비밀",
  ps08:"tests 구조 conftest.py 계층 픽스처 fixture 공유 미러링 unit integration marker strict-markers importlib 모드 pytest_collection_modifyitems",
  ps09:"모노레포 monorepo uv workspace 워크스페이스 packages apps tool.uv.sources workspace true all-packages 순환 import circular 의존 그래프",
  ps10:"권장 구조 요약 결정 흐름도 import-linter independence layers ignore_imports ruff TID252 TID253 INP001 pylint cyclic-import 순환 검사 아키텍처 테스트",
  pa01:"중급 고급 로드맵 지도 버전 3.10 3.11 3.12 3.13 3.14 라이브러리코드 읽기 프로토콜 순서",
  pa02:"언패킹 unpacking 별표 *rest 교환 swap zip(*) 전치 딕셔너리병합 | |= 바다코끼리 walrus := 할당표현식 match case 패턴매칭 리터럴패턴 시퀀스패턴 매핑패턴 클래스패턴 가드 guard __match_args__ 캡처 상수 Color.RED fall-through",
  pa03:"컴프리헨션 comprehension 중첩 set dict 제너레이터식 enumerate zip strict reversed sorted key min max default itertools chain from_iterable islice pairwise batched groupby accumulate product combinations permutations count takewhile dropwhile tee 일회용 반복자 defaultdict",
  pa04:"이터레이터 iterator iterable 프로토콜 __iter__ __next__ StopIteration iter next 제너레이터 generator yield yield from 위임 send close GeneratorExit 프라이밍 파이프라인 지연평가 lazy 대용량 로그 closing return 값",
  pa05:"스코프 scope LEGB local enclosing global builtin nonlocal global UnboundLocalError NameError 클로저 closure __closure__ cell_contents 늦은바인딩 late binding 람다 루프 lambda i=i partial 콜백 GUI 함수공장 클래스본문",
  pa06:"데코레이터 decorator @ wraps functools.wraps __wrapped__ 인자받는데코레이터 retry timer 세겹 중첩 쌓기 순서 클래스데코레이터 register 레지스트리 async 코루틴 iscoroutinefunction 메서드 override deprecated",
  pa07:"컨텍스트매니저 context manager with __enter__ __exit__ 예외삼킴 True contextmanager contextlib suppress ExitStack enter_context callback pop_all closing nullcontext redirect_stdout chdir 트랜잭션 commit rollback asynccontextmanager AsyncExitStack 괄호with",
  pa08:"던더 dunder 매직메서드 special method __repr__ __str__ __format__ __eq__ __hash__ unhashable __lt__ total_ordering NotImplemented __add__ __radd__ __mul__ __rmul__ __iadd__ += __neg__ __bool__ __len__ __getitem__ __iter__ __contains__ __call__ Sequence UserDict 연산자오버로딩 Decimal Money",
  pa09:"property setter getter 읽기전용 계산속성 _밑줄 __이름변경 name mangling classmethod staticmethod 대체생성자 cls __slots__ 메모리 __dict__ 클래스변수 공유 함정 상속 super MRO __mro__ 다이아몬드 다중상속 협력적 **kw 믹스인 mixin 구성 composition",
  pa10:"dataclass field default_factory __post_init__ frozen FrozenInstanceError slots kw_only order eq replace copy.replace asdict fields init=False 상속 non-default argument follows default NamedTuple _replace _asdict Enum StrEnum IntFlag Flag auto 매직문자열 pydantic attrs TypedDict",
  pa11:"추상화 덕타이핑 duck typing ABC abstractmethod 추상클래스 Can't instantiate 템플릿메서드 __init_subclass__ 플러그인 레지스트리 registry 자동등록 메타클래스대체 __getattr__ __getattribute__ 위임 delegation 래퍼 디스크립터 descriptor __get__ __set__ __set_name__ 검증필드",
  pa12:"예외 exception 계층 AppError code retryable raise from 원인사슬 __cause__ from None add_note __notes__ try except else finally finally return SyntaxWarning PEP 758 괄호생략 except A, B bare except Exception ExceptionGroup except* split TaskGroup 검증오류 모으기",
  pa13:"functools cache lru_cache maxsize cache_info cache_clear cached_property 메모이제이션 메모리누수 partial Placeholder reduce singledispatch singledispatchmethod register operator itemgetter attrgetter methodcaller cmp_to_key 안정정렬 다중키 정렬 내림차순",
  pa14:"동시성 concurrency 병렬 parallel 스레드 thread 프로세스 process GIL free-threaded I/O CPU concurrent.futures ThreadPoolExecutor ProcessPoolExecutor map submit as_completed __main__ 가드 asyncio async await TaskGroup Semaphore to_thread httpx AsyncClient 이벤트루프 블로킹 Lock 경쟁조건 race condition ContextVar contextvars threading.local",
  pa15:"파이썬다운 pythonic 관용구 idiom unpythonic enumerate is None get setdefault defaultdict Counter most_common join f-string f\"{x=}\" any all for else isinstance pathlib Path EAFP LBYL dict.fromkeys 순서보존 중복제거 heapq nlargest set 시간복잡도 O(n) O(n^2) timeit cProfile datetime timezone zoneinfo utcnow naive aware perf_counter 포맷",
  pa16:"함정 pitfall gotcha 버그 가변기본인자 mutable default 늦은바인딩 클래스변수 is == 정수캐시 순회중수정 RuntimeError dictionary changed size [[0]*3]*3 except pass __hash__ 제너레이터두번 case 상수 메서드캐시 내장이름 shadowing ruff bugbear B006 B023 B904 B019 E722 RUF012 로드맵",
  ty01:"타입힌트 type hint 런타임 무시 __annotations__ 검사기 mypy pyright ty pyrefly Pylance 에디터 자동완성 pydantic FastAPI 점진적타이핑 gradual 힌트없는함수 Any 추론 빈컨테이너 Need type annotation",
  ty02:"int str float bool bytes list[int] set dict tuple tuple[int, ...] Optional Union X | None List Dict Tuple 옛표기 새표기 ruff UP pyupgrade -> None 반환타입 union-attr Item None has no attribute None처리 get_or_raise",
  ty03:"collections.abc Iterable Collection Sequence MutableSequence Mapping MutableMapping Set Iterator Generator 추상타입 인자넓게 반환좁게 읽기전용 Unsupported target for indexed assignment 제너레이터 반환타입 send",
  ty04:"좁히기 narrowing is None isinstance 진릿값 truthy 조기return early return Literal 비교 assert_never Never exhaustive 완전성 match TypeIs TypeGuard cast assert isinstance 사용자정의 타입가드 Narrowed type is not a subtype",
  ty05:"Literal type 문 별칭 Final Cannot assign to final name ClassVar dataclass 제외 final 데코레이터 Cannot inherit from final class Annotated 메타데이터 pydantic Field ge le pattern FastAPI Query Depends get_type_hints include_extras __metadata__ StrEnum",
  ty06:"Callable 콜백 callback Callable[..., R] Awaitable async 핸들러 __call__ Protocol 키워드인자 ParamSpec P.args P.kwargs [**P, R] 데코레이터타입 시그니처보존 wraps Concatenate 인자주입 with_conn TypeVar",
  ty07:"제네릭 generic TypeVar Generic [T] def f[T] class C[T] type Pair[T] 재귀별칭 bound [T: X] 제한목록 constraints [S: (str, bytes)] 기본값 [T = int] PEP 695 PEP 696 Self 메서드체이닝 대체생성자 Any 연결끊김",
  ty08:"변성 variance 공변 covariant 반공변 contravariant 불변 invariant list is invariant Consider using Sequence 리스코프 LSP Dog Animal Callable 인자 T_co T_contra 변성추론 out in extends super",
  ty09:"Protocol 구조적타이핑 structural subtyping 덕타이핑 duck typing 인터페이스 interface ABC 명목적 nominal 가짜객체 fake mock 테스트 속성 property 제네릭Protocol Repo SupportsInt SupportsIndex Sized Hashable runtime_checkable isinstance 한계 Following member(s) have conflicts 인터페이스분리",
  ty10:"TypedDict NotRequired Required ReadOnly total=False Missing key Extra key has no key JSON dict[str, Any] Unpack **kwargs 키워드인자 Unexpected keyword argument NamedTuple dataclass pydantic TypeAdapter validate_json 검증 경계",
  ty11:"overload Literal True False 반환타입 NewType UserId OrderId value class 별칭 Any object Never NoReturn 전염 disallow-any warn_return_any override typing.override deprecated warnings.deprecated LiteralString SQL 인젝션 t-string PEP 750",
  ty12:"런타임 어노테이션 지연평가 PEP 649 PEP 749 PEP 563 annotationlib get_annotations Format FORWARDREF STRING ForwardRef from __future__ import annotations 앞선참조 forward reference 따옴표 NameError TYPE_CHECKING 순환import circular import ruff TC get_type_hints get_origin get_args __annotations__ beartype",
  ty13:"mypy pyright 설정 pyproject strict overrides ignore_missing_imports warn_unused_ignores check_untyped_defs typeCheckingMode pydantic.mypy types-requests stubs Library stubs not installed reveal_type reveal_locals type: ignore 에러메시지 union-attr arg-type return-value var-annotated typeddict-item call-arg attr-defined 점진도입 CI",
  ty14:"치트시트 cheatsheet 요약 비교 Java Kotlin TypeScript TS interface sealed when never unknown any as value class extends super out in 로드맵 학습순서",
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
      <b>다른 낱말로</b> 검색해 보세요 — 예: 프로그램, 엑셀, 자동화, 이미지, 정렬</div>`;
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

/* --- 마이크로 시각화 빌더: [data-viz] 를 셀·막대·창 DOM으로 전개 --- */
function vizBuild(root){
  $$(".mv[data-viz]", root || document).forEach(mv => {
    if (mv.dataset.built) return;
    mv.dataset.built = "1";
    const type = mv.dataset.viz;
    const n = +(mv.dataset.n || 10);
    const cell = () => { const i = document.createElement("i"); mv.appendChild(i); return i; };

    if (type === "scan"){                       // 포인터가 훑고 지나감 (O(n) 탐색)
      for (let k = 0; k < n; k++){
        const c = cell();
        c.style.animation = "vPulse 2.6s linear infinite";
        c.style.animationDelay = (k * 0.22) + "s";
      }
    }
    else if (type === "seqfill"){               // 한 칸씩 차례로 채워짐 (순차 처리)
      for (let k = 0; k < n; k++){
        const c = cell();
        c.style.animation = "vHold 3.4s linear infinite";
        c.style.animationDelay = (k * 0.3) + "s";
      }
    }
    else if (type === "allflash"){              // 전부 동시에 켜짐 (벡터화)
      for (let k = 0; k < n; k++){
        const c = cell();
        c.style.animation = "vHold 2.6s linear infinite";
      }
    }
    else if (type === "grid"){                  // 5×5 격자 행 우선 채움 (O(n²))
      mv.classList.add("grid9");
      for (let k = 0; k < 25; k++){
        const c = cell();
        c.style.width = c.style.height = "11px"; c.style.flexBasis = "11px";
        c.style.animation = "vHold 3.8s linear infinite";
        c.style.animationDelay = (k * 0.09) + "s";
      }
    }
    else if (type === "half"){                  // 절반씩 줄어드는 막대 (O(log n))
      mv.innerHTML = '<div class="hbt"><div class="hb"></div></div>';
    }
    else if (type === "jump"){                  // 해시 점프 (O(1)) — 래퍼 기준 좌표
      const t = +(mv.dataset.t || 6);
      const wrap = document.createElement("span");
      wrap.className = "cells";
      mv.appendChild(wrap);
      for (let k = 0; k < n; k++){
        const c = document.createElement("i");
        if (k === t) c.classList.add("jt");
        wrap.appendChild(c);
      }
      const d = document.createElement("span");
      d.className = "dot";
      d.style.setProperty("--jx", (t * 16) + "px");   // 셀13 + 간격3
      wrap.appendChild(d);
    }
    else if (type === "lane1"){                 // 순차 작업 1줄
      const lane = document.createElement("div"); lane.className = "lane";
      mv.appendChild(lane);
      for (let k = 0; k < 8; k++){
        const c = document.createElement("i"); lane.appendChild(c);
        c.style.animation = "vHold 3.6s linear infinite";
        c.style.animationDelay = (k * 0.34) + "s";
      }
    }
    else if (type === "lane4"){                 // 4레인 동시 작업
      const wrap = document.createElement("div"); wrap.className = "lanes";
      mv.appendChild(wrap);
      for (let L = 0; L < 4; L++){
        const lane = document.createElement("div"); lane.className = "lane";
        wrap.appendChild(lane);
        for (let k = 0; k < 2; k++){
          const c = document.createElement("i");
          c.style.width = c.style.height = "9px"; c.style.flexBasis = "9px";
          lane.appendChild(c);
          c.style.animation = "vHold 3.6s linear infinite";
          c.style.animationDelay = (k * 0.34) + "s";   // 레인끼리는 동시 시작
        }
      }
    }
    else if (type === "coordmiss"){             // 좌표 클릭: 창이 움직이면 빗나감
      mv.classList.add("mcoord");
      mv.innerHTML = `<span class="scene"><div class="cwin"><span class="cbtn">저장</span></div>
        <span class="aim fixed"></span>
        <span class="verdict">✗ 빗나감</span></span>`;
    }
    else if (type === "coordhit"){              // 컨트롤 클릭: 버튼을 따라감
      mv.classList.add("mcoord");
      mv.innerHTML = `<span class="scene"><div class="cwin"><span class="cbtn">저장</span><span class="aim"></span></div>
        <span class="verdict">✓ 명중</span></span>`;
    }
    else if (type === "pipe3"){                 // 3단 파이프라인: A → B → C
      const labs = (mv.dataset.labels || "A|B|C").split("|");
      const pipe = document.createElement("div"); pipe.className = "pipe";
      labs.forEach((t2, k) => {
        const nd = document.createElement("span");
        nd.className = "pnode"; nd.textContent = t2;
        nd.style.animationDelay = [0, 1.1, 2.45][k] + "s";
        pipe.appendChild(nd);
      });
      const d = document.createElement("span"); d.className = "pdot flow3";
      pipe.appendChild(d);
      mv.appendChild(pipe);
    }
    else if (type === "pipe2req"){              // 요청 → / ← 응답
      const labs = (mv.dataset.labels || "내 코드|서버").split("|");
      const pipe = document.createElement("div"); pipe.className = "pipe g2";
      labs.forEach((t2, k) => {
        const nd = document.createElement("span");
        nd.className = "pnode"; nd.textContent = t2;
        nd.style.animationDelay = [0, 1.5][k] + "s";
        nd.style.animationDuration = "4.4s";
        pipe.appendChild(nd);
      });
      pipe.insertAdjacentHTML("beforeend",
        '<span class="pdot req"></span><span class="pdot res"></span>');
      mv.appendChild(pipe);
    }
    else if (type === "pipe2move"){             // 파일이 폴더 → 폴더로 이동
      const labs = (mv.dataset.labels || "원본|대상").split("|");
      const pipe = document.createElement("div"); pipe.className = "pipe g2";
      labs.forEach((t2, k) => {
        const nd = document.createElement("span");
        nd.className = "pnode"; nd.textContent = t2;
        nd.style.animationDelay = [0, 2.2][k] + "s";
        nd.style.animationDuration = "4s";
        pipe.appendChild(nd);
      });
      pipe.insertAdjacentHTML("beforeend", '<span class="pdot mov"></span>');
      mv.appendChild(pipe);
    }
    else if (type === "watch"){                 // 파일 감지 → 함수 점화
      const pipe = document.createElement("div"); pipe.className = "pipe";
      pipe.innerHTML =
        `<span class="pnode wsrc" style="animation:none">📁 수신폴더<span class="wfile"></span></span>
         <span class="warr">⚡</span>
         <span class="pnode" style="animation-delay:1.35s;animation-duration:4.4s">처리 함수 실행</span>`;
      mv.appendChild(pipe);
    }
    else if (type === "retry"){                 // 지수 백오프 재시도
      const tr = document.createElement("span"); tr.className = "rtrack";
      tr.innerHTML = '<span class="rline"></span>';
      [[4,"f",0],[24,"f",.4],[64,"f",1.2],[144,"k",2.8]].forEach(([x, cls, dl]) => {
        const d = document.createElement("span");
        d.className = "rdot " + cls;
        d.style.left = x + "px";
        d.style.animationDelay = dl + "s";
        tr.appendChild(d);
      });
      mv.appendChild(tr);
    }
  });
}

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
   1. 공통 데이터셋
   ============================================================ */
const DATA = [
  {i:0, 이름:"김민준", 팀:"A", 지역:"서울", 매출:320, 만족도:4.5},
  {i:1, 이름:"이서연", 팀:"B", 지역:"부산", 매출:210, 만족도:4.1},
  {i:2, 이름:"박지훈", 팀:"A", 지역:"서울", 매출:450, 만족도:4.8},
  {i:3, 이름:"최유진", 팀:"C", 지역:"대구", 매출:180, 만족도:3.9},
  {i:4, 이름:"정하늘", 팀:"B", 지역:"부산", 매출:390, 만족도:null},
  {i:5, 이름:"강도윤", 팀:"C", 지역:"대구", 매출:275, 만족도:4.2},
];
const nz = v => v === null ? '<span class="nan">NaN</span>' : v;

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

