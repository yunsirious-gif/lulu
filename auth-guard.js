// 페이지 진입 가드 — 세션 없으면 login으로 리다이렉트.
// admin 전용 페이지면 role 검사. 우상단에 사용자 + 로그아웃 버튼 자동 삽입.
(async function authGuard(){
  // 옵션: data-require-role 속성으로 페이지에 명시 가능 (<body data-require-role="admin">)
  const requireRole = document.body.dataset.requireRole || null;
  // 사이드패널(iframe ?mode=panel) 모드 — 부모(상위 윈도우)의 인증 컨텍스트를 신뢰
  const isPanelMode = new URLSearchParams(location.search).get('mode') === 'panel';

  const info = await getSessionInfo();
  if (!info){
    if (isPanelMode){
      // 패널 안에서 login.html로 튀면 어색 — 부모에서 핸들링
      document.body.innerHTML = '<div style="padding:24px;font-family:inherit;color:#991b1b">세션이 만료됐습니다. 페이지를 새로고침해주세요.</div>';
      return;
    }
    location.replace('login.html');
    return;
  }
  // 승인 대기 (pending) — 대시보드 접근 차단하고 안내 화면만 표시
  if (info.role === 'pending'){
    // body 내용만 교체. documentElement를 통째로 갈아엎으면 이미 로드된 sb/JS가 날아감.
    // innerHTML로 넣은 <script>는 실행되지 않으므로 핸들러는 코드에서 직접 등록한다.
    const dept = (info.user && info.user.user_metadata && info.user.user_metadata.department) || '-';
    document.title = '승인 대기 중 — 부산항 물량 대시보드';
    document.body.className = 'pending-body';
    document.body.innerHTML = `
      <main class="pending-wrap">
        <div class="pending-card">
          <div class="pending-icon">⏳</div>
          <h1 class="pending-title">관리자 승인 대기 중</h1>
          <p class="pending-sub">가입 신청을 접수했습니다.<br>관리자가 권한을 승인하면 즉시 이용 가능합니다.</p>
          <div class="pending-info">
            <div><span>성함</span><b>${info.name || '-'}</b></div>
            <div><span>부서</span><b>${dept}</b></div>
            <div><span>아이디</span><b>${info.email}</b></div>
          </div>
          <button id="pendingLogout" class="pending-btn">로그아웃</button>
          <p class="pending-note">승인 문의: 영업팀 시리 계장</p>
        </div>
      </main>
    `;
    document.getElementById('pendingLogout').addEventListener('click', async () => {
      const btn = document.getElementById('pendingLogout');
      btn.disabled = true;
      btn.textContent = '로그아웃 중...';
      // signOut은 sb.auth.signOut() 실패 시에도 localStorage를 청소하고 login.html로 redirect
      if (typeof signOut === 'function'){
        await signOut();
      } else {
        // 안전망 — supabase-config.js가 로드 안 된 비정상 상태
        try { if (typeof clearAuthStorage === 'function') clearAuthStorage(); } catch (e) {}
        location.replace('login.html');
      }
    });
    return;
  }
  if (requireRole && info.role !== requireRole){
    if (isPanelMode){
      document.body.innerHTML = '<div style="padding:24px;font-family:inherit;color:#991b1b">관리자 권한이 필요합니다.</div>';
      return;
    }
    // 권한 없음 — 메인 허브로
    location.replace('index.html');
    return;
  }

  // 우상단 사용자 표시 + 로그아웃 버튼
  function injectUserBadge(){
    if (document.getElementById('userBadge')) return;
    // 패널 모드(iframe 내부)에서는 자체 헤더만 표시 — 외부 badge 안 띄움
    const params = new URLSearchParams(location.search);
    if (params.get('mode') === 'panel') return;

    const wrap = document.createElement('div');
    wrap.id = 'userBadge';
    wrap.innerHTML = `
      <span class="user-role ${info.role==='admin'?'admin':'participant'}">${info.role==='admin'?'관리자':'참여자'}</span>
      <span class="user-email">${info.email}</span>
      <button id="btnLogout" type="button" title="로그아웃">↪ 로그아웃</button>
    `;
    document.body.insertBefore(wrap, document.body.firstChild);
    document.getElementById('btnLogout').addEventListener('click', async () => {
      if (!confirm('로그아웃 하시겠습니까?')) return;
      await signOut();
    });

    // admin이면 사이드패널 트리거 주입 (admin-panel.js 로드 여부와 무관하게 안전하게)
    if (info.role === 'admin' && typeof window.adminPanelInjectTrigger === 'function'){
      window.adminPanelInjectTrigger('admin');
    } else if (info.role === 'admin'){
      // admin-panel.js가 아직 로드 안 됐으면 잠시 후 재시도
      let tries = 0;
      const timer = setInterval(() => {
        tries++;
        if (typeof window.adminPanelInjectTrigger === 'function'){
          window.adminPanelInjectTrigger('admin');
          clearInterval(timer);
        } else if (tries > 20){
          clearInterval(timer);
        }
      }, 100);
    }
  }
  if (document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', injectUserBadge);
  } else {
    injectUserBadge();
  }
})();
