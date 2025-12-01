# Vercel 배포 가이드

## 사전 준비

1. Vercel 계정 생성 (https://vercel.com)
2. GitHub 계정에 프로젝트 푸시
3. 모든 필수 API 키 준비:
   - Supabase URL & API 키
   - Veo API 키 & 엔드포인트
   - Gmail Service Account 정보
   - CRON_SECRET

## 배포 방법

### 방법 1: Vercel CLI (로컬)

```bash
# Vercel CLI 설치
npm install -g vercel

# 로그인
vercel login

# 프로젝트 배포
vercel

# 프로덕션 배포
vercel --prod
```

### 방법 2: Vercel 웹사이트 (권장)

1. [Vercel Dashboard](https://vercel.com/dashboard) 접속
2. "Add New" → "Project" 클릭
3. GitHub 리포지토리 선택
4. 프로젝트 설정:
   - Framework: **Next.js** 선택
   - Root Directory: `./` (기본값)
5. 환경 변수 설정 (아래 참조)
6. "Deploy" 클릭

## 환경 변수 설정

Vercel 대시보드에서:

1. 프로젝트 선택 → Settings
2. Environment Variables 섹션으로 이동
3. 다음 변수들을 추가:

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
VEO_API_KEY=your_veo_api_key
VEO_API_ENDPOINT=https://us-central1-aiplatform.googleapis.com/v1/...
GMAIL_SERVICE_ACCOUNT_EMAIL=your-service-account@your-project.iam.gserviceaccount.com
GMAIL_SERVICE_ACCOUNT_PRIVATE_KEY=-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n
GMAIL_PROJECT_ID=your-project-id
GMAIL_PRIVATE_KEY_ID=your-private-key-id
GMAIL_CLIENT_ID=your-client-id
GMAIL_FROM_EMAIL=your-email@gmail.com
CRON_SECRET=your_cron_secret_token
```

**각 변수별 Environment 설정:**

대부분의 변수는 다음 환경에 추가:
- ✅ Production
- ✅ Preview
- ✅ Development

NEXT_PUBLIC_* 변수는 모든 환경에서 사용됩니다.

## 배포 후 확인

### 1. 배포 상태 확인

Vercel 대시보드에서:
- Deployments 탭 확인
- 최신 배포의 상태가 "Ready"인지 확인

### 2. 도메인 설정

기본적으로 `your-project.vercel.app` 도메인이 할당됩니다.

**커스텀 도메인 추가:**
1. Settings → Domains
2. "Add" → 도메인 입력
3. DNS 레코드 설정 (가이드 참고)

### 3. 기본 기능 테스트

```bash
# 배포된 사이트 접속
https://your-project.vercel.app

# 테스트:
1. 회원가입 페이지 접속
2. Google OAuth 로그인 시도
3. 로그인 후 /upload 페이지 접근 가능한지 확인
```

## Edge Function 배포 (Supabase)

만약 Supabase Edge Function을 사용한다면:

```bash
# Supabase CLI를 통해 Edge Function 배포
supabase functions deploy process-generation

# 배포 후 환경 변수 설정
# Supabase Dashboard → Edge Functions → process-generation
# Environment Variables 탭에서 설정:
# - VEO_API_KEY
# - VEO_API_ENDPOINT
```

## Polling 설정 (Qstash 추천)

1. [Upstash Qstash](https://upstash.com/) 가입
2. 새 Cron Job 생성:
   - **Name**: check-generation-status
   - **URL**: `https://your-project.vercel.app/api/check-generation-status`
   - **Schedule**: `*/1 * * * *` (매 1분)
   - **Method**: GET
   - **Headers**:
     ```
     Authorization: Bearer your_cron_secret_token
     ```
   - **Timezone**: Asia/Seoul (또는 원하는 시간대)

3. 생성 후 "Test Run" 클릭하여 정상 동작 확인

응답 예시:
```json
{
  "success": true,
  "checked": 0,
  "completed": 0,
  "failed": 0,
  "stillProcessing": 0,
  "message": "No processing generations found"
}
```

## Database Webhook 설정 (Supabase)

Supabase 대시보드에서:

1. Database → Webhooks
2. "Create a new hook" 클릭
3. 설정:
   - **Table**: generations
   - **Event**: INSERT
   - **HTTP Endpoint**: `https://your-project.supabase.co/functions/v1/process-generation`
   - **HTTP Method**: POST

## 자동 배포 설정

GitHub와 연결하면 자동 배포가 활성화됩니다:

- **Push to main**: 자동으로 Preview 배포
- **Pull Request**: 자동으로 Preview 배포
- **Production branch (main)**: 병합 시 자동 프로덕션 배포

### 배포 취소

최근 배포를 롤백해야 하는 경우:

1. Vercel Dashboard → Deployments
2. 이전 버전 찾기
3. 클릭 → "Promote to Production"

## 성능 최적화

Vercel의 기본 설정이 대부분 최적화되어 있습니다.

### 추가 최적화 (선택사항)

**vercel.json 생성:**

```json
{
  "buildCommand": "next build",
  "outputDirectory": ".next",
  "env": {
    "NEXT_PUBLIC_SUPABASE_URL": "@next_public_supabase_url",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY": "@next_public_supabase_anon_key"
  },
  "functions": {
    "app/api/**/*.ts": {
      "memory": 1024,
      "maxDuration": 30
    }
  }
}
```

## 로깅 및 모니터링

### Vercel 로그 확인

```bash
# CLI를 통한 실시간 로그
vercel logs

# 특정 함수 로그
vercel logs /api/generations
```

### Supabase 로그 확인

```bash
# Edge Function 로그
supabase functions logs process-generation --project-ref your_project_ref
```

## 트러블슈팅

### 배포 실패

**빌드 로그 확인:**
1. Vercel Dashboard → Deployments
2. 실패한 배포 클릭
3. Build Logs 탭에서 에러 메시지 확인

일반적인 원인:
- 환경 변수 누락
- TypeScript 타입 에러
- 의존성 설치 실패

### 런타임 에러

**Vercel Functions 로그:**
```bash
vercel logs
```

**Supabase 로그:**
```bash
supabase functions logs process-generation
```

### 이미지 업로드 실패

- Supabase Storage 버킷 권한 확인
- CORS 설정 확인
- Storage URL이 public인지 확인

### 이메일 미발송

- Resend API 키 확인
- 환경 변수 설정 확인
- Resend 대시보드에서 Email Logs 확인

## 프로덕션 체크리스트

배포 전 다음을 확인하세요:

- [ ] 모든 환경 변수 설정됨
- [ ] Supabase Edge Function 배포됨
- [ ] Database Webhook 설정됨
- [ ] Polling 스케줄러 (Qstash) 설정됨
- [ ] 커스텀 도메인 설정됨 (선택사항)
- [ ] SSL 인증서 자동 할당됨 (Vercel 기본)
- [ ] 로컬 테스트 완료됨
- [ ] 스크린샷 촬영 (기능 확인용)

## 롤백

배포 후 문제가 발생하면:

```bash
# 이전 버전으로 롤백
vercel rollback

# 또는 Vercel 대시보드에서 이전 배포 선택 후
# "Promote to Production" 클릭
```

## 추가 리소스

- [Vercel 공식 문서](https://vercel.com/docs)
- [Next.js 배포 가이드](https://nextjs.org/docs/deployment)
- [Supabase Edge Functions](https://supabase.com/docs/guides/functions)

## 비용 관련

**Vercel 프리 플랜:**
- 월 100GB 대역폭
- Serverless Functions: 월 1백만 호출
- 충분한 대부분의 스타트업

**Supabase 프리 플랜:**
- 3개 프로젝트
- 월 50k 쿼리
- Edge Functions: 월 1.5백만 요청

필요시 Pro 플랜으로 업그레이드 가능합니다.
