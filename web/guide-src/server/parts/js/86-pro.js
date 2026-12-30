/* 전문가 팁 — 섹션 끝 '이런 방법도 있습니다' 상자 (shared/js/09-book.js 가 그린다)
   { 섹션id: { t:제목, d:설명(HTML), c:코드(선택), l:언어 } } */
window.LX_PRO = {
  /* 시작하기 */
  "w05": { t:"기본 설정을 이미지에서 꺼내기", d:"설정을 처음부터 쓰지 않아도 됩니다. 이미지 안의 기본 설정을 파일로 꺼낸 뒤 고쳐서 마운트하면, 쓰는 버전과 정확히 맞는 출발점이 생깁니다.", c:"docker run --rm nginx cat /etc/nginx/nginx.conf > nginx.conf\ndocker run --rm nginx cat /etc/nginx/conf.d/default.conf > default.conf", l:"bash" },
  "w08": { t:"경로 전체의 권한을 한 번에", d:"403 은 파일이 아니라 상위 폴더 하나에 실행 권한(<code>x</code>)이 없어서 나는 일이 많습니다. <code>namei -l</code> 은 루트부터 파일까지 모든 단계의 소유자와 권한을 한 줄씩 보여 줍니다.", c:"namei -l /var/www/mysite/index.html", l:"bash" },
  "w09": { t:"로그를 바로 대시보드로", d:"수집 시스템이 없어도 GoAccess 하나면 접근 로그에서 상위 URL · 상태 코드 · 방문자 통계를 HTML 한 장으로 뽑을 수 있습니다.", c:"goaccess /var/log/nginx/access.log --log-format=COMBINED -o report.html", l:"bash" },

  /* Nginx */
  "n04": { t:"모르는 도메인은 인증서도 주지 않기", d:"IP 로 직접 들어온 HTTPS 요청에 기본 인증서를 내주면 서버가 가진 도메인이 드러납니다. <code>ssl_reject_handshake</code>(1.19.4+)는 등록하지 않은 이름의 핸드셰이크 자체를 거부하며, 이 블록에는 인증서가 필요 없습니다.", c:"server {\n    listen 443 ssl default_server;\n    ssl_reject_handshake on;\n}", l:"conf" },
  "n08": { t:"앱을 고치지 않고 쿠키 속성 붙이기", d:"오래된 앱이 <code>Secure</code> · <code>SameSite</code> 없이 쿠키를 내보낸다면 프록시에서 덧붙일 수 있습니다. <code>proxy_cookie_flags</code>(1.19.3+)의 <code>~</code> 는 모든 쿠키에 맞는 정규식입니다.", c:"proxy_cookie_flags ~ secure samesite=lax;", l:"conf" },
  "n09": { t:"업스트림 IP 가 바뀌어도 reload 없이", d:"1.27.3 부터 오픈소스 버전에서도 <code>server</code> 의 <code>resolve</code> 를 쓸 수 있습니다. DNS 가 바뀌면 목록을 스스로 갱신하므로 변수로 우회하지 않아도 되고 <code>keepalive</code> 도 그대로 씁니다. 공유 메모리 <code>zone</code> 과 <code>resolver</code> 가 필요합니다.", c:"upstream app {\n    zone app 64k;\n    resolver 127.0.0.11 valid=10s;\n    server app:3000 resolve;\n}", l:"conf" },
  "n18": { t:"실제 트래픽을 새 버전에 복사하기", d:"<code>mirror</code> 는 같은 요청을 뒤에서 한 번 더 보내고 그 응답은 버립니다. 사용자는 옛 버전의 답만 받으므로 전환 전에 새 버전의 오류와 부하를 볼 수 있습니다. 쓰기 요청까지 복사되니 새 버전의 DB 는 분리하세요.", c:"location / {\n    mirror /mirror;\n    proxy_pass http://app;\n}\nlocation = /mirror { internal; proxy_pass http://app_new$request_uri; }", l:"conf" },

  /* Apache */
  "h03": { t:"include 된 파일 목록을 그대로 출력", d:"설정이 어느 파일에서 왔는지 헷갈릴 때 Apache 가 실제로 읽은 파일을 순서대로 보여 주는 옵션입니다. <code>IncludeOptional</code> 이 조용히 빠뜨린 파일도 여기서 드러납니다.", c:"apachectl -t -D DUMP_INCLUDES", l:"bash" },
  "h04": { t:"비슷한 VirtualHost 는 매크로로", d:"도메인만 다른 블록을 복사하지 말고 <code>mod_macro</code>(2.4+)로 틀을 하나 만들면 됩니다. <code>Use</code> 를 도메인 수만큼 적고, <code>DocumentRoot</code> 같은 나머지 지시어도 틀 안에 둡니다.", c:"<Macro Site $name>\n  <VirtualHost *:80>\n    ServerName $name\n  </VirtualHost>\n</Macro>\nUse Site a.example.com", l:"apache" },
  "h05": { t:"rewrite 없이 SPA 새로고침 처리", d:"없는 경로를 첫 페이지로 돌리는 일은 <code>FallbackResource</code>(2.2.16+) 한 줄로 끝납니다. 재작성 규칙보다 읽기 쉽고 루프에 빠질 일도 없습니다.", c:"<Directory /var/www/app>\n  FallbackResource /index.html\n</Directory>", l:"apache" },
  "h06": { t:"지시어 몇 개만 골라 허용하기", d:"<code>AllowOverride</code> 는 묶음 단위로만 허용하지만 <code>AllowOverrideList</code>(2.4+)는 지시어 이름으로 고릅니다. 리다이렉트만 맡기고 나머지는 막을 때 씁니다.", c:"AllowOverride None\nAllowOverrideList Redirect RedirectMatch", l:"apache" },
  "h07": { t:"옮긴 주소 수백 개는 파일로 분리", d:"리다이렉트 목록이 길면 <code>RewriteMap</code> 으로 빼세요. 텍스트 파일은 수정 시각을 보고 다시 읽으므로 목록만 고쳐도 반영됩니다. 서버 · VirtualHost 설정에서만 쓸 수 있고 <code>.htaccess</code> 에서는 선언할 수 없습니다.", c:"RewriteEngine On\nRewriteMap moved \"txt:/etc/apache2/moved.txt\"\nRewriteCond ${moved:$1} ^(.+)$\nRewriteRule ^/(.*)$ %1 [R=301,L]", l:"apache" },
  "h09": { t:"certbot 없이 인증서 발급", d:"<code>mod_md</code>(2.4.30+)를 켜면 Apache 가 ACME 로 인증서를 받고 갱신까지 합니다. 새 인증서는 다음 reload 때 적용되므로 주기적인 graceful 재시작을 함께 걸어 둡니다.", c:"MDomain example.com\nMDCertificateAgreement accepted\n<VirtualHost *:443>\n  ServerName example.com\n  SSLEngine on\n</VirtualHost>", l:"apache" },

  /* Tomcat */
  "t03": { t:"server.xml 에 시스템 속성 넣기", d:"<code>server.xml</code> 은 <code>${이름}</code> 자리를 자바 시스템 속성으로 채웁니다. 환경마다 파일을 따로 두지 않고 <code>-D</code> 값만 바꾸면 됩니다.", c:"<!-- setenv.sh: CATALINA_OPTS=\"$CATALINA_OPTS -Dhttp.port=8081\" -->\n<Connector port=\"${http.port}\" protocol=\"HTTP/1.1\" />", l:"xml" },
  "t06": { t:"톰캣 스레드 지표가 안 보일 때", d:"Spring Boot 는 내장 톰캣의 MBean 등록을 기본으로 꺼 둡니다. 이 값을 켜야 Actuator 에 <code>tomcat.threads.busy</code> 같은 스레드 풀 지표가 나옵니다.", c:"server.tomcat.mbeanregistry.enabled=true", l:"properties" },
  "t08": { t:"세션 쿠키에 SameSite 붙이기", d:"<code>JSESSIONID</code> 의 SameSite 는 <code>context.xml</code> 의 쿠키 처리기에서 정합니다(8.5.42 · 9.0.21 이상). 앱 코드를 고칠 필요가 없습니다.", c:"<Context>\n  <CookieProcessor sameSiteCookies=\"lax\" />\n</Context>", l:"xml" },
  "t16": { t:"멈춘 스레드를 톰캣이 직접 신고", d:"요청이 정해진 초를 넘기면 그 스레드의 스택을 로그에 남기는 밸브가 들어 있습니다. 현장에서 스레드 덤프를 뜰 틈을 놓쳐도 어느 코드에서 멈췄는지 남습니다.", c:"<Valve className=\"org.apache.catalina.valves.StuckThreadDetectionValve\"\n       threshold=\"30\" />", l:"xml" },

  /* Caddy */
  "c03": { t:"환경 변수에 기본값 주기", d:"Caddyfile 의 <code>{$이름:기본값}</code> 은 파일을 읽을 때 환경 변수로 바뀝니다. 개발은 localhost, 운영은 도메인으로 같은 파일을 씁니다.", c:"{$SITE:localhost} {\n    reverse_proxy {$APP:127.0.0.1:3000}\n}", l:"caddy" },
  "c04": { t:"컨테이너 수가 변해도 자동 반영", d:"<code>dynamic a</code> 는 DNS A 레코드를 주기적으로 다시 조회해 업스트림 목록을 만듭니다. 컨테이너를 늘리거나 줄여도 Caddyfile 을 고치지 않습니다.", c:"reverse_proxy {\n    dynamic a app 3000\n}", l:"caddy" },
  "c05": { t:"고객 도메인마다 자동으로 인증서 받기", d:"도메인을 미리 모르는 서비스라면 on-demand TLS 를 씁니다. 사이트 블록의 <code>tls</code> 안에 <code>on_demand</code> 를 적으면 첫 접속 때 발급하며, <code>ask</code> 주소가 200 을 돌려준 도메인만 허용합니다. <code>ask</code> 없이 열면 남이 발급을 남용할 수 있습니다.", c:"{\n    on_demand_tls {\n        ask http://127.0.0.1:9123/check\n    }\n}", l:"caddy" },

  /* TLS */
  "s02": { t:"0-RTT 는 조회 요청에만", d:"TLS 1.3 의 0-RTT 는 재접속 때 왕복을 없애지만, 가로챈 요청을 다시 보내는 재전송 공격에 약합니다. 켠다면 앱에 표시를 넘기고 변경 요청은 <code>425 Too Early</code> 로 돌려보내야 합니다.", c:"ssl_early_data on;\nproxy_set_header Early-Data $ssl_early_data;", l:"conf" },
  "s03": { t:"발급할 수 있는 기관을 DNS 로 제한", d:"CAA 레코드를 두면 적어 둔 인증 기관만 내 도메인의 인증서를 발급할 수 있습니다. 공인 기관은 발급 전에 이 레코드를 반드시 확인합니다.", c:"example.com.  IN  CAA  0 issue \"letsencrypt.org\"", l:"text" },
  "s04": { t:"DNS 권한을 넘기지 않고 DNS-01 쓰기", d:"와일드카드 인증서에는 DNS 검증이 필요하지만 서버에 본 도메인의 DNS 키를 두는 것은 위험합니다. 검증용 이름만 다른 존으로 CNAME 위임하면 그 존의 키만 있으면 됩니다.", c:"_acme-challenge.example.com.  IN  CNAME  example-com.acme.example.net.", l:"text" },
  "s09": { t:"암호 스위트 문자열을 풀어서 보기", d:"설정에 적은 문자열이 실제로 어떤 스위트가 되는지는 적용 전에 확인할 수 있습니다. 서버에 깔린 OpenSSL 버전 기준으로 풀어 줍니다.", c:"openssl ciphers -v 'ECDHE+AESGCM:ECDHE+CHACHA20'", l:"bash" },

  /* 언어별 배포 */
  "l05": { t:"워커가 이유 없이 재시작될 때", d:"Gunicorn 워커는 임시 파일로 살아 있음을 알립니다. <code>/tmp</code> 가 느린 디스크면 이 확인이 막혀 워커가 멈춘 것으로 오인될 수 있으니, 메모리 파일 시스템으로 옮깁니다. 컨테이너에서 효과가 큽니다.", c:"gunicorn app:app --worker-tmp-dir /dev/shm", l:"bash" },
  "l12": { t:"유닛 파일의 보안 점수 매기기", d:"systemd 는 서비스가 얼마나 격리돼 있는지 항목별로 채점해 줍니다. 노출이 큰 항목부터 유닛 파일에 한 줄씩 더해 가면 됩니다.", c:"systemd-analyze security myapp.service", l:"bash" },
  "l13": { t:"포트를 systemd 가 대신 잡게 하기", d:"소켓 유닛을 쓰면 systemd 가 포트를 열어 앱에 넘깁니다. 앱은 일반 계정이어도 80 을 쓸 수 있고, 앱을 재시작하는 동안 들어온 접속은 거부되지 않고 대기합니다. 앱이 넘겨받은 소켓을 지원해야 하며 Gunicorn 은 지원합니다.", c:"# /etc/systemd/system/myapp.socket\n[Socket]\nListenStream=80\n\n[Install]\nWantedBy=sockets.target", l:"ini" },

  /* 성능 */
  "p09": { t:"accept 대기열이 넘치는지 확인", d:"LISTEN 소켓에서 <code>Recv-Q</code> 는 지금 쌓인 수, <code>Send-Q</code> 는 한도입니다. 커널 값을 올리기 전에 실제로 넘친 적이 있는지 누적 카운터부터 보세요.", c:"ss -lnt\nnstat -az TcpExtListenOverflows TcpExtListenDrops", l:"bash" },
  "p10": { t:"재시작 없이 한도 올리기", d:"<code>prlimit</code> 은 실행 중인 프로세스의 한도를 바로 바꿉니다. 장애 중에 급한 불을 끄는 용도이고, 재시작하면 사라지므로 유닛 파일에도 적어야 합니다.", c:"sudo prlimit --pid 1234 --nofile=65535:65535\ngrep 'open files' /proc/1234/limits", l:"bash" },
  "p12": { t:"부하 도구가 지연을 숨기는 문제", d:"응답을 받아야 다음 요청을 보내는 도구는 서버가 멈춘 동안 요청도 멈춰, 그 구간이 통계에서 빠집니다(coordinated omission). wrk2 는 초당 요청 수를 고정하고 보냈어야 할 시각부터 지연을 잽니다.", c:"# wrk2 로 빌드한 wrk\nwrk -t4 -c100 -d60s -R2000 --latency https://staging.example.com/", l:"bash" },

  /* 로드밸런싱 */
  "b03": { t:"LB 뒤의 특정 서버만 콕 집어 시험", d:"<code>--connect-to</code> 는 접속할 곳만 바꾸고 Host 헤더와 SNI 는 원래 도메인으로 둡니다. hosts 파일을 고치지 않고 한 대씩 확인할 수 있습니다.", c:"curl -v --connect-to example.com:443:10.0.0.12:443 https://example.com/health", l:"bash" },
  "b06": { t:"복귀한 서버에 천천히 보내기", d:"헬스체크를 막 통과한 서버는 캐시와 JIT 가 식어 있습니다. HAProxy 의 <code>slowstart</code> 는 정해진 시간 동안 가중치를 서서히 올립니다.", c:"server app1 10.0.0.11:8080 check slowstart 30s", l:"haproxy" },
  "b10": { t:"복구된 MASTER 가 다시 뺏지 않게", d:"장애가 난 LB 가 살아나면 VIP 를 되가져가며 연결이 한 번 더 끊깁니다. <code>nopreempt</code> 를 쓰면 지금 맡은 쪽이 계속 맡습니다. 이 옵션은 초기 상태가 BACKUP 일 때만 동작하므로 두 대 모두 BACKUP 으로 적습니다.", c:"vrrp_instance VI_1 {\n    state BACKUP\n    nopreempt\n    # interface · virtual_router_id · priority 는 그대로\n}", l:"conf" },

  /* 보안 · 운영 */
  "o03": { t:"사내 IP 는 통과, 밖에서는 비밀번호", d:"Nginx 는 IP 제한과 인증을 함께 쓰면 둘 다 통과해야 합니다. <code>satisfy any</code> 를 적으면 하나만 만족해도 들어갑니다.", c:"# location /admin/ 안에\nsatisfy any;\nallow 10.0.0.0/8;\ndeny all;\nauth_basic \"admin\";\nauth_basic_user_file /etc/nginx/.htpasswd;", l:"conf" },
  "o14": { t:"취약점 제보를 받을 창구 열기", d:"외부 연구자가 구멍을 찾아도 연락할 곳을 모르면 그대로 묻힙니다. 표준(RFC 9116)이 정한 위치에 연락처와 만료일을 적은 파일을 두면 됩니다. 두 항목이 필수입니다.", c:"# https://example.com/.well-known/security.txt\nContact: mailto:security@example.com\nExpires: 2027-12-31T00:00:00Z", l:"text" },

  /* 전문가 */
  "z01": { t:"살아 있는 연결의 재전송과 RTT 보기", d:"<code>ss -ti</code> 는 연결마다 왕복 시간 · 혼잡 창 · 재전송 횟수를 커널에서 바로 읽어 옵니다. 느린 원인이 앱인지 네트워크인지 패킷 캡처 없이 가를 수 있습니다.", c:"ss -ti state established '( sport = :443 )'", l:"bash" },
  "z03": { t:"reload 뒤에 남은 옛 워커 정리", d:"WebSocket 처럼 긴 연결이 있으면 reload 한 뒤에도 옛 워커가 끝나지 않고 메모리에 남습니다. <code>worker_shutdown_timeout</code>(1.11.11+)은 정해진 시간이 지나면 남은 연결을 닫고 워커를 끝냅니다.", c:"# nginx.conf 최상위\nworker_shutdown_timeout 60s;", l:"conf" },
  "z05": { t:"첫 접속부터 HTTP/3 로 안내", d:"<code>Alt-Svc</code> 헤더는 한 번 접속한 뒤에야 HTTP/3 를 알려 줍니다. DNS 의 HTTPS 레코드(RFC 9460)에 지원 프로토콜을 적으면 이를 읽는 브라우저는 첫 접속부터 HTTP/3 를 시도합니다.", c:"example.com.  IN  HTTPS  1 . alpn=\"h3,h2\"", l:"text" },

  /* 쿠버네티스 */
  "d05": { t:"이미지를 받지 않고 내용 확인", d:"태그가 어떤 다이제스트와 CPU 종류를 가리키는지 레지스트리에 직접 물어볼 수 있습니다. ARM 서버에서 <code>exec format error</code> 가 날 때 먼저 볼 곳입니다.", c:"docker buildx imagetools inspect nginx:1.27", l:"bash" },
  "d07": { t:"한 리소스의 이벤트만 따라가기", d:"<code>describe</code> 를 반복하지 않고 이벤트만 실시간으로 볼 수 있습니다. 시간 순으로 정렬돼 나옵니다.", c:"kubectl events --for pod/web-0 --watch", l:"bash" },
  "d08": { t:"바뀌지 않는 ConfigMap 선언", d:"<code>immutable: true</code>(1.21 GA)를 적으면 실수로 고칠 수 없고 kubelet 이 변경을 감시하지 않아 API 서버 부하도 줄어듭니다. 바꿀 때는 이름에 버전을 붙여 새로 만듭니다.", c:"apiVersion: v1\nkind: ConfigMap\nmetadata: { name: app-config-v2 }\nimmutable: true\ndata: { LOG_LEVEL: info }", l:"yaml" },
  "d09": { t:"앱보다 먼저 뜨고 나중에 꺼지는 사이드카", d:"초기화 컨테이너에 <code>restartPolicy: Always</code> 를 주면 정식 사이드카가 됩니다(1.29 부터 기본 활성화). 앱보다 먼저 시작하고 앱이 끝난 뒤 종료되어, 종료 직전 로그나 프록시 연결을 잃지 않습니다.", c:"initContainers:\n- name: log-agent\n  image: fluent/fluent-bit\n  restartPolicy: Always", l:"yaml" },

  /* Kafka */
  "k03": { t:"리밸런싱 때 전부 멈추지 않게", d:"기본 배정 방식은 리밸런싱 동안 모든 파티션을 내려놓습니다. 협력적 방식은 옮길 파티션만 내려놓아 나머지는 계속 처리합니다. Kafka 4.0 이상 브로커라면 새 프로토콜(<code>group.protocol=consumer</code>)도 고려할 만합니다.", c:"partition.assignment.strategy=org.apache.kafka.clients.consumer.CooperativeStickyAssignor", l:"properties" },
  "k04": { t:"마지막 메시지 몇 개만 바로 보기", d:"기본 콘솔 도구는 처음 아니면 끝부터 읽습니다. kcat 은 파티션마다 끝에서 N 개만 읽고 바로 끝낼 수 있어 확인용으로 빠릅니다.", c:"kcat -b localhost:9092 -t orders -C -o -5 -e", l:"bash" },
  "k09": { t:"배포할 때마다 리밸런싱이 도는 문제", d:"컨슈머에 고정 이름을 주면 <code>session.timeout.ms</code> 안에 재시작한 경우 같은 파티션을 그대로 돌려받고 리밸런싱이 일어나지 않습니다. 이름은 인스턴스마다 달라야 합니다.", c:"group.instance.id=order-worker-1\nsession.timeout.ms=60000", l:"properties" },

  /* 확장 · 윈도우 */
  "x04": { t:"큰 키부터 찾기", d:"Redis 가 가끔 멈칫한다면 거대한 키 하나가 원인일 수 있습니다. <code>--bigkeys</code> 는 SCAN 으로 훑으며 자료형별로 가장 큰 키를 알려 줍니다. 레플리카에 대고 돌리면 더 안전합니다.", c:"redis-cli -h replica.internal --bigkeys -i 0.01", l:"bash" },
  "x10": { t:"사용자 수가 아니라 초당 요청을 고정", d:"가상 사용자 수를 고정하면 서버가 느려질 때 요청도 함께 줄어 한계가 가려집니다. k6 의 <code>constant-arrival-rate</code> 는 응답 속도와 무관하게 정해진 비율로 시작합니다.", c:"export const options = { scenarios: { peak: {\n  executor: 'constant-arrival-rate',\n  rate: 500, timeUnit: '1s', duration: '2m',\n  preAllocatedVUs: 200, maxVUs: 1000,\n} } };", l:"javascript" },
  "v02": { t:"포트를 잡은 프로그램 이름까지 보기", d:"<code>netstat</code> 의 PID 를 작업 관리자에서 다시 찾을 필요가 없습니다. PowerShell 은 포트에서 프로세스 이름까지 한 줄로 이어집니다.", c:"Get-Process -Id (Get-NetTCPConnection -LocalPort 8080 -State Listen).OwningProcess", l:"powershell" },
  "v08": { t:"공유기 밖으로 못 나가는 회선 알아보기", d:"공유기 WAN 주소가 <code>100.64.0.0/10</code> 대역이면 통신사가 한 번 더 주소를 나눠 쓰는 회선(CGNAT)입니다. 포트포워딩으로는 열 수 없으니 터널 방식이 답입니다." },

  /* 관측 · 구조 */
  "y04": { t:"지표가 사라진 것도 알림으로", d:"서버가 통째로 사라지면 지표도 없어져 <code>up == 0</code> 조건은 울리지 않습니다. <code>absent()</code> 는 시계열이 없을 때 1 을 돌려주므로 이 빈틈을 막습니다.", c:"absent(up{job=\"api\"})", l:"promql" },
  "y06": { t:"key=value 로그 바로 쪼개기", d:"JSON 이 아니어도 <code>level=info duration=1.2s</code> 형태면 Loki 가 그 자리에서 필드로 나눕니다. 시간 단위도 이해하므로 크기 비교가 됩니다.", c:"{app=\"api\"} | logfmt | duration > 1s", l:"logql" },
  "ps05": { t:"콘솔에서 몰래 바뀐 설정 찾아내기", d:"<code>-detailed-exitcode</code> 를 붙이면 변경이 없으면 0, 오류면 1, 차이가 있으면 2 로 끝납니다. 매일 한 번 CI 로 돌리면 코드와 실제가 어긋난 날을 알 수 있습니다.", c:"terraform plan -detailed-exitcode -lock=false", l:"bash" },
};
