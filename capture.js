// 페이지 캡처 — 모든 페이지에서 동일 동작
// 사용법: <script src="vendor/html2canvas.min.js"></script> 뒤에 <script src="capture.js"></script> 추가
(function setupCapture(){
  function init(){
    // 버튼 없으면 자동 삽입
    let btn = document.getElementById('btnCapture');
    if (!btn){
      btn = document.createElement('button');
      btn.id = 'btnCapture';
      btn.type = 'button';
      btn.className = 'capture-btn';
      btn.title = '본문을 PNG로 저장 (헤더·네비 제외)';
      btn.textContent = '📸 페이지 캡처';
      document.body.insertBefore(btn, document.body.firstChild);
    }
    if (typeof html2canvas === 'undefined'){
      btn.disabled = true;
      btn.title = 'html2canvas 라이브러리 로드 실패 — vendor/html2canvas.min.js 확인';
      btn.textContent = '📸 캡처 (사용 불가)';
      return;
    }

    // 페이지 식별자 (파일명에 들어감)
    function pageSlug(){
      const path = location.pathname.split('/').pop().replace(/\.html?$/i,'');
      const map = {
        'index': '홈',
        'monthly': '월별보기',
        'carrier': '선사별보기',
        'service': '서비스별보기',
        'cumulative': '누계보기',
        '': '홈',
      };
      return map[path] || path || '홈';
    }

    btn.addEventListener('click', async () => {
      const origText = btn.textContent;
      btn.disabled = true;
      btn.textContent = '⌛ 캡처 중...';
      btn.style.visibility = 'hidden';
      const prevScroll = window.scrollY;
      window.scrollTo(0, 0);
      try {
        await new Promise(r => setTimeout(r, 80));
        // 캡처 영역: main (header·nav 제외). main 없으면 body.
        const target = document.querySelector('main') || document.body;
        const canvas = await html2canvas(target, {
          backgroundColor: '#ffffff',
          scale: 2,
          useCORS: true,
          logging: false,
          windowWidth: document.documentElement.scrollWidth,
          windowHeight: document.documentElement.scrollHeight,
          scrollX: 0,
          scrollY: 0,
        });
        const today = new Date();
        const ymd = `${today.getFullYear()}${String(today.getMonth()+1).padStart(2,'0')}${String(today.getDate()).padStart(2,'0')}`;
        const link = document.createElement('a');
        link.download = `부산항_물동량_${pageSlug()}_${ymd}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
      } catch (e) {
        console.error(e);
        alert('캡처 실패: ' + (e && e.message ? e.message : e));
      } finally {
        btn.style.visibility = '';
        btn.disabled = false;
        btn.textContent = origText;
        window.scrollTo(0, prevScroll);
      }
    });
  }
  if (document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
