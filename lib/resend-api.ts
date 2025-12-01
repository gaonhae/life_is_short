/**
 * Resend API를 통한 이메일 발송
 */

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const ADMIN_EMAIL = process.env.NEXT_PUBLIC_ADMIN_EMAIL || 'noreply@example.com';

export async function sendVideoCompletionEmail(
  recipientEmail: string,
  videoUrl: string
): Promise<{ success: boolean; error?: string }> {
  if (!RESEND_API_KEY) {
    return {
      success: false,
      error: 'RESEND_API_KEY environment variable is not set',
    };
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: ADMIN_EMAIL,
        to: recipientEmail,
        subject: '영상 제작이 완료되었습니다',
        html: `
          <div style="font-family: Arial, sans-serif; line-height: 1.6;">
            <h2>영상 제작이 완료되었습니다!</h2>
            <p>소중한 추억들이 멋진 영상으로 제작되었습니다.</p>
            <p>아래 링크를 통해 영상을 확인해보세요:</p>
            <p>
              <a href="${videoUrl}" style="display: inline-block; background-color: #6366f1; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px;">
                영상 보기
              </a>
            </p>
            <hr style="margin: 20px 0; border: none; border-top: 1px solid #e0e0e0;">
            <p style="font-size: 12px; color: #999;">
              또는 아래 URL을 복사하여 브라우저에 붙여넣기 하세요:<br>
              <code style="background-color: #f5f5f5; padding: 2px 4px;">${videoUrl}</code>
            </p>
          </div>
        `,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Resend API error: ${error.message || response.statusText}`);
    }

    return { success: true };
  } catch (error) {
    console.error('Failed to send email:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}
