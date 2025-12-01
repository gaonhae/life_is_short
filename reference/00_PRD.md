---
Project: Life_is_short
Iscompleted:
tags:
  - Coding
  - Coding/LifeIsShort
---
## 프로젝트 개요

---

본 서비스는 이용자로부터 과거의 사진을 받아, 이를 모아 영상화하여 제공하는 서비스이다. 이용자가 추억을 더 잘 회상할 수 있도록 돕는다. 따라서 이용자가 이 서비스를 이용하고 싶은 마음이 들도록, 이용자의 감성을 자극하고, 이용자를 설득할 필요성이 있다. 서비스의 주 이용자는 20, 30대 여성으로 예상이 된다.

## 기술 스택

---

- typescript
    
- NextJS
    
- React
    
- Supabase (Auth, Database, Storage, Edge Functions)
    
- Vercel
    
- [[tanstack query]]
    
- Tailwind CSS
    
- Shadcn/ui
    
- Resend (메일 전송 기능을 위한 API)
    
- veo 3.1 (영상화 작업을 위한 API)

## 필요한 기능들 개요

---

- **로그인 / 회원가입**
    
    - 이메일을 통한 가입과 google OAuth, 총 2가지 선택지를 제공
        
    - 회원가입 당시 이용자에게 요구할 정보: 이메일, 비밀번호 (성명/전화번호 수집 안 함)
        
- **이미지 입력받기**
    
    - 최대 12장, 장당 5초의 영상을 제공.
        
    - 파일 탐색기에서 multi-select를 제공해야 함.
        
    - 파일 업로드 중 UX 개선을 위해 스켈레톤 로딩을 적용
        
    - Supabase Storage의 `public` 버킷(버킷명: `memories`)을 이용하여 이미지를 저장
        
- **이미지를 처리하여 영상화 (비동기 아키텍처)**
    
    - **작동 로직:**
        
        1. Next.js 클라이언트가 이미지를 업로드 후, `generations` 테이블에 `INSERT` 수행.
            
        2. Supabase의 **Database Webhook**이 이 `INSERT` 이벤트를 감지하여 **Supabase Edge Function**을 호출.
            
        3. 호출된 Edge Function이 백그라운드에서 Veo API를 호출하여 영상 생성 요청.
            
        4. 영상 생성이 완료될 때까지 대기(Polling 또는 Callback) 후, 완료되면 `output_video_url` 업데이트 및 상태 변경.
            
        5. 작업 완료 시 Resend API를 통해 이용자에게 이메일 전송.
            
    - **UI 피드백:**
        
        - 이미지 업로드 완료 직후 "완료 후 입력한 이메일로 알림과 URL을 제공하겠다"는 내용의 모달창을 띄워줌.
            
- **결과 제공**
    
    - 영상화 작업이 완료되면 이용자에게 메일을 전송.
        
    - 메일 내용에는 처리한 영상을 볼 수 있는 URL(Supabase Storage Public URL)이 포함됨.

## 화면의 구성

---

- 로그인/회원가입 페이지
    
- 사진을 입력하는 페이지

와 같이 단 2개의 페이지만 구현. 영상화 작업을 마친 영상은 이메일 내 URL을 통해 직접 접근하며, 별도의 웹 결과 페이지는 구현하지 않음.

## DB schema & Security

---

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
  input_image_urls TEXT[] NOT NULL, -- 다중 이미지 URL 배열
  prompt TEXT,                      -- (선택) 감성 프롬프트
  output_video_url TEXT,            -- 완료 후 업데이트될 영상 URL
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

-- 5. 회원가입 트리거 (Users 테이블 자동 동기화)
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