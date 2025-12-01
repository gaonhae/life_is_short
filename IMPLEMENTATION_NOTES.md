# 구현 노트

이 문서는 프로젝트의 핵심 구현 사항과 API 통합 포인트를 설명합니다.

## 1. 아키텍처 개요

```
┌─────────────────────────────────────────────────────────┐
│                    Client (Next.js)                     │
│  - Auth Pages (Login/Signup)                           │
│  - Image Uploader (Supabase Storage)                   │
│  - Completion Modal                                     │
└────────────────────┬────────────────────────────────────┘
                     │
        ┌────────────┴────────────┬──────────────────┐
        │                         │                  │
        ▼                         ▼                  ▼
┌──────────────┐         ┌──────────────┐    ┌──────────────┐
│  Supabase    │         │ Next.js API  │    │  Gmail API   │
│  Auth        │         │  Routes      │    │   (Email)    │
└──────────────┘         └──────────────┘    └──────────────┘
        │                         │
        │                    ┌────┴─────┐
        │                    │           │
        │                    ▼           ▼
        │            ┌──────────────┐  ┌──────────────┐
        │            │  Supabase    │  │  Supabase    │
        │            │  Database    │  │  Storage     │
        │            └──────────────┘  └──────────────┘
        │                    ▲
        │                    │
        │            ┌───────┴────────┐
        │            │                │
        │            ▼                ▼
        │    ┌──────────────┐  ┌──────────────┐
        │    │  Edge        │  │   Polling    │
        │    │  Function    │  │  (Qstash)    │
        │    └──────────────┘  └──────────────┘
        │            │                │
        │            └────────┬───────┘
        │                     │
        │                     ▼
        │            ┌──────────────┐
        │            │  Veo API     │
        │            │  (Google)    │
        │            └──────────────┘
        │
        └────────────────────────────────────────┘
                (Cookie-based Auth)
```

## 2. 데이터 흐름

### 2.1 회원가입/로그인
```
User Input
    ↓
AuthForm Component (Client)
    ↓
Supabase Auth.signUp() / Auth.signInWithPassword()
    ↓
Supabase Auth (PostgreSQL trigger)
    ↓
Users table INSERT (handle_new_user trigger)
    ↓
Redirect to /upload
```

### 2.2 이미지 업로드
```
User selects images
    ↓
ImageUploader Component (Client)
    ↓
Preview generation (local)
    ↓
Supabase Storage upload (memories bucket)
    ↓
Get public URL
    ↓
Store in component state
```

### 2.3 영상 생성 요청
```
Submit button click
    ↓
POST /api/generations
    ↓
Create Generation record (status: PENDING)
    ↓
Database Webhook triggers
    ↓
Edge Function: process-generation called
    ↓
Veo API submit request
    ↓
Get operationId
    ↓
Return success to client
    ↓
Show completion modal
```

### 2.4 상태 확인 및 완료
```
Qstash triggers /api/check-generation-status (매 1분)
    ↓
Query all PROCESSING generations
    ↓
For each generation:
    ├─ Check Veo API status (operationId)
    ├─ If COMPLETED:
    │   ├─ Update DB (output_video_url, status: COMPLETED)
    │   └─ Send email via Resend
    ├─ If FAILED:
    │   └─ Update DB (status: FAILED)
    └─ If PROCESSING: (continue polling)
```

## 3. 핵심 파일 설명

### 3.1 인증 관련
- `app/auth/login/page.tsx` - 로그인 페이지
- `app/auth/signup/page.tsx` - 회원가입 페이지
- `app/auth/callback/route.ts` - OAuth 콜백
- `app/auth/logout/route.ts` - 로그아웃
- `app/components/auth-form.tsx` - 인증 폼 컴포넌트
- `lib/supabase.ts` - 클라이언트 Supabase
- `lib/supabase-server.ts` - 서버 Supabase

### 3.2 이미지 업로드
- `app/upload/page.tsx` - 메인 업로드 페이지
- `app/components/image-uploader.tsx` - 이미지 업로더 컴포넌트
- `app/components/completion-modal.tsx` - 완료 모달

### 3.3 API 및 처리
- `app/api/generations/route.ts` - Generation 생성
- `app/api/check-generation-status/route.ts` - 상태 확인 (폴링)
- `supabase/functions/process-generation/index.ts` - Edge Function

### 3.4 외부 API
- `lib/veo-api.ts` - Veo API 클라이언트
- `lib/resend-api.ts` - Resend 이메일 API

### 3.5 타입 정의
- `types/index.ts` - TypeScript 타입

## 4. Veo API 통합 (중요)

### 현재 구현

`lib/veo-api.ts`는 Google Vertex AI의 표준 구조를 가정합니다:

```typescript
// 요청 형식 (가정)
{
  instances: [
    {
      images: ["url1", "url2"],
      prompt: "감성 가득한 영상...",
      duration: "10s"
    }
  ]
}

// 응답 형식 (가정)
{
  name: "projects/.../operations/...",
  done: false
}
```

### 실제 구현 시 조정 필요

실제 Veo API 문서를 받으면:

1. **요청 형식 수정**
   - `submitVeoGenerationRequest()` 함수 본문 수정
   - 헤더, 인증 방식 확인

2. **응답 형식 수정**
   - `operationId` 추출 로직 수정
   - 상태 필드명 확인

3. **상태 확인 수정**
   - `checkVeoGenerationStatus()` 함수의 엔드포인트 수정
   - 응답에서 videoUrl 추출 로직 수정

4. **Environment Variables 추가**
   - `.env.local`에 다음 추가:
     ```
     VEO_API_KEY=your_actual_key
     VEO_API_ENDPOINT=actual_endpoint_url
     ```
   - Vercel에서도 추가

### Edge Function에서의 사용

```typescript
// supabase/functions/process-generation/index.ts
// submitToVeoAPI() 함수에서 실제 API 호출
await submitToVeoAPI(generation);
```

## 5. 폴링 메커니즘

### 왜 폴링인가?

Supabase Edge Function은 제한된 실행 시간(일반적으로 60초)이 있습니다.
Veo API의 영상 생성은 몇 분~수십 분이 걸릴 수 있으므로,
외부 스케줄러에서 주기적으로 상태를 확인합니다.

### 구현 방식

**Qstash 사용 (권장):**
- 간단한 설정
- 무료 플랜 포함
- 안정적인 실행 보장

**Supabase pg_cron 사용 (대안):**
- Supabase 내장
- 추가 비용 없음
- 더 많은 제어 가능

### 상태 확인 엔드포인트

```
GET /api/check-generation-status
Authorization: Bearer <CRON_SECRET>
```

**응답:**
```json
{
  "success": true,
  "checked": 5,      // 확인한 진행 중인 generation 수
  "completed": 2,    // 완료된 것
  "failed": 1,       // 실패한 것
  "stillProcessing": 2  // 아직 진행 중인 것
}
```

## 6. 이메일 발송

### Resend API 설정

```typescript
// lib/resend-api.ts
await sendVideoCompletionEmail(
  recipientEmail: string,
  videoUrl: string
);
```

### 이메일 내용

- **제목**: "영상 제작이 완료되었습니다"
- **본문**: 간단한 HTML (URL 포함)

Gmail API Service Account 인증을 사용합니다.

## 6.5 Gmail API 구성

```typescript
// lib/gmail-api.ts
// Google Service Account를 사용한 Gmail API 통합
// 환경 변수: GMAIL_SERVICE_ACCOUNT_EMAIL, GMAIL_SERVICE_ACCOUNT_PRIVATE_KEY 등
```

**설정 프로세스:**
1. Google Cloud 프로젝트 생성
2. Gmail API 활성화
3. Service Account 생성
4. Service Account 키 (JSON) 다운로드
5. JSON에서 정보 추출하여 환경 변수에 입력

**주의사항:**
- Private Key의 개행은 `\n`으로 입력
- Gmail API 사용 전 Google Workspace 또는 개인 계정 설정 필요

## 7. Database 구조

### Users 테이블
```sql
id (UUID) - auth.users(id)와 연결
email (TEXT)
created_at (TIMESTAMPTZ)
```

### Generations 테이블
```sql
id (UUID) - Primary Key
user_id (UUID) - users(id) 참조
status (generation_status ENUM)
  - PENDING: 대기 중
  - PROCESSING: 생성 중
  - COMPLETED: 완료
  - FAILED: 실패
input_image_urls (TEXT[]) - 업로드된 이미지 URL 배열
prompt (TEXT) - 자동 생성된 프롬프트
output_video_url (TEXT) - 완료 후 설정
created_at (TIMESTAMPTZ)
updated_at (TIMESTAMPTZ)
```

### RLS 정책

- Users: 자신의 데이터만 조회 가능
- Generations: 자신의 generation만 조회/삽입 가능

## 8. 환경 변수

### 필수 변수

```
NEXT_PUBLIC_SUPABASE_URL          # Supabase 프로젝트 URL
NEXT_PUBLIC_SUPABASE_ANON_KEY     # Supabase 공개 키
SUPABASE_SERVICE_ROLE_KEY         # 서버 측 권한 필요 시
VEO_API_KEY                       # Veo API 키 (실제 값)
VEO_API_ENDPOINT                  # Veo API 엔드포인트 (실제 URL)

# Gmail API
GMAIL_SERVICE_ACCOUNT_EMAIL       # Service Account 이메일
GMAIL_SERVICE_ACCOUNT_PRIVATE_KEY # Service Account Private Key
GMAIL_PROJECT_ID                  # Google Cloud Project ID
GMAIL_PRIVATE_KEY_ID              # Google Cloud Private Key ID
GMAIL_CLIENT_ID                   # Google Cloud Client ID
GMAIL_FROM_EMAIL                  # 발신자 Gmail 주소
```

### 선택사항

```
CRON_SECRET                       # 폴링 보안 토큰
```

## 9. 보안 고려사항

### RLS (Row Level Security)
- 모든 사용자는 자신의 데이터만 접근 가능
- 서버 측 데이터 검증 필수

### API 키 보안
- `.env.local`은 `.gitignore`에 포함
- CRON_SECRET으로 폴링 엔드포인트 보호
- 프로덕션 환경에서는 Vercel Secrets 사용

### CORS
- Supabase Storage CORS 설정 필요
- 배포된 도메인 추가

## 10. 배포 체크리스트

### 로컬 테스트
- [x] npm run build 성공
- [x] npm run start 작동
- [ ] 회원가입 테스트 (Supabase 설정 필요)
- [ ] 로그인 테스트 (Supabase 설정 필요)
- [ ] 이미지 업로드 테스트 (Supabase Storage 설정 필요)

### Supabase 설정
- [ ] Database 마이그레이션 실행
- [ ] Storage 버킷 생성 (memories)
- [ ] RLS 정책 설정
- [ ] Database Webhook 설정
- [ ] Edge Function 배포

### 외부 서비스
- [ ] Veo API 키 & 엔드포인트 확인
- [ ] Resend API 키 확인
- [ ] Qstash 설정 (또는 pg_cron)

### Vercel 배포
- [ ] 환경 변수 모두 입력
- [ ] 배포 성공 확인
- [ ] 기능 테스트

## 11. 문제 해결

### Edge Function이 트리거 안 됨
1. Database Webhook 설정 확인
2. Edge Function 로그 확인: `supabase functions logs process-generation`
3. Veo API 키 설정 확인

### 이메일 미발송
1. Resend API 키 확인
2. 수신자 이메일 주소 확인
3. Resend 대시보드 로그 확인

### 이미지 업로드 실패
1. Storage 버킷 public 설정 확인
2. CORS 정책 확인
3. 파일 크기 제한 확인 (기본 50MB)

### 폴링이 작동 안 함
1. Qstash 또는 pg_cron 설정 확인
2. CRON_SECRET 일치 확인
3. /api/check-generation-status 엔드포인트 접근 테스트

## 12. 성능 최적화

### 이미지 업로드
- 클라이언트 측 미리보기 생성 (로컬)
- 병렬 업로드 가능 (향후 개선)
- 스켈레톤 로딩 UI

### 데이터베이스
- RLS 인덱싱 자동 최적화
- Supabase 기본 쿼리 최적화 적용

### 영상 생성
- Veo API의 병렬 처리 활용
- 주기적 폴링으로 효율적인 상태 관리

## 13. 향후 개선 사항

- [ ] 진행 상황 실시간 업데이트 (WebSocket)
- [ ] 더 정교한 프롬프트 생성 (AI 기반)
- [ ] 사용자 히스토리 페이지
- [ ] 영상 공유 기능
- [ ] 배치 처리 최적화
- [ ] 에러 재시도 로직

---

이 문서는 구현 과정에서 업데이트됩니다.
API 문서 획득 시 즉시 Veo API 통합 부분을 업데이트하세요.
