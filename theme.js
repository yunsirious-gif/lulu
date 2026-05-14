// 테마 정의 — 색상 + 차트 팔레트
const THEMES = {
  corporate: {
    label: 'Corporate',
    desc: '기본 — 파스텔 + BPT 살구 강조',
    chart: {
      bpt: '#f87171',
      primary: '#93c5fd',
      palette: ['#93c5fd','#a5b4fc','#bae6fd','#bfdbfe','#c7d2fe','#a7f3d0','#bbf7d0','#fbcfe8','#fde68a'],
      carriers: ['#fca5a5','#93c5fd','#86efac','#fcd34d','#c4b5fd','#67e8f9','#f9a8d4','#bef264','#7dd3fc','#fdba74','#a5b4fc','#5eead4'],
      grid: '#e2e8f0',
      text: '#0f172a',
      tickColor: '#64748b'
    }
  },
  dark: {
    label: 'Dark',
    desc: '다크모드 — 야간/장시간 작업용',
    chart: {
      bpt: '#fbbf24',
      primary: '#38bdf8',
      palette: ['#38bdf8','#7dd3fc','#bae6fd','#0284c7','#0369a1','#0ea5e9','#06b6d4','#22d3ee','#67e8f9'],
      carriers: ['#fbbf24','#38bdf8','#4ade80','#f472b6','#a78bfa','#22d3ee','#fb7185','#a3e635','#60a5fa','#fb923c','#818cf8','#2dd4bf'],
      grid: '#334155',
      text: '#e2e8f0',
      tickColor: '#94a3b8'
    }
  },
  minimal: {
    label: 'Minimal',
    desc: '미니멀 — 흑백 + 단일 강조색',
    chart: {
      bpt: '#000000',
      primary: '#737373',
      palette: ['#737373','#a3a3a3','#d4d4d4','#525252','#404040','#262626','#171717','#0a0a0a','#1a1a1a'],
      carriers: ['#000000','#525252','#737373','#a3a3a3','#737373','#525252','#404040','#262626','#a3a3a3','#737373','#525252','#404040'],
      grid: '#e5e5e5',
      text: '#0a0a0a',
      tickColor: '#525252'
    }
  },
  vivid: {
    label: 'Vivid',
    desc: '비비드 — 보라·핑크 그라데이션',
    chart: {
      bpt: '#ec4899',
      primary: '#8b5cf6',
      palette: ['#8b5cf6','#a78bfa','#c4b5fd','#7c3aed','#6d28d9','#5b21b6','#4c1d95','#6366f1','#4f46e5'],
      carriers: ['#ec4899','#8b5cf6','#06b6d4','#10b981','#f59e0b','#ef4444','#14b8a6','#f97316','#6366f1','#84cc16','#a855f7','#f43f5e'],
      grid: '#e0e7ff',
      text: '#1e1b4b',
      tickColor: '#6366f1'
    }
  }
};

// 저장된 테마 복원 또는 기본값
const SAVED_THEME = 'corporate'; // 고정값
document.documentElement.setAttribute('data-theme', SAVED_THEME);
window.THEME = THEMES[SAVED_THEME].chart;
window.THEME_NAME = SAVED_THEME;

// 차트 기본 옵션에 테마 색상 적용 (Chart.js 전역 defaults)
function applyChartDefaults(){
  if (typeof Chart === 'undefined') return;
  Chart.defaults.color = window.THEME.tickColor;
  Chart.defaults.borderColor = window.THEME.grid;
  Chart.defaults.font.family = '-apple-system, "Pretendard", "맑은 고딕", "Malgun Gothic", sans-serif';
}
applyChartDefaults();

function setTheme(name){
  localStorage.setItem('dashboardTheme', name);
  location.reload();
}

// 우측 상단에 테마 선택 UI 삽입
function injectThemePicker(){
  const header = document.querySelector('header.top');
  if (!header) return;
  const wrap = document.createElement('div');
  wrap.id = 'themePicker';
  wrap.innerHTML = `
    <span class="theme-label">디자인:</span>
    <select onchange="setTheme(this.value)">
      ${Object.entries(THEMES).map(([k,v]) =>
        `<option value="${k}" ${k===SAVED_THEME?'selected':''}>${v.label}</option>`
      ).join('')}
    </select>
  `;
  header.appendChild(wrap);
}

// 테마 피커 UI는 비활성화 (Corporate 기본 사용)
// 필요 시 아래 주석 해제하면 우측 상단 드롭다운이 나타납니다.
// if (document.readyState === 'loading') {
//   document.addEventListener('DOMContentLoaded', injectThemePicker);
// } else {
//   injectThemePicker();
// }
