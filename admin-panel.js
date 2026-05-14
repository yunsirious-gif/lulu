// admin-panel.js
// 관리자용 우측 사이드 드로어. auth-guard.js가 admin 사용자에게만 마운트한다.
// admin.html을 iframe(?mode=panel)으로 로드해 기존 기능을 그대로 재사용.
(function(){
  if (window.__adminPanelMounted) return;
  window.__adminPanelMounted = true;

  function injectStyles(){
    if (document.getElementById('admin-panel-style')) return;
    const css = `
.admin-panel-backdrop {
  position: fixed; inset: 0; background: rgba(15,23,42,.42);
  z-index: 1100; opacity: 0; pointer-events: none;
  transition: opacity .2s ease;
}
.admin-panel-backdrop.open { opacity: 1; pointer-events: auto; }
.admin-panel-drawer {
  position: fixed; top: 0; right: 0; height: 100vh;
  width: min(820px, 96vw);
  background: var(--bg, #fff);
  z-index: 1101;
  box-shadow: -8px 0 32px rgba(0,0,0,.18);
  transform: translateX(100%);
  transition: transform .25s ease;
  display: flex; flex-direction: column;
}
.admin-panel-drawer.open { transform: translateX(0); }
.admin-panel-header {
  flex: 0 0 auto;
  display: flex; align-items: center; justify-content: space-between;
  padding: 14px 18px;
  border-bottom: 1px solid var(--border, #e2e8f0);
  background: linear-gradient(180deg, rgba(248,250,252,.95), rgba(248,250,252,1));
}
.admin-panel-header .title {
  font-size: 15px; font-weight: 700; color: var(--text, #0f172a);
  display: flex; align-items: center; gap: 8px;
}
.admin-panel-header .title .role-pill {
  background: var(--bpt, #f87171); color: #fff;
  font-size: 11px; padding: 2px 7px; border-radius: 4px; font-weight: 700;
  letter-spacing: .3px;
}
.admin-panel-header .actions { display: flex; gap: 8px; align-items: center; }
.admin-panel-header button,
.admin-panel-header a.open-full {
  background: transparent;
  border: 1px solid var(--border, #e2e8f0);
  border-radius: 5px;
  padding: 5px 10px;
  font-size: 12px;
  cursor: pointer;
  font-family: inherit;
  color: var(--text, #0f172a);
  text-decoration: none;
}
.admin-panel-header button:hover,
.admin-panel-header a.open-full:hover { background: #f1f5f9; }
.admin-panel-header .close-btn {
  font-size: 18px; padding: 2px 10px; line-height: 1;
}
.admin-panel-body {
  flex: 1; overflow: hidden; background: var(--bg, #fff);
}
.admin-panel-body iframe {
  width: 100%; height: 100%; border: 0; background: #fff;
}
.admin-panel-trigger {
  position: fixed;
  top: 14px;
  right: 280px;
  z-index: 999;
  background: var(--bpt, #f87171);
  color: #fff;
  border: 0;
  border-radius: 6px;
  padding: 8px 14px;
  font-size: 12.5px;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 2px 8px rgba(0,0,0,.15);
  display: inline-flex; align-items: center; gap: 6px;
}
.admin-panel-trigger:hover { filter: brightness(0.95); }
.admin-panel-trigger.in-badge {
  position: static; box-shadow: none;
  padding: 3px 9px; font-size: 11.5px; font-weight: 600;
  border-radius: 4px;
}
@media print { .admin-panel-drawer, .admin-panel-backdrop, .admin-panel-trigger { display: none !important; } }
@media (max-width: 700px) {
  .admin-panel-drawer { width: 100vw; }
  .admin-panel-trigger { right: 14px; top: 100px; }
}
`;
    const tag = document.createElement('style');
    tag.id = 'admin-panel-style';
    tag.textContent = css;
    document.head.appendChild(tag);
  }

  function mountUI(){
    if (document.getElementById('adminPanelDrawer')) return;
    const backdrop = document.createElement('div');
    backdrop.className = 'admin-panel-backdrop';
    backdrop.id = 'adminPanelBackdrop';

    const drawer = document.createElement('div');
    drawer.className = 'admin-panel-drawer';
    drawer.id = 'adminPanelDrawer';
    drawer.innerHTML = `
      <div class="admin-panel-header">
        <div class="title">
          <span class="role-pill">관리자</span>
          <span>데이터 업로드 · 첨부 체크리스트</span>
        </div>
        <div class="actions">
          <button class="reload-btn" type="button" title="패널 새로고침 (최신 코드 로드)">↻ 새로고침</button>
          <a href="admin.html" class="open-full" target="_blank" title="새 탭에서 전체 화면으로 열기">⤢ 전체 화면</a>
          <button class="close-btn" type="button" aria-label="닫기">×</button>
        </div>
      </div>
      <div class="admin-panel-body">
        <iframe id="adminPanelFrame" title="관리자 작업 패널"></iframe>
      </div>
    `;

    document.body.appendChild(backdrop);
    document.body.appendChild(drawer);

    backdrop.addEventListener('click', closePanel);
    drawer.querySelector('.close-btn').addEventListener('click', closePanel);
    drawer.querySelector('.reload-btn').addEventListener('click', () => {
      const frame = document.getElementById('adminPanelFrame');
      const v = Date.now();
      frame.src = `admin.html?mode=panel&v=${v}`;
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && drawer.classList.contains('open')) closePanel();
    });
  }

  function openPanel(){
    mountUI();
    const drawer = document.getElementById('adminPanelDrawer');
    const backdrop = document.getElementById('adminPanelBackdrop');
    const frame = document.getElementById('adminPanelFrame');
    // 처음 열 때만 iframe src 설정 (재오픈 시 상태 유지)
    // cache-busting: 매번 새로 열면 최신 admin.html 로드되도록 v 파라미터에 timestamp
    if (!frame.src){
      const v = Date.now();
      frame.src = `admin.html?mode=panel&v=${v}`;
    }
    drawer.classList.add('open');
    backdrop.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closePanel(){
    const drawer = document.getElementById('adminPanelDrawer');
    const backdrop = document.getElementById('adminPanelBackdrop');
    if (drawer) drawer.classList.remove('open');
    if (backdrop) backdrop.classList.remove('open');
    document.body.style.overflow = '';
  }

  // 외부에서 사용
  window.adminPanel = { open: openPanel, close: closePanel };

  // userBadge에 트리거를 직접 넣을 수 있도록 — auth-guard가 #userBadge 만든 뒤 호출
  window.adminPanelInjectTrigger = function(role){
    if (role !== 'admin') return;
    injectStyles();
    const badge = document.getElementById('userBadge');
    if (!badge) return;
    if (badge.querySelector('.admin-panel-trigger')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'admin-panel-trigger in-badge';
    btn.textContent = '🛠 관리자';
    btn.title = '관리자 사이드패널 열기 (Esc로 닫기)';
    btn.addEventListener('click', openPanel);
    // 로그아웃 버튼 앞에 삽입
    const logout = badge.querySelector('#btnLogout');
    if (logout) badge.insertBefore(btn, logout);
    else badge.appendChild(btn);
  };

  injectStyles();
})();
