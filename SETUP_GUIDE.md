# Life is Short - 설정 및 배포 가이드

## 1. 환경 변수 설정

`.env.local` 파일을 프로젝트 루트에 생성하고 다음 정보를 입력하세요:

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# Gmail API (이메일 발송)
GMAIL_SERVICE_ACCOUNT_EMAIL=your-service-account@your-project.iam.gserviceaccount.com
GMAIL_SERVICE_ACCOUNT_PRIVATE_KEY=-----BEGIN PRIVATE KEY-----\nYourPrivateKeyHere\n-----END PRIVATE KEY-----
GMAIL_PROJECT_ID=your-project-id
GMAIL_PRIVATE_KEY_ID=your-private-key-id
GMAIL_CLIENT_ID=your-client-id
GMAIL_FROM_EMAIL=your-email@gmail.com

# Veo API (Google Vertex AI Video Generation)
VEO_API_KEY=your_veo_api_key
VEO_API_ENDPOINT=https://us-central1-aiplatform.googleapis.com/v1/projects/your-project-id/locations/us-central1/publishers/google/models/veo-1:predict

# Cron Security
CRON_SECRET=your_cron_secret_token  # polling용 보안 토큰
```

## 2. Supabase Google OAuth 설정

### 2.1 Google Cloud 설정

1. [Google Cloud Console](https://console.cloud.google.com/) 접속
2. 새 프로젝트 생성 또는 선택
3. **APIs & Services** → **Library** 이동
4. **Google+ API** 검색하여 활성화
5. **Credentials** → **Create Credentials** → **OAuth client ID** 선택
6. **Application type**: "Web application" 선택
7. **Authorized JavaScript origins** 추가:
   ```
   http://localhost:3000
   https://your-domain.com
   https://your-project.vercel.app
   ```
8. **Authorized redirect URIs** 추가:
   ```
   http://localhost:3000/auth/callback
   https://your-domain.com/auth/callback
   https://your-project.vercel.app/auth/callback
   ```
9. **Client ID** 및 **Client Secret** 복사

### 2.2 Supabase Google Provider 설정

1. Supabase 대시보드 접속 → 프로젝트 선택
2. **Authentication** → **Providers** 이동
3. **Google** 찾기 및 클릭
4. **Google Client ID** 입력 (위에서 복사한 값)
5. **Google Client Secret** 입력 (위에서 복사한 값)
6. **Save** 클릭

### 2.3 로컬 테스트 (선택사항)

Google OAuth를 로컬에서 테스트하려면:
1. `localhost:3000`을 OAuth 리디렉션 URI에 추가 (위의 Google Cloud 설정 참고)
2. `npm run dev` 실행
3. 로그인 페이지에서 "Google로 로그인" 클릭

## 3. Supabase 데이터베이스 설정

### 3.1 마이그레이션 실행

Supabase 대시보드에서 SQL 에디터를 열고 다음 스크립트를 실행하세요:

```sql
-- 1. 작업 상태를 관리하기 위한 ENUM 타입 정의
CREATE TYPE public.generation_status AS ENUM (
  'PENDING',    -- 대기 중
  'PROCESSING', -- 생성 중
  'COMPLETED',  -- 완료
  'FAILED'      -- 실패
);

-- 2. Users 테이블
CREATE TABLE public.users (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL PRIMARY KEY,
  email TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Generations 테이블
CREATE TABLE public.generations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  status public.generation_status DEFAULT 'PENDING',
  input_image_urls TEXT[] NOT NULL,
  prompt TEXT,
  output_video_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. 보안 정책 (RLS)
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.generations ENABLE ROW LEVEL SECURITY;

-- 4-1. Users 정책
CREATE POLICY "Users can view their own data" ON public.users
  FOR SELECT USING (auth.uid() = id);

-- 4-2. Generations 정책
CREATE POLICY "Users can view their own generations" ON public.generations
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own generations" ON public.generations
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- 5. 회원가입 트리거
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email)
  VALUES (new.id, new.email);
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
```

### 3.2 Storage 설정

1. Supabase 대시보드 → Storage → New bucket
2. 버킷 이름: `memories` (필수)
3. Public으로 설정
4. 업로드 가능한 파일 타입: 이미지 파일만

## 4. Storage와 Database 연결 (Webhook)

### 4.1 Database Webhook 설정

Supabase 대시보드에서:
1. Database → Webhooks → Create a new hook
2. Table: `generations`
3. Event: `INSERT`
4. HTTP Endpoint: 배포된 Edge Function의 URL
   ```
   https://your-project.supabase.co/functions/v1/process-generation
   ```
5. Type: POST

## 5. Gmail API 설정

### 5.1 Google Cloud 프로젝트 생성

1. [Google Cloud Console](https://console.cloud.google.com/) 접속
2. 새 프로젝트 생성 또는 기존 프로젝트 선택
3. 프로젝트 ID 및 Project Number 확인

### 5.2 Gmail API 활성화

1. Cloud Console에서 "APIs & Services" → "Library" 이동
2. "Gmail API" 검색 후 선택
3. "Enable" 클릭

### 5.3 Service Account 생성

1. "APIs & Services" → "Credentials" 이동
2. "Create Credentials" → "Service Account" 선택
3. Service Account 이름 입력 (예: `life-is-short-gmail`)
4. "Create and Continue" 클릭
5. "Select a role" → "Basic" → "Editor" 선택 (또는 더 제한적인 역할)
6. "Continue" → "Done" 클릭

### 5.4 Service Account 키 생성

1. 생성된 Service Account 클릭
2. "Keys" 탭으로 이동
3. "Add Key" → "Create new key" 선택
4. "JSON" 선택 후 "Create" 클릭
5. JSON 파일 다운로드 및 열기

다운로드된 JSON 파일에서 다음 정보 추출:
```json
{
  "project_id": "your-project-id",
  "private_key_id": "your-private-key-id",
  "private_key": "-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n",
  "client_email": "your-service-account@your-project.iam.gserviceaccount.com",
  "client_id": "your-client-id"
}
```

### 5.5 Gmail 설정

Gmail 알림 이메일 주소는 두 가지 옵션이 있습니다:

**옵션 A: Gmail 주소 직접 사용 (개인 또는 Workspace 계정)**
1. 이미 소유한 Gmail 주소 사용 (예: your-email@gmail.com)
2. Service Account 이메일을 Gmail 계정의 "신뢰할 수 있는 앱"으로 추가해야 할 수 있음

**옵션 B: Google Workspace (추천)**
1. Google Workspace 관리자 계정 사용
2. Service Account에 Gmail API 권한 위임 설정
3. [위임 설정 가이드](https://developers.google.com/identity/protocols/oauth2/service-account#delegatingauthority)

### 5.6 .env.local에 Gmail 설정 추가

위에서 추출한 정보를 `.env.local`에 입력:

```bash
GMAIL_SERVICE_ACCOUNT_EMAIL=your-service-account@your-project.iam.gserviceaccount.com
GMAIL_SERVICE_ACCOUNT_PRIVATE_KEY=-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n
GMAIL_PROJECT_ID=your-project-id
GMAIL_PRIVATE_KEY_ID=your-private-key-id
GMAIL_CLIENT_ID=your-client-id
GMAIL_FROM_EMAIL=your-email@gmail.com
```

**⚠️ 중요**: Private key의 개행은 `\n`으로 그대로 입력하세요. Node.js가 자동으로 처리합니다.

## 6. Edge Function 배포

### 6.1 로컬 개발 환경에서 배포

```bash
# Supabase CLI 설치
npm install -g supabase

# 로그인
supabase login

# 프로젝트에 링크
supabase link --project-ref your_project_ref

# Edge Function 배포
supabase functions deploy process-generation --no-verify
```

### 6.2 환경 변수 설정 (Edge Function)

배포 후 Supabase 대시보드에서 Edge Function의 환경 변수 추가:
- `VEO_API_KEY`: Veo API 키
- `VEO_API_ENDPOINT`: Veo API 엔드포인트

## 7. Polling 설정

영상 생성 상태를 주기적으로 확인하기 위해 다음 중 하나를 선택:

### 옵션 A: Qstash (권장)

1. [Qstash](https://upstash.com/) 가입
2. 새 Cron Job 생성:
   - URL: `https://your-domain.com/api/check-generation-status`
   - Method: GET
   - Frequency: 매 1분마다
   - Header: `Authorization: Bearer your_cron_secret_token`

### 옵션 B: Supabase pg_cron

```sql
-- pg_cron 확장 활성화 (Supabase 대시보드에서)

-- Cron job 생성 (매 1분마다 실행)
SELECT
  cron.schedule(
    'check-generation-status',
    '* * * * *',
    $$
    SELECT
      net.http_post(
        url:='https://your-domain.com/api/check-generation-status',
        headers:=jsonb_build_object(
          'Authorization', 'Bearer your_cron_secret_token',
          'Content-Type', 'application/json'
        )
      ) AS request_id;
    $$
  );
```

## 8. 로컬 개발

```bash
# 의존성 설치
npm install

# 개발 서버 시작
npm run dev
```

브라우저에서 `http://localhost:3000` 접속

## 9. 빌드 및 검증

```bash
# 빌드
npm run build

# 빌드 결과 확인
npm run start
```

## 10. Vercel 배포

### 10.1 프로젝트 연결

1. [Vercel](https://vercel.com) 로그인
2. 새 프로젝트 추가
3. GitHub 리포지토리 선택
4. Framework: Next.js 선택

### 10.2 환경 변수 설정

Vercel 대시보드에서 프로젝트 설정:
- Settings → Environment Variables
- `.env.local`의 모든 변수 추가 (Gmail 설정 포함)

### 10.3 자동 배포

GitHub에 push하면 자동으로 배포됩니다.

## 11. 트러블슈팅

### 이미지 업로드 실패
- Supabase Storage의 `memories` 버킷이 public인지 확인
- CORS 설정 확인 (Supabase 대시보드 → Storage)

### Gmail 이메일 전송 안 됨
- Google Cloud 프로젝트가 올바르게 설정되었는지 확인
- Service Account 키가 정확하게 입력되었는지 확인
- Gmail API가 활성화되었는지 확인
- Service Account 이메일이 신뢰할 수 있는 앱으로 등록되었는지 확인
- GMAIL_FROM_EMAIL이 올바른 Gmail 주소인지 확인
- 로그 확인:
  ```bash
  # 개발 서버 로그에서 Gmail 에러 메시지 확인
  npm run dev
  ```

### Edge Function 실행 안 됨
- Database Webhook이 올바르게 설정되었는지 확인
- Edge Function 로그 확인: `supabase functions logs process-generation --project-ref your_project_ref`

### 영상 생성 상태 업데이트 안 됨
- Polling 설정이 올바른지 확인
- `CRON_SECRET` 환경 변수가 일치하는지 확인
- API 엔드포인트가 접근 가능한지 확인

## 12. 보안 체크리스트

- [ ] `.env.local` 파일을 `.gitignore`에 추가
- [ ] API 키들이 노출되지 않도록 확인
- [ ] RLS 정책이 올바르게 설정됨
- [ ] Storage 버킷 권한이 적절히 설정됨
- [ ] CRON_SECRET 토큰이 강력함
- [ ] Gmail Service Account 비공개 키가 안전하게 저장됨
- [ ] 다운로드한 Google Cloud 비공개 키 파일은 안전한 장소에 보관 후 삭제
- [ ] Google OAuth Client Secret이 노출되지 않음
