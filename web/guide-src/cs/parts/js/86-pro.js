/* 전문가 팁 — 섹션 끝 '이런 방법도 있습니다' 상자 (shared/js/09-book.js 가 그린다)
   { 섹션id: { t:제목, d:설명(HTML), c:코드(선택), l:언어 } } */
window.LX_PRO = {
  /* 이산수학 */
  q05: { t:"불변식을 assert 로 남기기", d:"귀납법의 가정은 반복문의 <b>불변식</b>입니다. 주석 대신 <code>assert</code> 로 적으면 개발 중에는 매 바퀴 검증되고, 파이썬은 <code>python -O</code> 로 실행할 때 assert 를 통째로 빼 줍니다. 입력 검증처럼 꺼지면 안 되는 검사에는 쓰지 않습니다.", c:"def max_of(a):\n    best = a[0]\n    for i in range(1, len(a)):\n        best = max(best, a[i])\n        assert all(best >= x for x in a[:i + 1])   # 불변식\n    return best", l:"python" },
  q06: { t:"조합 수는 표준 함수로", d:"<code>math.comb</code> 와 <code>math.perm</code> 은 파이썬 3.8 부터 있습니다. 팩토리얼을 나누는 방식과 달리 정수로만 계산해 큰 수에서도 오차가 없습니다.", c:"import math\nmath.comb(45, 6)    # 8145060\nmath.perm(5, 2)     # 20", l:"python" },
  q09: { t:"gcd 는 여러 수를 한 번에 받습니다", d:"파이썬 3.9 부터 <code>math.gcd</code> 가 인자를 여러 개 받고 <code>math.lcm</code> 이 추가됐습니다. 주기가 다른 작업들이 다시 겹치는 시점은 최소공배수입니다.", c:"import math\nmath.gcd(12, 18, 30)   # 6\nmath.lcm(4, 6, 10)     # 60 — 4분·6분·10분 주기가 다시 겹치는 때", l:"python" },
  q10: { t:"모듈러 역원은 pow 한 번", d:"확장 유클리드를 직접 짜지 않아도 됩니다. 파이썬 3.8 부터 <code>pow(a, -1, m)</code> 이 역원을 돌려주고, 서로소가 아니면 <code>ValueError</code> 를 냅니다.", c:"pow(3, -1, 11)   # 4  →  3 * 4 % 11 == 1", l:"python" },
  q12: { t:"불균등 분할은 아크라-바지", d:"마스터 정리는 조각 크기가 모두 같을 때만 씁니다. <code>T(n) = T(n/3) + T(2n/3) + n</code> 처럼 크기가 다르면 아크라-바지 정리를 씁니다. 조각 비율의 p 제곱을 모두 더해 1 이 되는 p 를 찾는 방식이고, 이 예는 p = 1 이라 O(n log n) 입니다." },

  /* 선형대수 · 확률 */
  l02: { t:"곱하는 순서를 맡기기", d:"행렬 곱은 결합 순서를 바꿔도 결과가 같지만 계산량은 크게 달라집니다. <code>np.linalg.multi_dot</code> 은 가장 싼 순서를 찾아 곱합니다. 끝에 벡터가 붙은 식에서 차이가 특히 큽니다.", c:"import numpy as np\ny = np.linalg.multi_dot([A, B, C, x])   # A @ B @ C @ x 와 같은 값", l:"python" },
  l10: { t:"데이터를 저장하지 않고 분산 구하기", d:"웰포드 알고리즘은 값을 하나씩 흘려보내며 평균과 분산을 갱신합니다. 메모리는 숫자 세 개면 되고, 제곱합에서 평균 제곱을 빼는 방식보다 오차가 훨씬 작습니다.", c:"n = mean = m2 = 0\nfor x in stream:\n    n += 1\n    d = x - mean\n    mean += d / n\n    m2 += d * (x - mean)      # 표본 분산 = m2 / (n - 1)", l:"python" },
  l11: { t:"실패가 0 번일 때의 3 의 법칙", d:"n 번 시도해 실패가 한 번도 없었다고 실패율이 0 인 것은 아닙니다. 95% 신뢰 상한은 대략 <b>3 / n</b> 입니다. 300 번 모두 성공했다면 실제 실패율은 최대 1% 정도까지 가능하다고 말해야 합니다." },
  l12: { t:"이 크기에서 한 칸은 얼마인가", d:"<code>math.ulp(x)</code> 는 x 자리에서 구별할 수 있는 가장 작은 간격입니다(파이썬 3.9 이상). 허용 오차를 감으로 정하는 대신 이 값의 몇 배로 정하면 근거가 생깁니다.", c:"import math\nmath.ulp(1.0)    # 2.220446049250313e-16\nmath.ulp(1e16)   # 2.0  →  1e16 + 1 은 1e16 과 같습니다", l:"python" },
  l13: { t:"1 에 가까운 값은 전용 함수로", d:"아주 작은 x 에서 <code>exp(x) - 1</code> 을 그대로 계산하면 유효 숫자가 대부분 사라집니다. <code>expm1</code> 과 <code>log1p</code> 가 이 구간을 위해 있는 표준 함수입니다. 대부분의 언어 수학 라이브러리에 있습니다.", c:"import math\nmath.exp(1e-12) - 1   # 1.000088900582341e-12  (넷째 자리 아래가 틀림)\nmath.expm1(1e-12)     # 1.0000000000005e-12", l:"python" },

  /* 계산이론 · 복잡도 */
  p02: { t:"빠진 상태를 검사기가 찾게 하기", d:"상태를 <code>Enum</code> 으로 두고 마지막 분기에 <code>assert_never</code> 를 넣으면, 상태를 하나 추가했을 때 처리하지 않은 곳을 mypy 와 pyright 가 오류로 알려 줍니다. 파이썬 3.11 이상입니다.", c:"from typing import assert_never\n\nmatch state:\n    case State.OPEN:   ...\n    case State.CLOSED: ...\n    case _: assert_never(state)", l:"python" },
  p03: { t:"원자 그룹으로 역추적 막기", d:"파이썬 3.11 부터 <code>(?&gt;...)</code> 원자 그룹과 <code>a++</code> 같은 소유 수량자를 씁니다. 한 번 맞춘 부분을 다시 쪼개 보지 않으므로 지수적으로 느려지는 패턴이 즉시 실패로 끝납니다.", c:"import re\nre.fullmatch(r'(?>a+)+b', 'a' * 40)   # 바로 None\n# r'(a+)+b' 로 바꾸면 사실상 끝나지 않습니다", l:"python" },
  p07: { t:"두 배로 늘려 차수를 재기", d:"코드를 못 읽어도 복잡도를 추정할 수 있습니다. 입력을 두 배로 늘려 시간의 비를 재고 <code>log2(비율)</code> 을 구하면 그 값이 지수입니다. 1 이면 O(n), 2 면 O(n²) 근처입니다. 캐시 크기를 넘는 순간에는 값이 튀므로 여러 크기에서 잽니다." },

  /* 자료구조 */
  s02: { t:"슬라이스가 원본을 덮어쓰지 않게", d:"Go 에서 <code>a[:2]</code> 에 <code>append</code> 하면 남은 용량을 쓰느라 원본의 세 번째 값이 바뀝니다. 용량까지 자르는 세 번째 인덱스나 <code>slices.Clip</code>(Go 1.21 이상)을 쓰면 append 가 새 배열을 만듭니다.", c:"a := []int{1, 2, 3}\nb := append(a[:2], 9)     // a 는 [1 2 9] 로 바뀝니다\nc := append(a[:2:2], 7)   // a 는 그대로입니다", l:"go" },
  s04: { t:"나머지 대신 곱셈으로 칸 고르기", d:"버킷 수가 2 의 거듭제곱이면 하위 비트만 쓰게 되어 키가 몰리기 쉽습니다. 피보나치 해싱은 2^64 를 황금비로 나눈 홀수를 곱하고 <b>상위 비트</b>를 씁니다. 나눗셈이 없어 빠르고 연속된 키도 잘 흩어집니다.", c:"// 버킷 수 = 1 << k  (k 는 1 이상)\nsize_t idx = (h * 11400714819323198485ull) >> (64 - k);", l:"cpp" },
  s09: { t:"넣고 빼기를 한 번에", d:"크기를 k 로 유지하는 힙에서는 <code>heappush</code> 뒤 <code>heappop</code> 대신 <code>heappushpop</code> 을 씁니다. 새 값이 최솟값 이하면 힙을 건드리지도 않습니다. 파이썬 3.14 부터는 <code>heappush_max</code> 같은 최대 힙 함수도 공식 제공됩니다.", c:"import heapq\ntop = data[:k]\nheapq.heapify(top)\nfor x in data[k:]:\n    heapq.heappushpop(top, x)   # 가장 큰 k 개만 남습니다", l:"python" },
  s12: { t:"삭제가 필요하면 쿠쿠 필터", d:"기본 블룸 필터는 지울 수 없습니다. 쿠쿠 필터는 비트 대신 짧은 지문을 저장해 <b>삭제</b>를 지원합니다. 넣은 적 없는 값을 지우면 남의 지문이 지워질 수 있으니 실제로 넣은 값만 지웁니다. Redis 는 Bloom 모듈의 <code>CF.*</code> 명령으로 제공합니다.", c:"CF.ADD seen user:42\nCF.EXISTS seen user:42\nCF.DEL seen user:42", l:"bash" },

  /* 알고리즘 */
  a02: { t:"중앙값 하나에 정렬은 과합니다", d:"k 번째 값만 필요하면 선택 알고리즘이 평균 O(n) 입니다. C++ 은 <code>std::nth_element</code>, NumPy 는 <code>np.partition</code> 입니다. k 번째 자리만 제 값이 되고 양쪽은 정렬되지 않은 채 남습니다.", c:"auto mid = v.begin() + v.size() / 2;\nstd::nth_element(v.begin(), mid, v.end());\nint upper_median = *mid;", l:"cpp" },
  a03: { t:"객체 목록도 bisect 로", d:"파이썬 3.10 부터 <code>bisect</code> 가 <code>key</code> 를 받습니다. 키만 모은 배열을 따로 만들지 않아도 됩니다. <code>key</code> 는 목록의 원소에만 적용되므로 찾는 값은 이미 변환된 값을 넣습니다.", c:"from bisect import bisect_left\ni = bisect_left(events, since, key=lambda e: e.ts)\nrecent = events[i:]          # events 는 ts 순으로 정렬돼 있어야 합니다", l:"python" },
  a06: { t:"표준 라이브러리에 위상 정렬이 있습니다", d:"파이썬 3.9 의 <code>graphlib</code> 은 순환이 있으면 <code>CycleError</code> 를 내고, 지금 동시에 실행할 수 있는 작업 묶음도 알려 줍니다. 병렬 빌드 순서를 짤 때 그대로 쓸 수 있습니다.", c:"from graphlib import TopologicalSorter\nts = TopologicalSorter({'app': {'lib', 'ui'}, 'ui': {'lib'}})\nts.prepare()\nwhile ts.is_active():\n    batch = ts.get_ready()     # ('lib',) → ('ui',) → ('app',)\n    ts.done(*batch)", l:"python" },
  a11: { t:"내장 검색이 이미 똑똑합니다", d:"CPython 3.10 부터 <code>in</code> 과 <code>str.find</code> 는 긴 입력에서 Two-Way 알고리즘을 씁니다. 그 구간에서는 최악의 경우도 선형이라 단순 검색을 위해 KMP 를 직접 짤 이유가 거의 없습니다. KMP 는 실패 함수 자체가 필요한 문제에서 씁니다." },
  a12: { t:"정렬로 섞으면 치우칩니다", d:"<code>sort(() =&gt; Math.random() - 0.5)</code> 는 비교 결과가 매번 달라 순열이 고르게 나오지 않습니다. 피셔-예이츠는 O(n) 이고 모든 순열의 확률이 같습니다.", c:"for (let i = a.length - 1; i > 0; i--) {\n  const j = Math.floor(Math.random() * (i + 1));\n  [a[i], a[j]] = [a[j], a[i]];\n}", l:"js" },
  a23: { t:"정수 제곱근은 isqrt", d:"<code>int(n ** 0.5)</code> 는 큰 수에서 반올림 때문에 1 크게 나올 수 있습니다. <code>math.isqrt</code>(파이썬 3.8 이상)는 정수로만 계산해 항상 정확합니다.", c:"import math\nn = (10**8 + 7) ** 2 - 1\nint(n ** 0.5)    # 100000007  (틀림)\nmath.isqrt(n)    # 100000006", l:"python" },

  /* 컴퓨터구조 */
  h03: { t:"자바는 넘치면 예외를 내게 할 수 있습니다", d:"자바의 정수 연산은 조용히 넘칩니다. <code>Math.addExact</code> · <code>multiplyExact</code> · <code>toIntExact</code>(자바 8 이상)는 넘치는 순간 <code>ArithmeticException</code> 을 냅니다. 금액과 크기 계산에 먼저 적용합니다.", c:"int total = Math.multiplyExact(price, qty);\nint size  = Math.toIntExact(file.length());", l:"java" },
  h04: { t:"실제 비트를 눈으로 보기", d:"10진 출력은 반올림된 모습입니다. 16진 부동소수점 표기는 저장된 값을 그대로 보여 주고 다시 읽어도 한 비트도 달라지지 않습니다. C 의 <code>printf(\"%a\")</code> 도 같은 표기입니다.", c:"(0.1).hex()                             # '0x1.999999999999ap-4'\nfloat.fromhex('0x1.999999999999ap-4')   # 0.1", l:"python" },
  h06: { t:"변수 이름이 달린 어셈블리", d:"GCC 의 <code>-fverbose-asm</code> 은 어셈블리 옆에 변수 이름과 원본 코드를 주석으로 붙입니다. 레지스터가 무엇을 담고 있는지 추측하지 않아도 됩니다. 인텔 표기는 x86 에서만 됩니다.", c:"gcc -O2 -S -fverbose-asm -masm=intel main.c -o main.s", l:"bash" },
  h08: { t:"내 CPU 의 캐시 지도 그리기", d:"<code>hwloc</code> 의 <code>lstopo</code> 는 어떤 코어가 어떤 L2 · L3 를 나눠 쓰는지 그림으로 보여 줍니다. 캐시 라인 크기는 64 로 가정하지 말고 <code>getconf</code> 로 확인합니다. 애플 실리콘은 128 바이트입니다.", c:"lstopo-no-graphics\ngetconf LEVEL1_DCACHE_LINESIZE     # 리눅스(glibc)", l:"bash" },
  h09: { t:"필요한 구간에만 큰 페이지", d:"거대 페이지를 시스템 전체에 켜면 메모리 낭비와 지연이 생길 수 있습니다. 설정을 <code>madvise</code> 로 두고 큰 배열에만 요청하면 TLB 미스를 줄이면서 부작용을 막습니다. 적용 여부는 <code>/proc/PID/smaps</code> 의 AnonHugePages 로 봅니다.", c:"// /sys/kernel/mm/transparent_hugepage/enabled 가 madvise 또는 always\nmadvise(buf, len, MADV_HUGEPAGE);", l:"c" },
  h11: { t:"SSD 수명을 숫자로 보기", d:"NVMe 장치는 스스로 마모율을 기록합니다. <code>percentage_used</code> 는 제조사 기준 수명을 얼마나 썼는지이고 100 을 넘을 수도 있습니다. <code>data_units_written</code> 을 주기적으로 기록하면 교체 시점을 예측할 수 있습니다.", c:"sudo nvme smart-log /dev/nvme0", l:"bash" },

  /* 운영체제 */
  o06: { t:"파일이 캐시에 올라와 있는지 보기", d:"<code>util-linux</code> 의 <code>fincore</code> 는 파일의 몇 페이지가 메모리에 있는지 알려 줍니다. 두 번째 실행만 빠른 이유를 추측 대신 확인할 수 있고, 성능 측정 전에 상태를 맞추는 데도 씁니다.", c:"fincore data.db      # RES · PAGES · SIZE · FILE", l:"bash" },
  o09: { t:"복사하지 않는 복사", d:"Btrfs 와 reflink 를 켠 XFS 에서는 파일 복사가 데이터 블록을 공유합니다. 큰 파일도 거의 즉시 끝나고, 나중에 고친 부분만 따로 저장됩니다. 지원하지 않는 파일 시스템이면 <code>auto</code> 가 일반 복사로 넘어갑니다.", c:"cp --reflink=auto disk.img disk-test.img", l:"bash" },
  o10: { t:"한 연결에 모두 깨어나지 않게", d:"여러 프로세스가 각자의 epoll 로 같은 리슨 소켓을 기다리면 연결 하나에 여럿이 깨어납니다. 리눅스 4.5 의 <code>EPOLLEXCLUSIVE</code> 는 전부가 아니라 일부(하나 이상)만 깨웁니다. <code>EPOLL_CTL_ADD</code> 로 등록할 때만 쓸 수 있습니다.", c:"struct epoll_event ev = { .events = EPOLLIN | EPOLLEXCLUSIVE, .data.fd = lfd };\nepoll_ctl(epfd, EPOLL_CTL_ADD, lfd, &ev);", l:"c" },
  o12: { t:"도커 없이 자원 제한 걸기", d:"cgroup 은 컨테이너 전용이 아닙니다. systemd 를 쓰는 리눅스라면 명령 하나에 바로 상한을 걸 수 있습니다. 메모리를 많이 쓰는 배치나 빌드를 운영 서버에서 돌릴 때 유용합니다.", c:"sudo systemd-run --scope -p MemoryMax=500M -p CPUQuota=50% ./batch.sh", l:"bash" },

  /* 네트워크 */
  n04: { t:"죽은 연결을 더 빨리 포기하기", d:"상대가 말없이 사라지면 보낸 데이터의 재전송이 기본 설정에서 15분 안팎까지 이어집니다. keepalive 는 보낼 데이터가 없을 때만 동작하므로 이 경우를 못 줄입니다. 리눅스의 <code>TCP_USER_TIMEOUT</code> 이 이 시간을 정합니다.", c:"unsigned int ms = 20000;\nsetsockopt(fd, IPPROTO_TCP, TCP_USER_TIMEOUT, &ms, sizeof ms);", l:"c" },
  n06: { t:"HTTP/3 지원을 DNS 가 알려 줍니다", d:"원래는 한 번 접속해 <code>Alt-Svc</code> 헤더를 받아야 HTTP/3 를 쓸 수 있습니다. HTTPS 레코드(RFC 9460, 타입 65)는 DNS 응답에 지원 프로토콜을 담아 첫 접속부터 QUIC 를 쓰게 합니다.", c:"dig +short cloudflare.com TYPE65", l:"bash" },
  n07: { t:"dig 는 되는데 앱은 안 될 때", d:"<code>dig</code> 는 DNS 서버에 직접 묻습니다. 앱은 대개 <code>/etc/hosts</code> 와 <code>nsswitch.conf</code> 를 거칩니다. <code>getent</code> 는 앱과 같은 경로로 조회하므로 두 결과를 비교하면 원인이 어느 쪽인지 갈립니다.", c:"dig +short example.com\ngetent ahosts example.com", l:"bash" },
  n08: { t:"만료된 캐시로 먼저 응답하기", d:"<code>stale-while-revalidate</code>(RFC 5861)는 만료 뒤에도 정해진 시간 동안 옛 응답을 바로 주고 뒤에서 새로 받아 옵니다. 만료 순간에 걸린 사용자만 느려지는 문제가 사라집니다.", c:"Cache-Control: max-age=60, stale-while-revalidate=600", l:"text" },
  n09: { t:"내 TLS 트래픽을 풀어서 보기", d:"curl · Chrome · Firefox 는 <code>SSLKEYLOGFILE</code> 에 세션 키를 남깁니다. Wireshark 의 TLS 설정에 이 파일을 지정하면 암호화된 패킷이 평문으로 보입니다. 이 파일이 있으면 누구나 풀 수 있으니 확인 뒤 지웁니다.", c:"SSLKEYLOGFILE=./keys.log curl https://example.com/", l:"bash" },
  n12: { t:"느린 네트워크를 내 PC 에서 만들기", d:"리눅스의 <code>netem</code> 은 지연과 손실을 일부러 넣습니다. 로컬에서만 빠른 코드를 배포 전에 걸러 냅니다. <code>lo</code> 는 갈 때와 올 때 모두 적용되어 왕복 지연이 두 배가 됩니다.", c:"sudo tc qdisc add dev lo root netem delay 50ms loss 1%\n# 테스트 뒤 되돌리기\nsudo tc qdisc del dev lo root", l:"bash" },
  n13: { t:"도메인은 그대로, 서버만 바꿔 접속", d:"curl 의 <code>--connect-to</code> 는 Host 헤더와 인증서 검증을 원래 도메인으로 둔 채 다른 서버에 접속합니다. IP 를 적어야 하는 <code>--resolve</code> 와 달리 호스트 이름을 쓸 수 있어 새 로드밸런서를 DNS 전환 전에 확인하기 좋습니다.", c:"curl -v --connect-to example.com:443:new-lb.example.net:443 https://example.com/", l:"bash" },

  /* 언어 · 컴파일러 */
  c01: { t:"중간 결과물을 전부 남기기", d:"GCC 와 Clang 의 <code>-save-temps</code> 는 전처리 결과(<code>.i</code>), 어셈블리(<code>.s</code>), 목적 파일(<code>.o</code>)을 지우지 않고 남깁니다. 매크로가 이상하게 펼쳐질 때 <code>.i</code> 파일을 보면 바로 풀립니다.", c:"gcc -save-temps main.c -o app\nls main.*", l:"bash" },
  c07: { t:"실행 파일이 왜 큰지 링커에게 묻기", d:"링커 맵 파일에는 어떤 목적 파일이 얼마를 차지하고 왜 포함됐는지가 적힙니다. 함수별로 섹션을 나누고 <code>--gc-sections</code> 를 주면 아무도 부르지 않는 함수가 빠집니다. GNU ld 기준입니다.", c:"gcc -ffunction-sections -fdata-sections main.c \\\n    -Wl,--gc-sections -Wl,-Map=app.map -o app", l:"bash" },
  c08: { t:"느려지지 않는 실행 추적", d:"<code>sys.settrace</code> 는 모든 줄에 비용을 더합니다. 파이썬 3.12 의 <code>sys.monitoring</code>(PEP 669)은 원하는 이벤트만 켜고, 콜백이 <code>DISABLE</code> 을 돌려주면 그 자리는 더 부르지 않습니다. 커버리지 도구가 빨라진 이유입니다." },
  c09: { t:"JIT 가 무엇을 컴파일했는지 보기", d:"자바는 옵션 하나로 컴파일된 메서드와 단계를 출력합니다. 줄에 <code>made not entrant</code> 가 보이면 가정이 깨졌거나 더 높은 단계의 코드로 교체되어 옛 코드가 버려진 것입니다. 벤치마크 도중 계속 나오면 아직 예열이 끝나지 않았습니다.", c:"java -XX:+PrintCompilation -jar app.jar", l:"bash" },
  c11: { t:"검사기가 추론한 타입 물어보기", d:"타입 오류가 이해되지 않을 때 <code>reveal_type(x)</code> 을 끼워 넣으면 mypy 와 pyright 가 그 자리에서 추론한 타입을 출력합니다. 파이썬 3.11 부터는 <code>typing</code> 에서 가져와 실행도 할 수 있습니다.", c:"from typing import reveal_type\nrows = {k: len(v) for k, v in groups.items()}\nreveal_type(rows)", l:"python" },

  /* 보안 */
  k02: { t:"파일 해시 반복문은 이제 필요 없습니다", d:"파이썬 3.11 의 <code>hashlib.file_digest</code> 가 파일을 조각으로 나눠 읽는 일을 대신합니다. 파일은 바이너리 모드로 열어야 합니다.", c:"import hashlib\nwith open(path, 'rb') as f:\n    digest = hashlib.file_digest(f, 'sha256').hexdigest()", l:"python" },
  k05: { t:"훔쳐 갈 수 없는 SSH 키", d:"OpenSSH 8.2 부터 FIDO2 보안 키에 묶인 SSH 키를 만들 수 있습니다. 개인키 파일이 유출돼도 하드웨어 키를 꽂고 만지지 않으면 로그인되지 않습니다. 서버의 OpenSSH 도 8.2 이상이어야 합니다.", c:"ssh-keygen -t ed25519-sk -C laptop", l:"bash" },
  k06: { t:"SSH 키로 파일과 커밋에 서명", d:"GPG 를 새로 배우지 않아도 됩니다. OpenSSH 8.1 이상은 이미 쓰는 SSH 키로 파일에 서명하고, Git 2.34 이상은 같은 키로 커밋에 서명합니다.", c:"ssh-keygen -Y sign -f ~/.ssh/id_ed25519 -n file release.tar.gz\ngit config gpg.format ssh\ngit config user.signingkey ~/.ssh/id_ed25519.pub\ngit commit -S -m '서명된 커밋'", l:"bash" },
  k08: { t:"이름만으로 강해지는 쿠키", d:"쿠키 이름을 <code>__Host-</code> 로 시작하면 브라우저가 Secure 이고 Path 가 / 이며 Domain 이 없는 쿠키만 받습니다. 뚫린 하위 도메인이 세션 쿠키를 덮어쓰는 공격을 막습니다.", c:"Set-Cookie: __Host-sid=abc123; Path=/; Secure; HttpOnly; SameSite=Lax", l:"text" },
  k09: { t:"innerHTML 자체를 막기", d:"Trusted Types 를 켜면 지원하는 브라우저는 <code>innerHTML</code> 같은 위험한 자리에 문자열을 넣는 코드를 오류로 막습니다. 먼저 Report-Only 헤더로 켜서 걸리는 곳을 모은 뒤 적용합니다.", c:"Content-Security-Policy-Report-Only: require-trusted-types-for 'script'; report-uri /csp", l:"text" },
  k12: { t:"설치한 패키지의 서명 확인", d:"<code>npm audit</code> 은 알려진 취약점만 봅니다. <code>npm audit signatures</code> 는 받은 패키지가 레지스트리가 서명한 것과 같은지, 출처 증명이 있으면 그것까지 검증합니다. CI 에 한 줄 추가하면 됩니다.", c:"npm ci\nnpm audit signatures", l:"bash" },
  k13: { t:"취약점을 알려 줄 창구 만들기", d:"발견한 사람이 연락할 곳을 몰라 공개해 버리는 일이 있습니다. RFC 9116 의 <code>security.txt</code> 를 정해진 위치에 두면 됩니다. <code>Contact</code> 와 <code>Expires</code> 는 필수 항목입니다.", c:"# https://example.com/.well-known/security.txt\nContact: mailto:security@example.com\nExpires: 2027-06-30T00:00:00Z", l:"text" },

  /* 동시성 · 분산 */
  d05: { t:"하나가 실패하면 나머지도 정리", d:"<code>asyncio.gather</code> 는 기본값에서 하나가 실패해도 나머지 작업을 계속 돌립니다. 파이썬 3.11 의 <code>TaskGroup</code> 은 나머지를 취소하고 모두 끝난 뒤에 예외를 묶어 올립니다. 떠도는 작업이 남지 않습니다.", c:"async with asyncio.TaskGroup() as tg:\n    user   = tg.create_task(load_user(uid))\n    orders = tg.create_task(load_orders(uid))\nprint(user.result(), orders.result())", l:"python" },
  d06: { t:"네트워크 장애를 테스트에 넣기", d:"Toxiproxy 는 앱과 DB 사이에 끼는 프록시로 지연 · 끊김 · 대역폭 제한을 명령으로 켜고 끕니다. 타임아웃과 재시도가 정말 동작하는지 통합 테스트에서 확인할 수 있습니다.", c:"toxiproxy-cli create -l localhost:26379 -u localhost:6379 redis\ntoxiproxy-cli toxic add -t latency -a latency=1000 redis", l:"bash" },
  d10: { t:"링 없이 같은 효과 — 랑데부 해싱", d:"노드마다 키와 섞은 점수를 구해 가장 높은 노드를 고릅니다. 노드가 빠지면 그 노드의 키만 옮겨 가고, 가상 노드도 정렬된 링도 필요 없습니다. 점수가 2등인 노드가 자연스럽게 복제본 자리가 됩니다. 노드 수에 비례해 계산하므로 노드가 수십 개일 때 알맞습니다.", c:"import hashlib\ndef pick(key, nodes):\n    return max(nodes, key=lambda n:\n        hashlib.sha256(f'{n}:{key}'.encode()).digest())", l:"python" },
  d13: { t:"느린 꼬리를 자르는 헤지 요청", d:"응답이 p95 시간을 넘기면 다른 복제본에 같은 요청을 하나 더 보내고 먼저 온 답을 씁니다. 추가 요청은 약 5% 뿐인데 p99 가 크게 줄어듭니다. 구글의 “The Tail at Scale” 논문이 소개한 방법이고, <b>멱등한 읽기</b>에만 씁니다." },

  /* 소프트웨어 공학 */
  e08: { t:"예시 대신 성질을 테스트", d:"속성 기반 테스트는 입력을 직접 적지 않고 언제나 참이어야 할 성질을 적습니다. Hypothesis 가 입력을 수백 개 만들고, 실패하면 가장 작은 반례로 줄여 보여 줍니다. 인코딩과 디코딩처럼 왕복하는 코드에 특히 잘 맞습니다.", c:"from hypothesis import given, strategies as st\n\n@given(st.text())\ndef test_roundtrip(s):\n    assert decode(encode(s)) == s", l:"python" },
  e09: { t:"포맷 커밋을 blame 에서 빼기", d:"전체 포맷을 한 번 돌리면 <code>git blame</code> 이 전부 그 커밋을 가리킵니다. 커밋 해시를 파일에 적어 두면 건너뛰고 진짜 작성자를 보여 줍니다. Git 2.23 이상이고 GitHub 는 이 파일 이름을 자동으로 읽습니다.", c:"git rev-parse HEAD >> .git-blame-ignore-revs     # 방금 만든 포맷 커밋\ngit config blame.ignoreRevsFile .git-blame-ignore-revs", l:"bash" },
  e10: { t:"같은 충돌을 두 번 풀지 않기", d:"<code>rerere</code> 를 켜면 Git 이 충돌을 해결한 방법을 기억했다가 같은 충돌에 자동으로 적용합니다. 긴 브랜치를 여러 번 리베이스할 때 효과가 큽니다. 자동 적용된 결과는 커밋 전에 한 번 확인합니다.", c:"git config --global rerere.enabled true", l:"bash" },
  e12: { t:"그래프의 점에서 트레이스로 바로 가기", d:"엑젬플러는 히스토그램 값에 그 순간의 <code>trace_id</code> 를 붙이는 기능입니다. Grafana 에서 p99 가 튄 점을 누르면 실제로 느렸던 요청의 트레이스가 열립니다. Prometheus 는 기능 플래그를 켜야 저장합니다.", c:"prometheus --enable-feature=exemplar-storage --config.file=prometheus.yml", l:"bash" },
  e13: { t:"리베이스된 PR 의 달라진 점만 보기", d:"강제 푸시된 브랜치는 전체를 다시 읽기 쉽습니다. <code>git range-diff</code>(Git 2.19 이상)는 이전 커밋 묶음과 새 커밋 묶음을 짝지어 바뀐 부분만 보여 줍니다.", c:"git range-diff main old-tip new-tip", l:"bash" },

  /* 머신러닝 */
  m05: { t:"결측치를 채우지 않아도 되는 모델", d:"scikit-learn 의 <code>HistGradientBoosting</code> 은 NaN 을 그대로 받아 어느 쪽 가지로 보낼지 학습합니다. 평균으로 채우면 비어 있다는 사실 자체가 가진 정보가 사라집니다. 구간으로 묶어 계산해 데이터가 많을 때 훨씬 빠릅니다.", c:"from sklearn.ensemble import HistGradientBoostingClassifier\nclf = HistGradientBoostingClassifier(early_stopping=True)\nclf.fit(X_with_nan, y)", l:"python" },
  m08: { t:"직접 만든 역전파 검산", d:"<code>torch.autograd.gradcheck</code> 는 수치 미분과 내 <code>backward</code> 를 비교해 다르면 오류를 냅니다. 배정밀도 입력이 아니면 오차 때문에 실패하므로 <code>float64</code> 로 넣습니다.", c:"import torch\nx = torch.randn(4, 3, dtype=torch.float64, requires_grad=True)\ntorch.autograd.gradcheck(MyFunc.apply, (x,))   # True", l:"python" },
  m09: { t:"클리핑 함수의 반환값을 기록하기", d:"<code>clip_grad_norm_</code> 은 자르기 <b>전</b>의 전체 기울기 크기를 돌려줍니다. 이 값을 로그로 남기면 손실이 튀기 몇 단계 전에 이상을 먼저 볼 수 있습니다.", c:"norm = torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)\nlogger.info('grad_norm=%.3f', norm.item())", l:"python" },
  m11: { t:"어텐션은 내장 함수로", d:"PyTorch 2.0 의 <code>scaled_dot_product_attention</code> 은 입력에 맞춰 메모리를 적게 쓰는 구현을 고릅니다. 식을 그대로 옮긴 코드보다 긴 문장에서 메모리 차이가 큽니다. 드롭아웃은 자동으로 꺼지지 않으므로 평가할 때 0 을 넣습니다.", c:"import torch.nn.functional as F\nout = F.scaled_dot_product_attention(\n    q, k, v, is_causal=True,\n    dropout_p=0.1 if self.training else 0.0)", l:"python" },
  m12: { t:"학습과 운영 데이터가 다른지 묻기", d:"학습 데이터에 0, 운영 데이터에 1 을 붙이고 둘을 구분하는 분류기를 만들어 봅니다. AUC 가 0.5 근처면 분포가 비슷하고, 1 에 가까우면 다릅니다. 이때 중요도가 높은 특성이 달라진 원인입니다. 적대적 검증이라고 부릅니다." },

  /* 로그 · 구조 */
  lg01: { t:"여럿이 한 파일에 덧붙이기", d:"리눅스에서 <code>O_APPEND</code> 로 열면 끝으로 이동하는 일과 쓰기가 한 동작으로 묶여 서로 덮어쓰지 않습니다. 한 줄은 <code>write</code> 한 번으로 씁니다. NFS 에서는 이 보장이 없습니다.", c:"int fd = open(\"app.log\", O_WRONLY | O_CREAT | O_APPEND, 0644);\nwrite(fd, line, len);", l:"c" },
  lg09: { t:"JSON 이 아닌 줄이 섞여도 멈추지 않기", d:"시작 메시지나 스택 트레이스가 섞이면 <code>jq</code> 는 첫 오류에서 멈춥니다. 줄을 글자 그대로 읽은 뒤 <code>fromjson?</code> 로 바꾸면 해석되지 않는 줄만 조용히 건너뜁니다.", c:"jq -cR 'fromjson? | objects | select(.level == \"ERROR\")' app.log", l:"bash" }
};
