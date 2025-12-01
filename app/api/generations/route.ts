import { createServerSupabaseClient } from '@/lib/supabase-server';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();

    // 사용자 인증 확인
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: '인증이 필요합니다' }, { status: 401 });
    }

    const body = await request.json();
    const { input_image_urls, user_email } = body;

    if (!input_image_urls || input_image_urls.length === 0) {
      return NextResponse.json(
        { error: '이미지 URL이 필요합니다' },
        { status: 400 }
      );
    }

    // generations 테이블에 INSERT
    const { data, error } = await supabase
      .from('generations')
      .insert({
        user_id: user.id,
        input_image_urls,
        status: 'PENDING',
        prompt: generatePrompt(input_image_urls.length),
      })
      .select()
      .single();

    if (error) {
      console.error('Database insert error:', error);
      return NextResponse.json(
        { error: '데이터베이스 오류: ' + error.message },
        { status: 500 }
      );
    }

    // 성공 응답 (Edge Function은 Database Webhook으로 자동 트리거됨)
    return NextResponse.json(
      {
        success: true,
        generationId: data.id,
        message: '영상 제작 요청이 등록되었습니다. 완료 후 메일로 알려드리겠습니다.',
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json(
      { error: '서버 오류가 발생했습니다' },
      { status: 500 }
    );
  }
}

/**
 * 이미지 개수에 따라 자동으로 프롬프트를 생성합니다.
 * 실제로는 더 복잡한 감정 분석이 들어갈 수 있습니다.
 */
function generatePrompt(imageCount: number): string {
  const prompts = [
    '소중한 추억들을 부드러운 음악과 함께 아름답게 담아낸 감성 영상',
    '따뜻한 감정이 담긴 회상의 시간, 추억의 순간들을 살짝 세련되게',
    '우리의 이야기를 담은 소중한 시간들, 감성적으로 녹여낸 영상',
    '행복했던 순간들을 모아 만든 하나의 꿈같은 이야기',
    '시간이 지나도 변하지 않는 소중한 기억들, 감성적인 영상으로',
  ];

  // 이미지 개수에 따라 다른 프롬프트 선택
  const index = (imageCount - 1) % prompts.length;
  return prompts[index];
}
