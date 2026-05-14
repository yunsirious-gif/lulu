// 공통 2단 네비게이션 — 모든 페이지가 이 파일을 로드해서 동일한 nav를 그림
// 카테고리(1단): 메인 / 부산항 물동량 / BPT 물동량
// 하위(2단): 해당 카테고리의 페이지들

const NAV_TREE = [
  {
    key: 'home',
    label: '↩ 메인',
    href: 'index.html',
    items: [],
  },
  {
    key: 'port',
    label: '📊 부산항 물동량',
    href: 'port.html',
    items: [
      { label: '홈', href: 'port.html' },
      { label: '월별 보기', href: 'monthly.html' },
      { label: '선사별 보기', href: 'carrier.html' },
      { label: '서비스별 보기', href: 'service.html' },
      { label: '누계 보기', href: 'cumulative.html' },
    ],
  },
  {
    key: 'bpt',
    label: '🚢 BPT 물동량',
    href: 'bpt.html',
    items: [
      { label: '홈', href: 'bpt.html' },
      { label: '⚓ 척당 물량', href: 'ships.html' },
    ],
  },
  {
    key: 'lineup',
    label: '⛴ 선대 현황',
    href: 'lineup.html',
    items: [],
  },
  {
    key: 'calc',
    label: '🧮 물량 포션 계산기',
    href: 'calculator.html',
    items: [],
    adminOnly: true,
  },
];

// 현재 URL의 파일명 (예: 'port.html')
// Vercel의 cleanUrls 옵션으로 확장자가 제거된 경우도 대응
function _currentPage(){
  const path = location.pathname || '';
  let file = path.split('/').pop() || '';
  if (!file) return 'index.html';
  if (!file.includes('.')) file += '.html';
  return file;
}

// 현재 페이지가 속한 카테고리 키 찾기
function _findActiveCategory(currentPage){
  for (const cat of NAV_TREE){
    if (cat.href === currentPage) return cat.key;
    for (const it of cat.items){
      if (it.href === currentPage) return cat.key;
    }
  }
  return null;
}

function _renderNav(){
  // 사이드패널 iframe 모드면 nav 안 그림
  const params = new URLSearchParams(location.search);
  if (params.get('mode') === 'panel') return;

  const currentPage = _currentPage();
  const activeCategory = _findActiveCategory(currentPage);

  // 1단 nav
  const cat1 = document.createElement('nav');
  cat1.className = 'nav nav-primary';
  NAV_TREE.forEach(cat => {
    const a = document.createElement('a');
    a.href = cat.href;
    a.textContent = cat.label;
    if (cat.key === activeCategory) a.classList.add('active');
    if (cat.adminOnly) a.dataset.adminOnly = '1';
    cat1.appendChild(a);
  });

  // 2단 nav — 활성 카테고리의 하위 페이지들
  let cat2 = null;
  if (activeCategory){
    const cat = NAV_TREE.find(c => c.key === activeCategory);
    if (cat && cat.items.length){
      cat2 = document.createElement('nav');
      cat2.className = 'nav nav-secondary';
      cat.items.forEach(it => {
        const a = document.createElement('a');
        a.href = it.href;
        a.textContent = it.label;
        if (it.href === currentPage) a.classList.add('active');
        if (it.adminOnly) a.dataset.adminOnly = '1';
        cat2.appendChild(a);
      });
    }
  }

  // 기존 nav.nav 교체 (있으면) 또는 header.top 다음에 삽입
  const existing = document.querySelector('nav.nav');
  if (existing){
    existing.replaceWith(cat1);
    if (cat2) cat1.insertAdjacentElement('afterend', cat2);
  } else {
    const header = document.querySelector('header.top');
    if (header){
      header.insertAdjacentElement('afterend', cat1);
      if (cat2) cat1.insertAdjacentElement('afterend', cat2);
    } else {
      document.body.insertBefore(cat1, document.body.firstChild);
      if (cat2) cat1.insertAdjacentElement('afterend', cat2);
    }
  }

  // admin 전용 메뉴 — 비admin은 숨김 (auth-guard 이후 처리)
  _filterAdminMenu();
}

async function _filterAdminMenu(){
  // getSessionInfo는 supabase-config.js에서 정의됨
  if (typeof getSessionInfo !== 'function') return;
  try {
    const info = await getSessionInfo();
    const isAdmin = info && info.role === 'admin';
    document.querySelectorAll('a[data-admin-only="1"]').forEach(el => {
      if (!isAdmin) el.style.display = 'none';
    });
  } catch (e) {}
}

// 페이지 로드 즉시 그리기
if (document.readyState === 'loading'){
  document.addEventListener('DOMContentLoaded', _renderNav);
} else {
  _renderNav();
}
