/**
 * Veo API 클라이언트 (Google Vertex AI Video Generation API)
 * API Key와 엔드포인트는 환경 변수로 분리되어 있습니다.
 * 실제 API 문서에 따라 수정 필요합니다.
 */

interface VeoGenerationRequest {
  imageUrls: string[];
  prompt: string;
}

interface VeoGenerationResponse {
  operationId: string;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  videoUrl?: string;
  error?: string;
}

const VEO_API_KEY = process.env.VEO_API_KEY;
const VEO_API_ENDPOINT = process.env.VEO_API_ENDPOINT;

/**
 * Veo API에 영상 생성 요청을 보냅니다.
 * 반환값: operationId를 포함한 응답
 */
export async function submitVeoGenerationRequest(
  data: VeoGenerationRequest
): Promise<{ operationId: string }> {
  if (!VEO_API_KEY || !VEO_API_ENDPOINT) {
    throw new Error(
      'VEO_API_KEY or VEO_API_ENDPOINT environment variables are not set'
    );
  }

  try {
    const response = await fetch(VEO_API_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${VEO_API_KEY}`,
      },
      body: JSON.stringify({
        instances: [
          {
            images: data.imageUrls,
            prompt: data.prompt,
            duration: `${data.imageUrls.length * 5}s`, // 각 이미지당 5초
          },
        ],
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Veo API error: ${error.message || response.statusText}`);
    }

    const result = await response.json();
    return {
      operationId: result.name || result.operationId,
    };
  } catch (error) {
    console.error('Failed to submit Veo generation request:', error);
    throw error;
  }
}

/**
 * Veo API의 작업 상태를 조회합니다.
 */
export async function checkVeoGenerationStatus(
  operationId: string
): Promise<VeoGenerationResponse> {
  if (!VEO_API_KEY) {
    throw new Error('VEO_API_KEY environment variable is not set');
  }

  try {
    // Google LRO (Long Running Operation) API 형식 가정
    const statusEndpoint = `https://us-central1-aiplatform.googleapis.com/v1/${operationId}`;

    const response = await fetch(statusEndpoint, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${VEO_API_KEY}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to check status: ${response.statusText}`);
    }

    const result = await response.json();

    if (result.done) {
      if (result.error) {
        return {
          operationId,
          status: 'FAILED',
          error: result.error.message,
        };
      }

      // 완료된 경우 응답에서 videoUrl 추출
      const videoUrl = result.response?.predictions?.[0]?.videoUrl || '';

      return {
        operationId,
        status: 'COMPLETED',
        videoUrl,
      };
    }

    return {
      operationId,
      status: 'PROCESSING',
    };
  } catch (error) {
    console.error('Failed to check Veo generation status:', error);
    return {
      operationId,
      status: 'FAILED',
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Veo API 설정을 확인합니다.
 */
export function validateVeoConfig(): boolean {
  return Boolean(VEO_API_KEY && VEO_API_ENDPOINT);
}
