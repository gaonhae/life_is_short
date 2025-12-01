import type { Metadata } from 'next';
import { createServerSupabaseClient } from '@/lib/supabase-server';
import '@/app/globals.css';

export const metadata: Metadata = {
  title: 'Life is Short - 추억을 영상으로',
  description: '과거의 사진들을 모아 감성 가득한 영상으로 제작해보세요',
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <html lang="ko">
      <body className="bg-gray-50">
        <header className="bg-white border-b border-gray-200">
          <nav className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
            <h1 className="text-2xl font-bold text-indigo-600">
              Life is Short
            </h1>
            <div className="flex items-center gap-4">
              {user ? (
                <>
                  <span className="text-sm text-gray-600">{user.email}</span>
                  <form action="/auth/logout" method="POST">
                    <button
                      type="submit"
                      className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg"
                    >
                      로그아웃
                    </button>
                  </form>
                </>
              ) : null}
            </div>
          </nav>
        </header>
        <main className="max-w-6xl mx-auto px-4 py-8">
          {children}
        </main>
      </body>
    </html>
  );
}
