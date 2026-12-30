/* 전문가 팁 — 섹션 끝 '이런 방법도 있습니다' 상자 (shared/js/09-book.js 가 그린다)
   { 섹션id: { t:제목, d:설명(HTML), c:코드(선택), l:언어 } } */
window.LX_PRO = {
  /* 설치 */
  st05: { t:"MSBuild 속성 값만 뽑기", d:"SDK 8 부터 빌드하지 않고도 최종 계산된 속성을 출력할 수 있습니다. <code>Directory.Build.props</code> 가 겹쳐 값이 어디서 정해졌는지 헷갈릴 때, CI 스크립트가 버전을 읽어야 할 때 씁니다.", c:"dotnet msbuild App.csproj -getProperty:TargetFramework\ndotnet msbuild App.csproj -getProperty:OutputPath,Version\ndotnet msbuild App.csproj -getItem:PackageReference", l:"bash" },
  st06: { t:"이 패키지는 누가 끌고 왔나", d:"직접 넣지 않은 패키지에 취약점 경고가 뜨면 어느 패키지가 데려왔는지부터 찾습니다. SDK 8.0.400 이상에서 의존 경로를 트리로 보여 줍니다.", c:"dotnet nuget why App.csproj System.Text.Json", l:"bash" },
  st12: { t:"호스트 추적으로 런타임 탐색 과정 보기", d:"설치했는데도 런타임을 못 찾는다고 할 때, <code>dotnet</code> 이 어느 폴더를 어떤 순서로 뒤졌는지 파일로 남길 수 있습니다. 마지막 몇 줄에 거절한 이유가 나옵니다.", c:"$env:COREHOST_TRACE = \"1\"\n$env:COREHOST_TRACEFILE = \"host.txt\"\ndotnet .\\App.dll", l:"powershell" },

  /* C# 기초 */
  c03: { t:"여러 문자를 한 번에 찾는 SearchValues", d:"금지 문자 검사처럼 같은 집합을 되풀이해 찾는다면 .NET 8 의 <code>SearchValues</code> 가 집합에 맞는 벡터 연산을 미리 골라 둡니다. .NET 9 부터는 문자열 목록도 받습니다.", c:"static readonly SearchValues<char> Bad =\n    SearchValues.Create(\"<>:\\\"/\\\\|?*\");\n\nbool ok = !name.AsSpan().ContainsAny(Bad);", l:"csharp" },
  c04: { t:"올 수 없는 갈래에는 전용 예외", d:"모든 경우를 다뤘다고 믿는 switch 의 마지막 갈래에는 <code>UnreachableException</code>(.NET 7+)을 던집니다. 입력 오류와 프로그램의 논리 오류가 로그에서 구분됩니다.", c:"_ => throw new UnreachableException($\"처리하지 않은 상태: {state}\")", l:"csharp" },
  c05: { t:"디버거에 보일 한 줄 정하기", d:"<code>DebuggerDisplay</code> 를 붙이면 목록을 펼치지 않고도 핵심 값이 보입니다. <code>nq</code> 는 문자열의 따옴표를 뺍니다. 실행 동작에는 영향이 없습니다.", c:"[DebuggerDisplay(\"{Name,nq} Lv.{Level} HP={Hp}\")]\npublic class Player { /* ... */ }", l:"csharp" },
  c07: { t:"사전을 한 번만 찾고 값 고치기", d:"개수 세기는 보통 찾기와 넣기로 해시를 두 번 계산합니다. .NET 6 의 <code>CollectionsMarshal</code> 은 값 자리의 참조를 돌려주어 한 번으로 끝냅니다. 참조를 쥔 동안에는 사전에 항목을 넣거나 빼면 안 됩니다.", c:"ref int n = ref CollectionsMarshal\n    .GetValueRefOrAddDefault(counts, key, out _);\nn++;", l:"csharp" },
  c08: { t:"실패한 식을 메시지에 자동으로 담기", d:"<code>CallerArgumentExpression</code>(C# 10)은 호출한 쪽의 식을 문자열로 받습니다. 검사 함수를 직접 만들 때 이름을 따로 넘기지 않아도 됩니다.", c:"static void Require(bool ok,\n    [CallerArgumentExpression(nameof(ok))] string? expr = null)\n{\n    if (!ok) throw new ArgumentException($\"조건 실패: {expr}\");\n}\nRequire(hp > 0);   // 조건 실패: hp > 0", l:"csharp" },
  c09: { t:"구독자 하나의 예외가 나머지를 막지 않게", d:"이벤트는 등록 순서대로 부르다가 하나가 예외를 던지면 뒤의 구독자는 불리지 않습니다. 서로 독립이어야 한다면 목록을 꺼내 하나씩 호출합니다.", c:"foreach (Action<Player> h in Died?.GetInvocationList() ?? [])\n{\n    try { h(this); }\n    catch (Exception e) { log.LogError(e, \"구독자 실패\"); }\n}", l:"csharp" },
  c10: { t:"GroupBy 없이 세고 고르기", d:"그룹을 통째로 만들 필요가 없으면 <code>CountBy</code>·<code>AggregateBy</code>(.NET 9)가 중간 목록 없이 키별 값만 냅니다. 최댓값을 가진 항목은 정렬 대신 <code>MaxBy</code>(.NET 6)로 한 번만 훑습니다.", c:"foreach (var (type, n) in items.CountBy(i => i.Type)) { }\nvar top = players.MaxBy(p => p.Score);", l:"csharp" },
  c11: { t:"나중에 던져도 원래 스택 유지", d:"예외를 저장했다가 다른 자리에서 <code>throw ex</code> 하면 스택이 그 자리로 바뀝니다. <code>ExceptionDispatchInfo</code> 는 처음 발생한 위치를 지킨 채 다시 던집니다.", c:"var saved = ExceptionDispatchInfo.Capture(ex);\n// ... 정리 작업 뒤\nsaved.Throw();", l:"csharp" },
  c14: { t:"세지 않고 개수를 알 수 있을 때만", d:"<code>Count()</code> 는 지연 시퀀스를 끝까지 돌립니다. 확장 메서드 안에서 버퍼 크기만 정하고 싶다면 <code>TryGetNonEnumeratedCount</code>(.NET 6)로 공짜일 때만 받습니다.", c:"var list = source.TryGetNonEnumeratedCount(out var n)\n    ? new List<T>(n) : new List<T>();", l:"csharp" },
  c15: { t:"경과 시간은 시각의 뺄셈이 아닙니다", d:"시계는 동기화로 뒤로 갈 수 있어 <code>UtcNow</code> 두 번의 차이는 음수가 되기도 합니다. <code>TimeProvider</code> 의 타임스탬프는 단조 증가하고 테스트에서 가짜로 바꿀 수도 있습니다(.NET 8+).", c:"long t0 = clock.GetTimestamp();\nWork();\nTimeSpan took = clock.GetElapsedTime(t0);", l:"csharp" },
  c16: { t:"JSON 에 나가는 이름만 따로", d:"외부 API 가 <code>in-progress</code> 같은 값을 요구해도 enum 이름을 바꿀 필요가 없습니다. .NET 9 부터 멤버마다 직렬화 이름을 붙입니다.", c:"[JsonConverter(typeof(JsonStringEnumConverter<OrderState>))]\nenum OrderState\n{\n    [JsonStringEnumMemberName(\"in-progress\")] InProgress = 1,\n}", l:"csharp" },

  /* 고급 */
  a01: { t:"먼저 끝난 것부터 처리하기", d:"<code>Task.WhenAny</code> 를 반복문에서 돌리며 목록에서 빼는 코드는 개수가 늘수록 느려집니다. .NET 9 의 <code>Task.WhenEach</code> 는 끝난 순서대로 흘려 줍니다.", c:"await foreach (var t in Task.WhenEach(tasks))\n    Show(await t);", l:"csharp" },
  a02: { t:"취소 예외를 던지지 않고 기다리기", d:"종료할 때 배경 작업이 끝나기만 기다리면 되는 자리에서는 <code>SuppressThrowing</code>(.NET 8)이 빈 catch 를 없애 줍니다. 결과가 없는 <code>Task</code> 에만 쓸 수 있습니다.", c:"cts.Cancel();\nawait loop.ConfigureAwait(ConfigureAwaitOptions.SuppressThrowing);\nif (loop.IsFaulted) log.LogError(loop.Exception, \"루프 실패\");", l:"csharp" },
  a03: { t:"TaskCompletionSource 의 숨은 함정", d:"기본값으로 만들면 <code>SetResult</code> 를 부른 스레드가 기다리던 쪽 코드를 그대로 이어서 실행합니다. 락을 쥔 채라면 교착이 됩니다. 이 옵션을 항상 붙이는 편이 안전합니다.", c:"var tcs = new TaskCompletionSource<int>(\n    TaskCreationOptions.RunContinuationsAsynchronously);", l:"csharp" },
  a04: { t:"문자열을 만들지 않고 사전 조회", d:"잘라 낸 조각으로 <code>Dictionary&lt;string, T&gt;</code> 를 찾으려고 <code>ToString()</code> 할 필요가 없습니다. .NET 9 의 대체 조회는 Span 을 그대로 키로 받습니다.", c:"var byName = dict.GetAlternateLookup<ReadOnlySpan<char>>();\nif (byName.TryGetValue(line.AsSpan(0, 8), out var v)) Use(v);", l:"csharp" },
  a05: { t:"할당 0 을 테스트로 고정하기", d:"최적화한 경로는 다음 수정에서 조용히 되돌아갑니다. 현재 스레드의 할당량을 재서 단위 테스트로 묶어 두면 회귀를 바로 잡습니다. 첫 호출의 준비 비용은 미리 한 번 불러 뺍니다.", c:"Parse(sample);\nlong before = GC.GetAllocatedBytesForCurrentThread();\nParse(sample);\nAssert.Equal(0, GC.GetAllocatedBytesForCurrentThread() - before);", l:"csharp" },
  a07: { t:"모르는 필드가 오면 실패시키기", d:"설정 파일의 오타는 기본 동작에서 조용히 무시됩니다. .NET 8 부터 정의에 없는 속성을 오류로 만들 수 있습니다. 외부 응답이 아니라 우리가 쓰는 파일에 적합합니다.", c:"[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]\npublic record AppConfig(int Port, string LogDir);", l:"csharp" },
  a08: { t:"리플렉션 없이 비공개 필드 읽기", d:"<code>UnsafeAccessor</code>(.NET 8)는 비공개 멤버 접근을 JIT 이 직접 연결해 리플렉션 비용이 없고 Native AOT 에서도 동작합니다. 라이브러리 내부에 기대는 일이므로 테스트와 우회용으로만 씁니다.", c:"[UnsafeAccessor(UnsafeAccessorKind.Field, Name = \"_hp\")]\nstatic extern ref int Hp(Player p);\n\nHp(player) = 1;", l:"csharp" },
  a10: { t:"런타임 버전끼리 나란히 재기", d:"업그레이드로 얼마나 빨라지는지는 추측할 필요가 없습니다. 프로젝트의 <code>TargetFrameworks</code> 에 둘 다 적고 실행 인자로 비교합니다. <code>[DisassemblyDiagnoser]</code> 를 붙이면 생성된 기계어까지 보여 줍니다.", c:"dotnet run -c Release -f net9.0 -- --filter \"*\" --runtimes net9.0 net10.0", l:"bash" },

  /* Unity */
  u02: { t:"잘못된 인스펙터 값을 입력 순간에 막기", d:"<code>OnValidate</code> 는 에디터에서 값이 바뀔 때마다 불립니다. 범위를 고치고 빠진 참조를 경고하면 플레이 전에 문제가 드러납니다. 빌드된 게임에서는 불리지 않습니다.", c:"void OnValidate()\n{\n    maxHp = Mathf.Max(1, maxHp);\n    if (!muzzle) Debug.LogWarning(\"muzzle 이 비어 있음\", this);\n}", l:"csharp" },
  u03: { t:"스크립트 순서를 코드에 적어 두기", d:"Project Settings 의 실행 순서 목록은 코드 리뷰에서 보이지 않습니다. 속성으로 적으면 의도가 파일에 남습니다. 음수일수록 먼저 실행됩니다.", c:"[DefaultExecutionOrder(-100)]\npublic class GameBootstrap : MonoBehaviour { }", l:"csharp" },
  u12: { t:"두 번째 플레이에서만 이상할 때", d:"도메인 리로드를 끄면 플레이 진입은 빨라지지만 static 값이 이전 플레이 그대로 남습니다. 가장 이른 시점에 직접 초기화하세요.", c:"[RuntimeInitializeOnLoadMethod(\n    RuntimeInitializeLoadType.SubsystemRegistration)]\nstatic void ResetStatics() { Score = 0; Instance = null; }", l:"csharp" },
  g03: { t:"출시 빌드에서도 읽히는 메모리 지표", d:"<code>ProfilerRecorder</code> 는 프로파일러를 연결하지 않고 값을 읽습니다. 일부 메모리 카운터는 Development Build 가 아니어도 동작해 실사용 기기의 수치를 모을 수 있습니다.", c:"var mem = ProfilerRecorder.StartNew(\n    ProfilerCategory.Memory, \"System Used Memory\");\nlong bytes = mem.LastValue;\nmem.Dispose();", l:"csharp" },
  g06: { t:"NativeArray 누수의 범인 찾기", d:"Dispose 를 빠뜨리면 경고만 뜨고 어디서 만들었는지는 나오지 않습니다. 스택 추적을 켜면 할당한 줄이 함께 찍힙니다. 느려지므로 추적할 때만 켭니다.", c:"NativeLeakDetection.Mode =\n    NativeLeakDetectionMode.EnabledWithStackTrace;", l:"csharp" },

  /* 게임 서버 */
  n02: { t:"나쁜 회선을 명령 한 줄로 만들기", d:"사내망에서는 지연과 유실이 재현되지 않습니다. 리눅스 테스트 서버의 네트워크 장치에 직접 지연을 겁니다. 끝나면 <code>del</code> 로 되돌리는 것을 잊지 마세요.", c:"sudo tc qdisc add dev eth0 root netem delay 100ms 20ms loss 1%\nsudo tc qdisc del dev eth0 root", l:"bash" },
  n03: { t:"조용한 연결이 버퍼를 쥐지 않게", d:"접속은 많고 대부분 가만히 있다면 연결마다 잡아 둔 수신 버퍼가 메모리의 큰 몫입니다. 길이 0 으로 먼저 읽으면 데이터가 올 때까지 버퍼 없이 기다립니다.", c:"await socket.ReceiveAsync(Memory<byte>.Empty, ct);\nvar buf = ArrayPool<byte>.Shared.Rent(4096);\nint n = await socket.ReceiveAsync(buf.AsMemory(), ct);", l:"csharp" },
  n13: { t:"죽은 웹소켓을 서버가 먼저 알아내기", d:"기본 KeepAlive 는 신호를 보내기만 하고 답이 없어도 끊지 않습니다. .NET 9 의 <code>KeepAliveTimeout</code> 을 정하면 응답 없는 연결을 스스로 정리합니다.", c:"app.UseWebSockets(new WebSocketOptions\n{\n    KeepAliveInterval = TimeSpan.FromSeconds(15),\n    KeepAliveTimeout = TimeSpan.FromSeconds(10),\n});", l:"csharp" },

  /* ASP.NET Core */
  w03: { t:"느린 쿼리에 출처 새기기", d:"DB 의 느린 쿼리 로그에는 SQL 만 남아 어느 코드인지 알기 어렵습니다. <code>TagWithCallSite</code>(EF Core 6+)는 파일과 줄 번호를 SQL 주석으로 붙입니다. 실행하지 않고 SQL 만 보려면 <code>ToQueryString()</code> 을 씁니다.", c:"var q = db.Players.TagWithCallSite().Where(p => p.Level > 50);\nConsole.WriteLine(q.ToQueryString());", l:"csharp" },
  w05: { t:"예외 종류를 상태 코드로 옮기기", d:"처리기를 따로 만들지 않아도 .NET 9 부터 예외별 상태 코드를 한 곳에서 정할 수 있습니다. 일시적인 장애를 500 이 아닌 503 으로 알리면 호출하는 쪽의 재시도 판단이 정확해집니다.", c:"app.UseExceptionHandler(new ExceptionHandlerOptions\n{\n    StatusCodeSelector = ex => ex is TimeoutException\n        ? StatusCodes.Status503ServiceUnavailable\n        : StatusCodes.Status500InternalServerError,\n});", l:"csharp" },
  w07: { t:"캐시를 묶음으로 무효화하기", d:"관련 키를 전부 기억해 두고 지울 필요가 없습니다. <code>HybridCache</code> 는 저장할 때 붙인 태그로 한 번에 무효화합니다.", c:"await cache.GetOrCreateAsync(\"shop:daily\", LoadAsync,\n    tags: [\"shop\"], cancellationToken: ct);\nawait cache.RemoveByTagAsync(\"shop\", ct);", l:"csharp" },

  /* Blazor */
  b04: { t:"한 컴포넌트의 오류가 화면 전체를 멈추지 않게", d:"처리하지 않은 예외는 Blazor Server 의 회로를 끊습니다. <code>ErrorBoundary</code> 로 감싸면 그 부분만 대체 내용으로 바뀝니다. <code>Recover()</code> 를 부르면 다시 시도합니다.", c:"<ErrorBoundary>\n    <ChildContent><SalesChart /></ChildContent>\n    <ErrorContent>차트를 불러오지 못했습니다.</ErrorContent>\n</ErrorBoundary>", l:"html" },
  b06: { t:"느린 조회는 자리부터 먼저 보내기", d:"정적 서버 렌더링은 <code>OnInitializedAsync</code> 가 끝날 때까지 빈 화면입니다. 스트리밍 렌더링(.NET 8+)을 켜면 로딩 표시를 먼저 보내고 같은 응답으로 내용을 이어 보냅니다. 웹소켓도 WASM 도 필요 없습니다.", c:"@attribute [StreamRendering]", l:"html" },

  /* 엔터프라이즈 · 배치 */
  e05: { t:"추적 없이도 같은 행은 같은 객체로", d:"<code>AsNoTracking</code> 에 Include 를 쓰면 같은 부모가 행마다 새로 만들어집니다. 중복이 많은 조회에서는 아래 메서드가 추적은 끄고 중복만 합칩니다.", c:"var rows = await db.Orders\n    .AsNoTrackingWithIdentityResolution()\n    .Include(o => o.Customer).ToListAsync(ct);", l:"csharp" },
  f06: { t:"파일 하나를 여러 구간에서 동시에 읽기", d:"<code>FileStream</code> 은 위치를 공유해 병렬로 읽을 수 없습니다. <code>RandomAccess</code>(.NET 6)는 위치를 인자로 받으므로 핸들 하나로 구간을 나눠 읽습니다.", c:"using var h = File.OpenHandle(path, options: FileOptions.Asynchronous);\nlong size = RandomAccess.GetLength(h);\nint n = await RandomAccess.ReadAsync(h, buffer, offset, ct);", l:"csharp" },
  f07: { t:"디스크 공간을 먼저 확보하고 쓰기", d:"크기를 아는 파일이라면 미리 자리를 잡습니다. 조각나는 일이 줄고, 공간이 모자라면 절반을 쓴 뒤가 아니라 여는 순간에 실패합니다(.NET 6+).", c:"await using var fs = new FileStream(path, new FileStreamOptions\n{\n    Mode = FileMode.CreateNew, Access = FileAccess.Write,\n    PreallocationSize = totalBytes,\n});", l:"csharp" },

  /* 대규모 */
  k03: { t:"Redis 를 느리게 하는 키 찾기", d:"평균 지표가 멀쩡해도 큰 키 하나가 전체를 멈춥니다. <code>--bigkeys</code> 는 SCAN 으로 훑어 종류별 최대 키를 보여 줍니다. <code>--hotkeys</code> 는 제거 정책이 LFU 계열일 때만 동작합니다.", c:"redis-cli --bigkeys -i 0.01\nredis-cli --latency-history", l:"bash" },
  k06: { t:"처리하다 죽은 소비자의 일 넘겨받기", d:"Redis Stream 에서 읽었지만 ACK 하지 못한 항목은 그 소비자 앞으로 계속 남습니다. Redis 6.2 의 <code>XAUTOCLAIM</code> 은 일정 시간 멈춘 항목을 다른 소비자에게 옮깁니다. 두 번 처리될 수 있으므로 작업은 멱등해야 합니다.", c:"XAUTOCLAIM jobs workers worker-2 60000 0 COUNT 50", l:"bash" },

  /* 데스크톱 */
  d04: { t:"다른 스레드에서 목록에 바로 추가하기", d:"<code>ObservableCollection</code> 은 UI 스레드 밖에서 고치면 예외가 납니다. 매번 Dispatcher 로 보내는 대신 WPF 에 락을 알려 주면 됩니다. 등록은 UI 스레드에서 하고, 고치는 쪽도 같은 락을 잡습니다.", c:"BindingOperations.EnableCollectionSynchronization(Items, _gate);\n// 작업 스레드\nlock (_gate) Items.Add(row);", l:"csharp" },
  d05: { t:"정렬과 필터를 한 번에 적용하기", d:"정렬 조건과 필터를 차례로 바꾸면 그때마다 목록 전체를 다시 계산합니다. <code>DeferRefresh</code> 로 묶으면 블록이 끝날 때 한 번만 갱신합니다.", c:"var view = CollectionViewSource.GetDefaultView(Items);\nusing (view.DeferRefresh())\n{\n    view.SortDescriptions.Clear();\n    view.Filter = o => ((Row)o).Active;\n}", l:"csharp" },
  d07: { t:"읽는 동안에도 쓸 수 있는 SQLite", d:"기본 저널 방식에서는 쓰기와 읽기가 서로를 막습니다. WAL 로 바꾸면 읽기와 쓰기 하나가 동시에 됩니다. 설정은 파일에 남으므로 한 번이면 됩니다. 네트워크 공유 폴더에서는 쓰지 마세요.", c:"PRAGMA journal_mode = WAL;\nPRAGMA busy_timeout = 5000;", l:"sql" },

  /* 도구 */
  t03: { t:"느린 응답은 두 번째 요청으로 앞지르기", d:"재시도는 실패한 뒤에야 움직입니다. 헤징은 응답이 늦으면 같은 요청을 하나 더 보내고 먼저 온 것을 씁니다. <code>Microsoft.Extensions.Http.Resilience</code> 패키지에 있으며, 조회처럼 여러 번 보내도 되는 요청에만 씁니다.", c:"builder.Services.AddHttpClient(\"catalog\")\n    .AddStandardHedgingHandler();", l:"csharp" },
  t04: { t:"CI 에서 멈춘 테스트의 이름 알아내기", d:"테스트가 교착되면 CI 는 시간 초과만 알려 줍니다. VSTest 의 blame 옵션은 정한 시간이 지나면 프로세스를 끝내고 실행 중이던 테스트 이름과 덤프를 남깁니다.", c:"dotnet test --blame-hang-timeout 60s --blame-hang-dump-type mini", l:"bash" },
  t05: { t:"로컬에서는 컨테이너를 다시 쓰기", d:"테스트를 돌릴 때마다 DB 를 새로 띄우는 시간이 아깝다면 재사용을 켭니다. 같은 설정의 컨테이너가 살아 있으면 그대로 붙습니다. 자동으로 지워지지 않으므로 CI 에서는 끕니다.", c:"var db = new PostgreSqlBuilder()\n    .WithImage(\"postgres:17\")\n    .WithReuse(!isCi).Build();", l:"csharp" },
  t07: { t:"취약한 패키지를 복원 단계에서 걸러 내기", d:"SDK 8 부터 <code>dotnet restore</code> 가 알려진 취약점을 NU1901~NU1904 경고로 냅니다. 간접 의존까지 보도록 넓히고, 높음과 심각 두 단계만 오류로 올리는 구성이 실무에서 무난합니다.", c:"<PropertyGroup>\n  <NuGetAuditMode>all</NuGetAuditMode>\n  <WarningsAsErrors>$(WarningsAsErrors);NU1903;NU1904</WarningsAsErrors>\n</PropertyGroup>", l:"xml" },

  /* 심화 */
  z02: { t:"구조체 안에 고정 길이 배열 넣기", d:"<code>InlineArray</code>(C# 12)는 요소를 구조체 안에 그대로 늘어놓아 힙 할당이 없습니다. unsafe 없이 Span 으로 다룰 수 있습니다.", c:"[InlineArray(8)]\nstruct Buffer8 { private int _e0; }\n\nvar b = new Buffer8();\nb[3] = 7;\nSpan<int> s = b;", l:"csharp" },
  z03: { t:"서버 GC 메모리가 예전과 다르게 보인다면", d:".NET 9 부터 서버 GC 는 부하에 맞춰 힙 수를 조절하는 방식(DATAS)이 기본입니다. 메모리는 줄지만 처리량이 떨어지는 워크로드도 있으니, 업그레이드 뒤 느려졌다면 끄고 비교해 보세요.", c:"DOTNET_GCDynamicAdaptationMode=0 dotnet App.dll", l:"bash" },
  z05: { t:"비동기 상태 기계를 풀에서 빌리기", d:"실제로 대기가 걸리는 <code>ValueTask</code> 메서드는 호출마다 상태 객체를 할당합니다. 매우 자주 불리는 자리에 한해 .NET 6 의 풀링 빌더를 붙일 수 있습니다. 결과를 두 번 await 하면 안 된다는 규칙을 더 엄격히 지켜야 합니다.", c:"[AsyncMethodBuilder(typeof(PoolingAsyncValueTaskMethodBuilder<>))]\nasync ValueTask<int> ReadFrameAsync(CancellationToken ct) { /* ... */ }", l:"csharp" },
  z09: { t:"AOT 실행 파일이 큰 이유 들여다보기", d:"어떤 타입과 메서드가 용량을 차지하는지 기록하는 스위치가 있습니다. 만들어진 <code>.mstat</code> 파일은 공개 도구 sizoscope 로 열어 이전 빌드와 비교할 수 있습니다.", c:"dotnet publish -c Release -r linux-x64 \\\n  -p:PublishAot=true -p:IlcGenerateMstatFile=true", l:"bash" },
  lg01: { t:"로그가 남았는지 테스트하기", d:"ILogger 를 목으로 만들면 확장 메서드 때문에 검증이 번거롭습니다. <code>Microsoft.Extensions.Diagnostics.Testing</code> 패키지의 <code>FakeLogger</code> 는 남은 기록을 그대로 꺼내 줍니다.", c:"var log = new FakeLogger<OrderService>();\nnew OrderService(log).Cancel(7);\nAssert.Equal(LogLevel.Warning, log.LatestRecord.Level);", l:"csharp" },
};
