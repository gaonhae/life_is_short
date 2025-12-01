import { createServerSupabaseClient } from '@/lib/supabase-server';
import { NextRequest, NextResponse } from 'next/server';
import { checkVeoGenerationStatus } from '@/lib/veo-api';
import { sendVideoCompletionEmail } from '@/lib/gmail-api';

/**
 * 주기적으로 호출되어 진행 중인 generation의 상태를 확인합니다.
 * Qstash, pg_cron, 또는 외부 스케줄러에서 호출할 수 있습니다.
 */
export async function GET(request: NextRequest) {
  // 보안: CRON 토큰 검증 (선택사항)
  const authHeader = request.headers.get('authorization');
  const expectedToken = process.env.CRON_SECRET;

  if (expectedToken && authHeader !== `Bearer ${expectedToken}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const supabase = await createServerSupabaseClient();

    // 'PROCESSING' 상태인 모든 generation 조회
    const { data: generations, error: fetchError } = await supabase
      .from('generations')
      .select('*')
      .eq('status', 'PROCESSING');

    if (fetchError) {
      console.error('Database fetch error:', fetchError);
      return NextResponse.json(
        { error: 'Database error: ' + fetchError.message },
        { status: 500 }
      );
    }

    if (!generations || generations.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No processing generations found',
        checked: 0,
      });
    }

    console.log(`Checking status of ${generations.length} generations`);

    let completed = 0;
    let failed = 0;
    let stillProcessing = 0;

    for (const generation of generations) {
      try {
        // Veo API에서 상태 확인
        // 주의: 실제 operationId 저장이 필요합니다.
        // 현재는 generation ID를 사용하고 있으므로 조정 필요
        const status = await checkVeoGenerationStatus(generation.id);

        if (status.status === 'COMPLETED' && status.videoUrl) {
          // 완료됨: 데이터베이스 업데이트
          const { error: updateError } = await supabase
            .from('generations')
            .update({
              status: 'COMPLETED',
              output_video_url: status.videoUrl,
              updated_at: new Date().toISOString(),
            })
            .eq('id', generation.id);

          if (updateError) {
            console.error('Update error:', updateError);
            failed++;
            continue;
          }

          // 사용자 정보 조회
          const { data: user } = await supabase
            .from('users')
            .select('email')
            .eq('id', generation.user_id)
            .single();

          // 이메일 발송
          if (user?.email) {
            const emailResult = await sendVideoCompletionEmail(
              user.email,
              status.videoUrl
            );

            if (!emailResult.success) {
              console.warn(`Failed to send email to ${user.email}:`, emailResult.error);
            }
          }

          completed++;
        } else if (status.status === 'FAILED') {
          // 실패: 상태 업데이트
          const { error: updateError } = await supabase
            .from('generations')
            .update({
              status: 'FAILED',
              updated_at: new Date().toISOString(),
            })
            .eq('id', generation.id);

          if (updateError) {
            console.error('Update error:', updateError);
          }

          failed++;
        } else {
          // 계속 처리 중
          stillProcessing++;
        }
      } catch (error) {
        console.error(`Error checking generation ${generation.id}:`, error);
      }
    }

    return NextResponse.json({
      success: true,
      checked: generations.length,
      completed,
      failed,
      stillProcessing,
    });
  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json(
      { error: 'Server error' },
      { status: 500 }
    );
  }
}
