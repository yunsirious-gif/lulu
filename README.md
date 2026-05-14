# 룰루 (lulu) — 부서 대시보드 양식

> 신선대감만터미널(BPTC) 영업팀의 운영 중인 대시보드 양식을 그대로 떼어낸 사본입니다.
> 다른 부서가 **자기 데이터로 자기 사이트를 띄울 수 있게** 만든 출발점(starter)입니다.

원본 운영 사이트: [bpt-dashboard.vercel.app](https://bpt-dashboard.vercel.app)

---

## 이 양식으로 만들 수 있는 것

- 로그인·회원가입·관리자 승인 워크플로우
- 좌측 2단 메뉴 + 메인 허브 카드 UI
- 관리자 전용 사이드패널
- 엑셀(xlsx) 드래그&드롭 업로드 + 자동 파싱
- Supabase에 데이터 저장, 클라우드 자동 반영
- Vercel 자동 배포 (GitHub push → 1분 안에 사이트 갱신)

## 미리 알아두면 좋은 것

코드 개발 경험이 없어도 됩니다. 다만 **클릭만으로 끝나는 작업은 아니에요**. 다음 셋업이 필요합니다:

1. **GitHub 계정** — 이 레포를 fork (복사) 받기 위해
2. **Supabase 계정** (무료) — 데이터 저장소
3. **Vercel 계정** (무료) — 실제 사이트 띄우기

처음 셋업은 시간 가져갑니다(1~2시간). 일단 띄우고 나면, 이후 데이터 갱신은 admin 페이지에서 엑셀 드래그&드롭만으로 끝.

---

## 셋업 — 6단계

### Step 1. 이 레포 Fork

1. 이 페이지 우상단의 **`Fork`** 버튼 클릭
2. 본인 GitHub 계정 선택
3. Fork 완료되면 본인 레포로 이동

### Step 2. Supabase 프로젝트 만들기

1. https://supabase.com 접속 → 가입·로그인
2. **`New project`** 클릭
3. Project name 입력 (예: `my-team-dashboard`), 비밀번호 설정, 리전은 `Northeast Asia (Seoul)` 추천
4. **`Create new project`** 클릭 (1~2분 대기)
5. 프로젝트 생성 후 **Settings → API** 메뉴에서:
   - **Project URL** 복사 (예: `https://xxxxx.supabase.co`)
   - **anon public** 키 복사

### Step 3. Supabase 테이블·정책 만들기

좌측 메뉴 **SQL Editor** → **New query** → 아래 SQL 통째로 붙여넣고 **Run**.

```sql
-- 대시보드 상태(데이터) 저장 테이블
CREATE TABLE IF NOT EXISTS public.dashboard_state (
  id text PRIMARY KEY,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz DEFAULT now(),
  updated_by text
);
ALTER TABLE public.dashboard_state ENABLE ROW LEVEL SECURITY;

-- 로그인 사용자 모두 읽기
DROP POLICY IF EXISTS "dashboard_read" ON public.dashboard_state;
CREATE POLICY "dashboard_read" ON public.dashboard_state
  FOR SELECT TO authenticated USING (true);

-- admin role만 쓰기
DROP POLICY IF EXISTS "dashboard_write_admin" ON public.dashboard_state;
CREATE POLICY "dashboard_write_admin" ON public.dashboard_state
  FOR ALL TO authenticated
  USING (
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin'
    OR (auth.jwt() -> 'app_metadata'  ->> 'role') = 'admin'
  )
  WITH CHECK (
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin'
    OR (auth.jwt() -> 'app_metadata'  ->> 'role') = 'admin'
  );
```

### Step 4. 코드에 Supabase 주소 박기

본인 fork 레포의 `supabase-config.js` 파일을 열어서, **3~4번째 줄**의 두 값을 Step 2에서 복사한 값으로 교체:

```javascript
const SUPABASE_URL  = 'https://여기에본인것.supabase.co';
const SUPABASE_KEY  = 'eyJ...본인anon키...';
```

GitHub 웹에서 바로 편집 가능:
1. `supabase-config.js` 클릭
2. 우상단 연필 아이콘(✏ Edit)
3. 두 값 교체 → 페이지 아래 **Commit changes** 클릭

### Step 5. Vercel 배포

1. https://vercel.com 가입·로그인 (GitHub 계정으로 가입 추천)
2. **`Add New... → Project`** 클릭
3. 본인 GitHub 레포 목록에서 fork한 `lulu` 선택 → **Import**
4. **Configure Project** 화면:
   - Framework Preset: `Other` (자동 감지)
   - Root Directory: 그대로 (`./`)
   - 나머지 기본값
5. **Deploy** 클릭 → 1~2분 대기
6. 배포 완료 → 본인만의 사이트 URL 발급 (예: `lulu-xxx.vercel.app`)

### Step 6. 본인 첫 admin 계정 만들기

1. 본인 사이트 → **회원가입** 탭에서 가입
2. Supabase 콘솔 → **Authentication → Users** → 방금 가입한 본인 계정 클릭
3. **User Metadata** 칸에 다음 JSON 입력:
   ```json
   {
     "role": "admin",
     "name": "본인이름"
   }
   ```
4. **Save** → 본인 사이트에서 로그아웃 후 다시 로그인 → 관리자 권한 적용

---

## 페이지를 본인 부서에 맞게 바꾸기

이 양식은 **신선대감만터미널 영업팀**용으로 만들어졌어서, 그대로 두면 BPT 관련 페이지가 나옵니다. 본인 부서에 맞게 바꾸세요.

### 페이지 구성

| 파일 | 역할 | 본인 부서 적용 예시 |
|------|------|----------|
| `index.html` | 메인 허브 (카드 4개) | 카드 색·아이콘·설명을 본인 분야로 |
| `port.html` | 부산항 물동량 | 본인 부서 KPI 페이지로 교체 |
| `bpt.html` | BPT 물동량 상세 | 두 번째 KPI 페이지로 교체 |
| `lineup.html` | 선대 현황 (엑셀 그대로 표시) | 본인 부서의 엑셀 자료 표시용으로 |
| `calculator.html` | 물량 포션 계산기 | 본인 부서 계산 도구로 교체 |
| `admin.html` | 관리자 데이터 업로드 | 업로드 슬롯·체크리스트 수정 |

### 가장 빠른 시작 방법

처음에는 너무 욕심내지 마시고, **메뉴 1~2개만 본인 것**으로 바꾸고, 나머지는 일단 그대로 두거나 메뉴(`nav.js`)에서 빼세요.

### nav.js — 메뉴 수정

`nav.js` 상단의 `NAV_TREE` 변수가 좌측 메뉴 구조입니다. 안 쓸 카테고리는 그 블록 통째로 지우면 메뉴에서 사라집니다.

---

## 자주 묻는 질문

**Q. 무료로 쓸 수 있나요?**
A. Supabase 무료 티어 + Vercel 무료 티어 조합으로 충분합니다 (소규모 부서 기준 월 0원). 사용자 수·데이터량이 커지면 유료 전환 필요.

**Q. 다른 부서가 우리 데이터 볼 수 있나요?**
A. 못 봅니다. 각 부서가 **자기 Supabase 프로젝트**를 따로 만들어서 그쪽에 저장하므로 완전히 분리됩니다.

**Q. 도와줄 사람이 없는데 막혔어요.**
A. 원본 작성자(BPTC 영업팀 시리 계장)에게 문의하시거나, Issues 탭에 질문 등록하세요.

**Q. 디자인을 바꾸고 싶어요.**
A. `style.css` 파일에 색·폰트·레이아웃이 다 모여 있습니다. 변수 형태(`:root` 안)로 정리되어 있어서 색 몇 개만 바꿔도 분위기가 크게 달라집니다.

**Q. 모바일에서도 보이나요?**
A. 반응형 디자인이라 모바일·태블릿에서도 정상 동작합니다.

---

## 라이선스

MIT — 자유롭게 사용·수정·재배포 가능.

## 원본

본 양식은 **BPTC 영업팀의 운영 대시보드 사본**입니다.
변경 사항·개선 제안은 Issues로 공유해주세요.
