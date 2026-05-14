// Supabase 설정 — 단일 진입점
// 아래 두 값을 본인(부서)의 Supabase 프로젝트 값으로 바꿔주세요.
//   1) https://supabase.com 로그인 → 본인 프로젝트 클릭
//   2) Settings → API
//   3) Project URL → SUPABASE_URL 자리에 붙여넣기
//   4) Project API keys 중 'anon public' 키 → SUPABASE_KEY 자리에 붙여넣기
// publishable key(anon)는 RLS로 보호되므로 코드에 노출 OK (절대 service_role 키는 넣지 마세요).
const SUPABASE_URL  = 'YOUR_SUPABASE_PROJECT_URL';     // 예: https://xxxxx.supabase.co
const SUPABASE_KEY  = 'YOUR_SUPABASE_ANON_KEY';        // 예: eyJhbGc...  또는 sb_publishable_...

// UMD 빌드는 전역 `supabase` 객체 노출 (createClient 등)
const sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    storage: window.localStorage,
  },
});

// 현재 로그인 정보 (세션 + role)
// 주의: session.user의 user_metadata는 토큰 발급 시점의 스냅샷이라
//      관리자가 Supabase에서 role을 변경해도 옛 값이 그대로 박혀있다.
//      → 가능하면 sb.auth.getUser()로 서버에서 최신 user 정보를 다시 가져온다.
async function getSessionInfo(){
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return null;

  // 서버에서 최신 user를 확보 (metadata 변경 즉시 반영)
  let user = session.user;
  try {
    const { data, error } = await sb.auth.getUser();
    if (!error && data && data.user) user = data.user;
  } catch (e) {
    // 네트워크 실패 시 캐시된 session.user 사용 (오프라인 fallback)
  }

  // role은 user_metadata 우선, 없으면 app_metadata, 그래도 없으면 participant
  const meta = user.user_metadata || {};
  const appMeta = user.app_metadata || {};
  const role = meta.role || appMeta.role || 'participant';
  return {
    session,
    user,
    email: user.email,
    role,
    name: meta.name || appMeta.name || user.email,
  };
}

// localStorage / sessionStorage에 남는 인증·캐시 흔적을 강제로 청소.
// signOut() 호출 실패에 대비한 안전망이자, pending 세션이 살아남는 버그 방지용.
function clearAuthStorage(){
  try {
    for (let i = localStorage.length - 1; i >= 0; i--){
      const k = localStorage.key(i);
      if (k && (k.startsWith('sb-') || k === 'supabase.auth.token')) {
        localStorage.removeItem(k);
      }
    }
  } catch (e) {}
  try {
    sessionStorage.removeItem('dashboard_data');
    sessionStorage.removeItem('dashboard_updated_at');
    sessionStorage.removeItem('dashboard_fetched');
    sessionStorage.removeItem('dashboard_updated_by');
  } catch (e) {}
}

async function signOut(){
  try { await sb.auth.signOut(); } catch (e) { /* 네트워크 실패해도 로컬은 청소 */ }
  clearAuthStorage();
  location.replace('login.html');
}

// ===== 대시보드 데이터 fetch/apply =====
// 페이지 시작 시 호출.
// 1) sessionStorage 캐시에 데이터 있으면 → 즉시 DATA 객체 덮어쓰기 (const DATA 속성만 갱신)
// 2) 캐시 없으면 → Supabase에서 fetch → 결과 있으면 location.reload() (다음 진입 시 1단계로)
// 3) Supabase에도 비어있으면 → data.js fallback 그대로 사용

// 객체를 깊이 머지 (배열은 통째로 교체). 같은 key가 둘 다 객체면 재귀.
function _deepMerge(target, source){
  if (!source || typeof source !== 'object') return target;
  for (const k of Object.keys(source)){
    const sv = source[k];
    if (sv && typeof sv === 'object' && !Array.isArray(sv)){
      if (!target[k] || typeof target[k] !== 'object' || Array.isArray(target[k])) target[k] = {};
      _deepMerge(target[k], sv);
    } else {
      target[k] = sv;
    }
  }
  return target;
}

// const DATA가 정의된 후 호출. 캐시 데이터가 비어있지 않으면 DATA에 deep merge.
function applyCachedDashboardData(){
  const cached = sessionStorage.getItem('dashboard_data');
  if (!cached) return false;
  try {
    const parsed = JSON.parse(cached);
    if (!parsed || typeof parsed !== 'object' || Object.keys(parsed).length === 0) return false;
    if (typeof DATA === 'undefined') return false;  // data.js 로드 전 호출 방지
    // Deep merge: Supabase에 부분 데이터(예: 2026만)만 있어도 data.js fallback과 합쳐서 사용
    _deepMerge(DATA, parsed);
    return true;
  } catch (e) {
    console.warn('cached dashboard data parse failed', e);
    return false;
  }
}

// 백그라운드 fetch. 결과 있으면 reload (다음 진입 시 적용).
async function fetchDashboardDataIfNeeded(){
  if (sessionStorage.getItem('dashboard_fetched')) return;
  sessionStorage.setItem('dashboard_fetched', '1');
  try {
    const { data: row, error } = await sb
      .from('dashboard_state')
      .select('data, updated_at, updated_by')
      .eq('id', 'current')
      .maybeSingle();
    if (error) { console.warn('dashboard fetch error', error); return; }
    if (!row || !row.data || typeof row.data !== 'object' || Object.keys(row.data).length === 0) return;
    sessionStorage.setItem('dashboard_data', JSON.stringify(row.data));
    sessionStorage.setItem('dashboard_updated_at', row.updated_at || '');
    sessionStorage.setItem('dashboard_updated_by', row.updated_by || '');
    // 첫 화면은 fallback으로 그렸으니 한 번 reload해서 새 데이터 적용
    location.reload();
  } catch (e) {
    console.warn('dashboard fetch failed', e);
  }
}

// 캐시 무효화 (admin에서 업로드 후 호출)
function invalidateDashboardCache(){
  sessionStorage.removeItem('dashboard_data');
  sessionStorage.removeItem('dashboard_updated_at');
  sessionStorage.removeItem('dashboard_fetched');
}
