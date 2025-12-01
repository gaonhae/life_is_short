# Life is Short 🎬

과거의 사진들을 모아 감성 가득한 영상으로 제작해주는 서비스입니다.

## 프로젝트 개요

- **타겟 사용자**: 20, 30대 여성
- **주요 기능**: 사진 → 영상 변환 (자동 메일 발송)
- **기술 스택**: Next.js 14, React, TypeScript, Supabase, Tailwind CSS

## 주요 기능

### 1. 사용자 인증
- 이메일/비밀번호 회원가입 및 로그인
- Google OAuth 통합

### 2. 이미지 업로드
- 최대 12장까지 선택 가능
- 드래그 앤 드롭 지원
- 각 이미지는 Supabase Storage에 저장

### 3. 비동기 영상 생성
- Veo API (Google Vertex AI)를 이용한 영상 생성
- Supabase Edge Function으로 자동 트리거
- 주기적 폴링으로 상태 확인
- 완료 시 Gmail API를 통한 이메일 알림

## 프로젝트 구조

```
.
├── app/
│   ├── components/           # 클라이언트 컴포넌트
│   │   ├── auth-form.tsx
│   │   ├── image-uploader.tsx
│   │   └── completion-modal.tsx
│   ├── api/                  # API 라우트
│   │   ├── generations/
│   │   │   └── route.ts      # Generation 레코드 생성
│   │   └── check-generation-status/
│   │       └── route.ts      # 주기적 상태 확인
│   ├── auth/                 # 인증 관련 페이지
│   │   ├── login/
│   │   ├── signup/
│   │   ├── callback/
│   │   └── logout/
│   ├── upload/               # 메인 업로드 페이지
│   ├── layout.tsx
│   ├── page.tsx              # 홈페이지
│   └── globals.css
├── lib/
│   ├── supabase.ts           # 클라이언트 Supabase
│   ├── supabase-server.ts    # 서버 Supabase
│   ├── veo-api.ts            # Veo API 클라이언트
│   └── gmail-api.ts          # Gmail API 이메일 발송
├── types/
│   └── index.ts              # TypeScript 타입 정의
├── supabase/
│   ├── config.toml           # Supabase 로컬 설정
│   └── functions/
│       └── process-generation/
│           └── index.ts      # Edge Function
├── .env.local.example        # 환경 변수 템플릿
├── SETUP_GUIDE.md            # 상세 설정 가이드
└── package.json
```

## 빠른 시작

### 1. 클론 및 설치

```bash
git clone <repository>
cd LifeIsShort
npm install
```

### 2. 환경 변수 설정

`.env.local.example`을 복사하여 `.env.local` 생성 후 정보 입력:

```bash
cp .env.local.example .env.local
```

### 3. Supabase 설정

[SETUP_GUIDE.md](./SETUP_GUIDE.md)의 "Supabase 데이터베이스 설정" 섹션을 따르세요.

### 4. 로컬 개발 실행

```bash
npm run dev
```

브라우저: http://localhost:3000

## 데이터 흐름

```
1. 사용자가 이미지 선택
   ↓
2. 이미지 Supabase Storage에 업로드
   ↓
3. /api/generations POST 요청 (generations 테이블에 INSERT)
   ↓
4. Database Webhook이 INSERT 감지
   ↓
5. Edge Function 자동 트리거
   → Veo API에 영상 생성 요청
   ↓
6. 주기적 폴링 (/api/check-generation-status)
   → 상태 확인 및 업데이트
   ↓
7. 완료 시 Resend로 이메일 발송
   → 영상 URL 포함
```

## API 엔드포인트

### POST /api/generations
영상 생성 요청 생성

**요청:**
```json
{
  "input_image_urls": ["url1", "url2"],
  "user_email": "user@example.com"
}
```

**응답:**
```json
{
  "success": true,
  "generationId": "uuid",
  "message": "영상 제작 요청이 등록되었습니다"
}
```

### GET /api/check-generation-status
진행 중인 모든 generation의 상태 확인 (주기적 폴링)

**인증:** `Authorization: Bearer <CRON_SECRET>`

**응답:**
```json
{
  "success": true,
  "checked": 5,
  "completed": 2,
  "failed": 1,
  "stillProcessing": 2
}
```

## 환경 변수

| 변수 | 설명 | 필수 |
|------|------|------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase 프로젝트 URL | ✅ |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase 공개 키 | ✅ |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase 서비스 역할 키 | ✅ |
| `VEO_API_KEY` | Veo API 키 | ✅ |
| `VEO_API_ENDPOINT` | Veo API 엔드포인트 | ✅ |
| `GMAIL_SERVICE_ACCOUNT_EMAIL` | Gmail Service Account 이메일 | ✅ |
| `GMAIL_SERVICE_ACCOUNT_PRIVATE_KEY` | Gmail Service Account 비공개 키 | ✅ |
| `GMAIL_PROJECT_ID` | Google Cloud Project ID | ✅ |
| `GMAIL_PRIVATE_KEY_ID` | Google Cloud Private Key ID | ✅ |
| `GMAIL_CLIENT_ID` | Google Cloud Client ID | ✅ |
| `GMAIL_FROM_EMAIL` | 발신자 Gmail 주소 | ✅ |
| `CRON_SECRET` | 폴링 요청 보안 토큰 | ✅ |

## 기술 스택

- **프론트엔드**: Next.js 14, React 18, TypeScript
- **스타일링**: Tailwind CSS
- **백엔드**: Next.js API Routes, Supabase Edge Functions
- **데이터베이스**: Supabase PostgreSQL
- **파일 저장소**: Supabase Storage
- **인증**: Supabase Auth
- **외부 API**:
  - Veo API (Google Vertex AI) - 영상 생성
  - Gmail API (Google Cloud) - 이메일 발송

## 배포

Vercel에 배포하는 것을 권장합니다:

```bash
# Vercel CLI 설치
npm i -g vercel

# 배포
vercel
```

자세한 배포 가이드는 [SETUP_GUIDE.md](./SETUP_GUIDE.md)를 참고하세요.

## 주의사항

### Veo API 구현

현재 `lib/veo-api.ts`는 Google Vertex AI의 표준 구조를 가정하고 작성되었습니다.
실제 Veo API 문서에 따라 다음을 조정하세요:

- 요청 형식
- 응답 형식
- 상태 확인 엔드포인트
- 완료된 영상 URL 추출 로직

API 키와 엔드포인트만 `.env.local`에 입력하면 되도록 인터페이스가 분리되어 있습니다.

### Edge Function Timeout

Supabase Edge Function은 일반적으로 60초~수분의 제한 시간이 있습니다.
따라서:
- Edge Function은 Veo API 요청만 보내고 즉시 반환
- 실제 상태 확인은 별도의 폴링 메커니즘 사용

## 라이선스

MIT

## 지원

문제가 발생하면 [SETUP_GUIDE.md](./SETUP_GUIDE.md)의 "트러블슈팅" 섹션을 참고하세요.
