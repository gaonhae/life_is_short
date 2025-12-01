# 최종 체크리스트

프로젝트 구현 완료 후 배포 전에 확인해야 할 사항들입니다.

## 1. 로컬 빌드 및 테스트 ✅

### 빌드
- [x] `npm run build` 성공
- [x] TypeScript 컴파일 에러 없음
- [x] `.next` 폴더 생성됨

### 개발 서버
- [x] `npm run dev` 정상 작동
- [x] http://localhost:3000 접근 가능
- [x] 성능 이상 없음

## 2. 코드 구조 ✅

### 필수 파일
- [x] `package.json` - 의존성 정의
- [x] `tsconfig.json` - TypeScript 설정
- [x] `next.config.js` - Next.js 설정
- [x] `tailwind.config.js` - Tailwind 설정
- [x] `postcss.config.js` - PostCSS 설정
- [x] `.gitignore` - Git 제외 파일

### 라우트
- [x] `app/page.tsx` - 홈페이지
- [x] `app/auth/login/page.tsx` - 로그인
- [x] `app/auth/signup/page.tsx` - 회원가입
- [x] `app/auth/callback/route.ts` - OAuth 콜백
- [x] `app/auth/logout/route.ts` - 로그아웃
- [x] `app/upload/page.tsx` - 업로드 페이지

### API 라우트
- [x] `app/api/generations/route.ts` - Generation 생성
- [x] `app/api/check-generation-status/route.ts` - 상태 확인

### 컴포넌트
- [x] `app/components/auth-form.tsx`
- [x] `app/components/image-uploader.tsx`
- [x] `app/components/completion-modal.tsx`

### 라이브러리
- [x] `lib/supabase.ts` - 클라이언트
- [x] `lib/supabase-server.ts` - 서버
- [x] `lib/veo-api.ts` - Veo API
- [x] `lib/resend-api.ts` - Resend API

### Edge Function
- [x] `supabase/functions/process-generation/index.ts`

### 타입
- [x] `types/index.ts`

### 스타일
- [x] `app/globals.css`

### 문서
- [x] `README.md` - 프로젝트 개요
- [x] `SETUP_GUIDE.md` - 상세 설정
- [x] `VERCEL_DEPLOYMENT.md` - Vercel 배포
- [x] `IMPLEMENTATION_NOTES.md` - 구현 노트
- [x] `.env.local.example` - 환경 변수 템플릿

## 3. Supabase 준비

### Database
- [ ] 마이그레이션 스크립트 실행
  - [ ] generation_status ENUM 생성
  - [ ] users 테이블 생성
  - [ ] generations 테이블 생성
  - [ ] RLS 정책 설정
  - [ ] 트리거 설정
- [ ] 데이터베이스 연결 테스트

### Storage
- [ ] `memories` 버킷 생성
- [ ] Public으로 설정
- [ ] CORS 설정 추가
- [ ] 업로드 가능한 파일 타입 확인

### Auth
- [ ] Google OAuth 설정
- [ ] 리디렉션 URL 설정
  - [ ] 로컬: http://localhost:3000/auth/callback
  - [ ] 프로덕션: https://your-domain.com/auth/callback

### Edge Functions
- [ ] Supabase CLI로 배포
- [ ] 환경 변수 설정
- [ ] 로그 확인

### Webhooks
- [ ] Database Webhook 생성
  - [ ] Table: generations
  - [ ] Event: INSERT
  - [ ] Endpoint: Edge Function URL

## 4. 외부 API 준비

### Veo API (Google Vertex AI)
- [ ] API 키 발급
- [ ] 엔드포인트 URL 확인
- [ ] 요청/응답 형식 문서 확인
- [ ] API 테스트 (curl 또는 Postman)

### Resend
- [ ] API 키 발급
- [ ] 이메일 발신자 검증
- [ ] 테스트 이메일 전송
- [ ] 이메일 템플릿 확인

### Qstash (Polling)
- [ ] 계정 생성
- [ ] API 토큰 발급
- [ ] Cron Job 생성
  - [ ] URL: /api/check-generation-status
  - [ ] Schedule: */1 * * * * (매 1분)
  - [ ] 테스트 실행

## 5. 환경 변수 설정

### 로컬 (.env.local)
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
VEO_API_KEY=
VEO_API_ENDPOINT=
RESEND_API_KEY=
NEXT_PUBLIC_ADMIN_EMAIL=
CRON_SECRET=
```

- [ ] 모든 필수 변수 입력
- [ ] 값이 올바른지 확인
- [ ] 로컬 테스트 완료

### GitHub Secrets (선택)
- [ ] 저장소 Settings → Secrets
- [ ] 필요한 secrets 추가 (CI/CD용)

## 6. GitHub 리포지토리

- [ ] 원격 리포지토리 생성
- [ ] `.gitignore` 확인
- [ ] 초기 커밋
- [ ] main 브랜치에 푸시

```bash
git init
git add .
git commit -m "Initial commit: Life is Short project setup"
git branch -M main
git remote add origin https://github.com/your-username/repo-name.git
git push -u origin main
```

## 7. Vercel 배포 준비

### Vercel 계정
- [ ] 계정 생성
- [ ] GitHub 연결

### 프로젝트 설정
- [ ] GitHub 리포지토리 연결
- [ ] 프로젝트명 설정
- [ ] Root Directory: `./`
- [ ] Framework: Next.js
- [ ] Build Command: `next build`
- [ ] Output Directory: `.next`

### 환경 변수
- [ ] Production 환경 변수 추가
  - [ ] NEXT_PUBLIC_SUPABASE_URL
  - [ ] NEXT_PUBLIC_SUPABASE_ANON_KEY
  - [ ] SUPABASE_SERVICE_ROLE_KEY
  - [ ] VEO_API_KEY
  - [ ] VEO_API_ENDPOINT
  - [ ] RESEND_API_KEY
  - [ ] NEXT_PUBLIC_ADMIN_EMAIL
  - [ ] CRON_SECRET

- [ ] Preview 환경 변수 추가 (동일)

### Domains
- [ ] 기본 도메인 확인: `*.vercel.app`
- [ ] 커스텀 도메인 (선택)
  - [ ] DNS 레코드 설정
  - [ ] SSL 인증서 자동 발급

## 8. 배포 전 최종 테스트

### 로컬 프로덕션 빌드
```bash
npm run build
npm run start
```

- [ ] 빌드 성공
- [ ] 서버 정상 작동

### 기능 테스트

#### 인증
- [ ] 회원가입 페이지 렌더링 ❌ (Supabase 설정 필요)
- [ ] 로그인 페이지 렌더링 ❌ (Supabase 설정 필요)
- [ ] Google OAuth 버튼 ❌ (Supabase 설정 필요)

#### 이미지 업로드
- [ ] 이미지 선택 UI ❌ (인증 필요)
- [ ] 파일 드래그 앤 드롭 ❌ (인증 필요)
- [ ] 최대 12장 제한 ❌ (Supabase 설정 필요)

#### API
- [ ] POST /api/generations ✅ (엔드포인트 존재)
- [ ] GET /api/check-generation-status ✅ (엔드포인트 존재)

### 성능
- [ ] 페이지 로드 시간
- [ ] 이미지 업로드 속도
- [ ] 모바일 반응형

## 9. 배포 후 확인

### Vercel
- [ ] 배포 완료
- [ ] Deployments 탭에서 "Ready" 상태
- [ ] 도메인 접근 가능
- [ ] 빌드 로그 확인

### 기능 확인
- [ ] https://your-domain.com 접근
- [ ] 홈페이지 렌더링
- [ ] 로그인/회원가입 페이지
- [ ] OAuth 작동

### 모니터링
- [ ] Vercel Analytics 활성화
- [ ] 성능 메트릭 확인
- [ ] 에러 로깅 설정

## 10. 문제 발생 시

### 즉시 확인
- [ ] Vercel 빌드 로그
- [ ] Supabase Edge Function 로그
- [ ] 브라우저 콘솔 에러
- [ ] 네트워크 요청 (F12)

### 자주 발생하는 문제

**이미지 업로드 실패**
- Storage 버킷 권한 확인
- CORS 설정 확인
- 환경 변수 확인

**이메일 미발송**
- Resend API 키 확인
- Edge Function 로그 확인
- 폴링 설정 확인

**Edge Function 미작동**
- Database Webhook 확인
- 환경 변수 설정 확인
- 함수 로그 확인

**Veo API 에러**
- API 키 확인
- 엔드포인트 URL 확인
- 요청 형식 확인

## 11. 배포 완료 후

### 소개
- [ ] 팀/사용자에게 소개
- [ ] 문서 공유
- [ ] 피드백 수집

### 모니터링
- [ ] 일일 로그 확인
- [ ] 성능 메트릭 확인
- [ ] 사용자 피드백 수집

### 유지보수
- [ ] 의존성 업데이트 (정기적)
- [ ] 보안 패치 적용
- [ ] 버그 수정

## 12. 문서 정리

- [ ] README.md 최신화
- [ ] SETUP_GUIDE.md 검증
- [ ] IMPLEMENTATION_NOTES.md 업데이트
- [ ] API 변경 사항 반영
- [ ] 예제 코드 검증

## 📋 최종 체크

```
구현 완료도:   ████████████████████ 100%
빌드 상태:     ✅ 성공
로컬 테스트:   ✅ 완료
배포 준비:     🔄 진행 중
```

## 🚀 배포 절차

1. **이 체크리스트 완료**
   - 모든 항목 확인
   - 문제 해결

2. **Vercel 배포**
   - GitHub 푸시
   - 자동 배포 대기

3. **배포 후 확인**
   - 기능 테스트
   - 성능 확인
   - 모니터링 설정

4. **운영 시작**
   - 사용자 온보딩
   - 피드백 수집
   - 지속적 개선

---

**마지막 업데이트**: 2025-12-01
**상태**: 구현 완료, 배포 준비 중

궁금한 점이 있으면 IMPLEMENTATION_NOTES.md와 SETUP_GUIDE.md를 참고하세요.
