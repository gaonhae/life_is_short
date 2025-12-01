# Gmail API 마이그레이션 가이드

이 문서는 이메일 발송을 Resend에서 Gmail API로 변경한 내용을 설명합니다.

## 변경 사항 요약

| 항목 | 이전 (Resend) | 현재 (Gmail API) |
|------|--------------|-----------------|
| **라이브러리** | `resend` | `googleapis` |
| **인증 방식** | API Key | Google Service Account |
| **설정 복잡도** | 낮음 | 중간 |
| **비용** | 유료 | 무료 (Google Cloud) |
| **이메일 주소** | Resend 계정 | Gmail 주소 |

## 영향받는 파일들

### 1. 코드 변경

#### 제거된 파일
- ❌ `lib/resend-api.ts` → 삭제됨

#### 새로운 파일
- ✅ `lib/gmail-api.ts` → 새로 생성됨

#### 수정된 파일

**app/api/check-generation-status/route.ts**
```typescript
// 변경 전
import { sendVideoCompletionEmail } from '@/lib/resend-api';

// 변경 후
import { sendVideoCompletionEmail } from '@/lib/gmail-api';
```

### 2. 의존성 변경

**package.json**
```diff
- "resend": "^2.0.0",
+ "googleapis": "^118.0.0",
```

### 3. 환경 변수 변경

#### 제거된 환경 변수
- ❌ `RESEND_API_KEY`
- ❌ `NEXT_PUBLIC_ADMIN_EMAIL`

#### 새로운 환경 변수
- ✅ `GMAIL_SERVICE_ACCOUNT_EMAIL` - Google Service Account 이메일
- ✅ `GMAIL_SERVICE_ACCOUNT_PRIVATE_KEY` - Service Account 비공개 키
- ✅ `GMAIL_PROJECT_ID` - Google Cloud 프로젝트 ID
- ✅ `GMAIL_PRIVATE_KEY_ID` - Google Cloud 비공개 키 ID
- ✅ `GMAIL_CLIENT_ID` - Google Cloud 클라이언트 ID
- ✅ `GMAIL_FROM_EMAIL` - 발신자 Gmail 주소

### 4. 문서 업데이트

업데이트된 문서들:
- ✅ `SETUP_GUIDE.md` - "4. Gmail API 설정" 섹션 추가
- ✅ `README.md` - Gmail API 참조로 변경
- ✅ `IMPLEMENTATION_NOTES.md` - Gmail API 구성 섹션 추가
- ✅ `VERCEL_DEPLOYMENT.md` - Gmail 환경 변수로 변경
- ✅ `.env.local.example` - Gmail 환경 변수로 변경

## 설정 단계

### Step 1: Google Cloud 프로젝트 설정

1. [Google Cloud Console](https://console.cloud.google.com/) 접속
2. 새 프로젝트 생성 또는 기존 프로젝트 선택
3. 프로젝트 ID 기록

### Step 2: Gmail API 활성화

1. "APIs & Services" → "Library" 이동
2. "Gmail API" 검색 및 활성화

### Step 3: Service Account 생성

1. "APIs & Services" → "Credentials" 이동
2. "Create Credentials" → "Service Account" 선택
3. 정보 입력 후 생성
4. "Keys" 탭 → "Add Key" → "Create new key" → JSON 선택
5. JSON 파일 다운로드

### Step 4: 환경 변수 설정

다운로드한 JSON에서 정보 추출:

```json
{
  "project_id": "your-project-id",
  "private_key_id": "your-private-key-id",
  "private_key": "-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n",
  "client_email": "your-service-account@your-project.iam.gserviceaccount.com",
  "client_id": "your-client-id"
}
```

`.env.local`에 입력:

```bash
GMAIL_SERVICE_ACCOUNT_EMAIL=your-service-account@your-project.iam.gserviceaccount.com
GMAIL_SERVICE_ACCOUNT_PRIVATE_KEY=-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n
GMAIL_PROJECT_ID=your-project-id
GMAIL_PRIVATE_KEY_ID=your-private-key-id
GMAIL_CLIENT_ID=your-client-id
GMAIL_FROM_EMAIL=your-email@gmail.com
```

**⚠️ 중요**: Private Key의 개행은 `\n`으로 그대로 입력하세요.

### Step 5: Gmail 주소 설정

**옵션 A: 개인 Gmail**
- 이미 소유한 Gmail 주소 사용
- Service Account 신뢰 설정 필요

**옵션 B: Google Workspace (권장)**
- Workspace 관리자 계정
- 도메인 위임 설정 가능

### Step 6: 의존성 설치

```bash
npm install
```

## Gmail API 작동 원리

### 이메일 생성 프로세스

```
User Request
    ↓
/api/check-generation-status (Polling)
    ↓
Gmail API credentials 로드
    ↓
Service Account 인증
    ↓
이메일 메시지 생성 (Base64 인코딩)
    ↓
gmail.users.messages.send() 호출
    ↓
이메일 발송 완료
```

### 코드 흐름

```typescript
// lib/gmail-api.ts
1. Google Auth 클라이언트 초기화
   └─ Service Account 키 로드

2. Gmail API 클라이언트 생성
   └─ gmail.v1 인스턴스

3. 이메일 메시지 생성
   ├─ From, To, Subject 헤더
   ├─ HTML 콘텐츠
   └─ Base64 인코딩

4. 메시지 발송
   └─ gmail.users.messages.send({ userId: 'me', raw: message })
```

## 주요 기능

### 자동 개행 처리

```typescript
const privateKey = GMAIL_SERVICE_ACCOUNT_PRIVATE_KEY.replace(/\\n/g, '\n');
```

환경 변수의 `\n`을 실제 개행으로 변환합니다.

### Base64 이메일 인코딩

Gmail API는 RFC 5322 형식의 이메일을 Base64로 인코딩하여 전송합니다.

```typescript
function encodeEmail(email: string): string {
  return Buffer.from(email)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}
```

### 이메일 템플릿

```html
<h2>영상 제작이 완료되었습니다!</h2>
<p>소중한 추억들이 멋진 영상으로 제작되었습니다.</p>
<a href="${videoUrl}">영상 보기</a>
```

## 문제 해결

### Gmail API 에러: "Quota exceeded"

**원인**: 일일 요청 제한 초과
**해결**: Google Cloud 대시보드에서 할당량 확인 및 증가 요청

### 이메일 발송 안 됨

**체크 리스트**:
- [ ] Gmail API가 활성화되었는가?
- [ ] Service Account 키가 올바른가?
- [ ] Private Key의 개행이 `\n`으로 입력되었는가?
- [ ] GMAIL_FROM_EMAIL이 유효한 Gmail 주소인가?

### "Insufficient permissions" 에러

**원인**: Service Account가 Gmail API 권한이 없음
**해결**:
1. Google Cloud Console에서 Service Account 확인
2. "Grant roles" → "Gmail API" 권한 추가

### "Service Account not found" 에러

**원인**: GMAIL_SERVICE_ACCOUNT_EMAIL이 잘못됨
**해결**: JSON 파일의 `client_email` 정확하게 입력

## 마이그레이션 체크리스트

- [ ] Google Cloud 프로젝트 생성
- [ ] Gmail API 활성화
- [ ] Service Account 생성
- [ ] JSON 키 파일 다운로드
- [ ] 환경 변수 설정
- [ ] `npm install` 실행
- [ ] `npm run build` 성공 확인
- [ ] 로컬 테스트
- [ ] Vercel 환경 변수 설정
- [ ] 프로덕션 배포
- [ ] 이메일 발송 테스트

## 비용 비교

### Resend
- 무료: 100 이메일/일
- 유료: $0.20 / 이메일

### Gmail API (Google Cloud)
- 완전 무료
- 일일 제한: 무제한 (스팸 방지)

## 참고 자료

- [Gmail API 공식 문서](https://developers.google.com/gmail/api)
- [Google API Client Library](https://github.com/googleapis/google-api-nodejs-client)
- [Service Account 설정](https://cloud.google.com/iam/docs/service-accounts)
- [이메일 RFC 5322](https://tools.ietf.org/html/rfc5322)

## 추가 기능 (향후 개선)

- [ ] 여러 이메일 주소로 전송
- [ ] 첨부 파일 지원
- [ ] 이메일 템플릿 커스터마이징
- [ ] 이메일 전송 로그 기록
- [ ] 재시도 메커니즘

---

**마지막 업데이트**: 2025-12-01
**상태**: 마이그레이션 완료, 빌드 성공 ✅
