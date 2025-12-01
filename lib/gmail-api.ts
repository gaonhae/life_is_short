/**
 * Gmail API를 통한 이메일 발송
 * Google Service Account 또는 OAuth2 인증 사용
 */

import { google } from 'googleapis';

const GMAIL_SERVICE_ACCOUNT_EMAIL = process.env.GMAIL_SERVICE_ACCOUNT_EMAIL;
const GMAIL_SERVICE_ACCOUNT_PRIVATE_KEY = process.env.GMAIL_SERVICE_ACCOUNT_PRIVATE_KEY;
const GMAIL_FROM_EMAIL = process.env.GMAIL_FROM_EMAIL || 'noreply@example.com';

/**
 * Gmail API 인증 클라이언트 생성
 */
function getGmailClient() {
  if (!GMAIL_SERVICE_ACCOUNT_EMAIL || !GMAIL_SERVICE_ACCOUNT_PRIVATE_KEY) {
    throw new Error(
      'Gmail service account credentials are not configured. ' +
      'Set GMAIL_SERVICE_ACCOUNT_EMAIL and GMAIL_SERVICE_ACCOUNT_PRIVATE_KEY'
    );
  }

  // Private key의 개행 문자 처리
  const privateKey = GMAIL_SERVICE_ACCOUNT_PRIVATE_KEY.replace(/\\n/g, '\n');

  const auth = new google.auth.GoogleAuth({
    credentials: {
      type: 'service_account',
      project_id: process.env.GMAIL_PROJECT_ID,
      private_key_id: process.env.GMAIL_PRIVATE_KEY_ID,
      private_key: privateKey,
      client_email: GMAIL_SERVICE_ACCOUNT_EMAIL,
      client_id: process.env.GMAIL_CLIENT_ID,
      auth_uri: 'https://accounts.google.com/o/oauth2/auth',
      token_uri: 'https://oauth2.googleapis.com/token',
    } as any,
    scopes: ['https://www.googleapis.com/auth/gmail.send'],
  });

  return google.gmail({ version: 'v1', auth });
}

/**
 * 이메일을 Base64로 인코딩
 */
function encodeEmail(email: string): string {
  return Buffer.from(email)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

/**
 * 이메일 메시지 생성
 */
function createEmailMessage(
  fromEmail: string,
  toEmail: string,
  subject: string,
  htmlContent: string
): string {
  const messageLines = [
    `From: ${fromEmail}`,
    `To: ${toEmail}`,
    'Content-Type: text/html; charset="UTF-8"',
    'MIME-Version: 1.0',
    `Subject: ${subject}`,
    '',
    htmlContent,
  ];

  const message = messageLines.join('\n');
  return encodeEmail(message);
}

/**
 * Gmail API를 통해 이메일 발송
 */
export async function sendVideoCompletionEmail(
  recipientEmail: string,
  videoUrl: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const gmail = getGmailClient();

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
        <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #6366f1; margin-bottom: 20px;">영상 제작이 완료되었습니다!</h2>

          <p style="font-size: 16px; margin-bottom: 15px;">
            안녕하세요,<br>
            소중한 추억들이 멋진 영상으로 제작되었습니다.
          </p>

          <p style="font-size: 16px; margin-bottom: 20px;">
            아래 링크를 통해 영상을 확인해보세요:
          </p>

          <div style="text-align: center; margin: 30px 0;">
            <a href="${videoUrl}" style="display: inline-block; background-color: #6366f1; color: white; padding: 12px 30px; text-decoration: none; border-radius: 4px; font-weight: bold; font-size: 16px;">
              영상 보기
            </a>
          </div>

          <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e0e0e0;">
            <p style="font-size: 13px; color: #666;">
              링크가 작동하지 않으면 아래 URL을 복사하여 브라우저에 붙여넣기 하세요:
            </p>
            <p style="font-size: 12px; color: #999; word-break: break-all; background-color: #f5f5f5; padding: 10px; border-radius: 3px;">
              ${videoUrl}
            </p>
          </div>

          <div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #e0e0e0; text-align: center; color: #999; font-size: 12px;">
            <p>Life is Short | 추억을 영상으로</p>
            <p>이 이메일은 자동으로 발송되었습니다. 회신하지 마세요.</p>
          </div>
        </div>
      </div>
    `;

    const message = createEmailMessage(
      GMAIL_FROM_EMAIL,
      recipientEmail,
      '영상 제작이 완료되었습니다',
      htmlContent
    );

    const response = await gmail.users.messages.send({
      userId: 'me',
      requestBody: {
        raw: message,
      },
    });

    if (!response.data.id) {
      throw new Error('Failed to send email: No message ID returned');
    }

    console.log(`Email sent successfully. Message ID: ${response.data.id}`);
    return { success: true };
  } catch (error) {
    console.error('Failed to send email via Gmail API:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Gmail API 설정이 올바른지 확인
 */
export function validateGmailConfig(): boolean {
  return Boolean(GMAIL_SERVICE_ACCOUNT_EMAIL && GMAIL_SERVICE_ACCOUNT_PRIVATE_KEY);
}
