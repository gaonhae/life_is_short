import Link from 'next/link';
import { createServerSupabaseClient } from '@/lib/supabase-server';
import { redirect } from 'next/navigation';

export default async function HomePage() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // 로그인한 사용자는 업로드 페이지로 리다이렉트
  if (user) {
    redirect('/upload');
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-indigo-50 to-blue-50">
      <div className="text-center space-y-8">
        <div>
          <h1 className="text-5xl font-bold text-gray-900 mb-4">
            Life is Short
          </h1>
          <p className="text-xl text-gray-600">
            과거의 사진들을 모아 감성 가득한 영상으로 제작해보세요
          </p>
        </div>

        <div className="space-y-4">
          <p className="text-gray-700 max-w-md mx-auto">
            소중한 추억들을 선택하면, 우리가 멋진 영상으로 만들어 메일로 보내드립니다.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            href="/auth/login"
            className="px-8 py-3 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 transition-colors"
          >
            로그인
          </Link>
          <Link
            href="/auth/signup"
            className="px-8 py-3 border-2 border-indigo-600 text-indigo-600 rounded-lg font-medium hover:bg-indigo-50 transition-colors"
          >
            회원가입
          </Link>
        </div>
      </div>
    </div>
  );
}
