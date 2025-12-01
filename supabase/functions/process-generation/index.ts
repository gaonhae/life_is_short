import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";

const supabase = createClient(supabaseUrl, supabaseServiceKey);

interface GenerationRecord {
  id: string;
  user_id: string;
  input_image_urls: string[];
  prompt: string;
  status: string;
}

interface VeoResponse {
  operationId: string;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  videoUrl?: string;
  error?: string;
}

/**
 * Supabase Database Webhook을 통해 트리거되는 Edge Function
 * generations 테이블에 새로운 레코드가 INSERT될 때 실행됨
 */
serve(async (req) => {
  try {
    // Webhook 페이로드 파싱
    const payload = await req.json();
    const generationId = payload.record?.id;

    if (!generationId) {
      return new Response(
        JSON.stringify({ error: "No generation ID provided" }),
        { status: 400 }
      );
    }

    console.log(`Processing generation: ${generationId}`);

    // generations 레코드 조회
    const { data: generation, error: fetchError } = await supabase
      .from("generations")
      .select("*")
      .eq("id", generationId)
      .single() as { data: GenerationRecord | null; error: any };

    if (fetchError || !generation) {
      console.error("Failed to fetch generation:", fetchError);
      return new Response(
        JSON.stringify({ error: "Generation not found" }),
        { status: 404 }
      );
    }

    // 상태를 PROCESSING으로 업데이트
    await supabase
      .from("generations")
      .update({ status: "PROCESSING" })
      .eq("id", generationId);

    // Veo API 호출
    console.log("Submitting request to Veo API...");
    const veoResult = await submitToVeoAPI(generation);

    if (!veoResult.operationId) {
      throw new Error("Failed to get operation ID from Veo API");
    }

    console.log(`Veo operation started: ${veoResult.operationId}`);

    // Polling 작업을 Qstash 또는 pg_cron으로 스케줄
    // 현재는 Edge Function에서 직접 폴링을 시작하지 않음 (timeout 문제)
    // 대신 별도의 폴링 로직을 외부에서 실행

    return new Response(
      JSON.stringify({
        success: true,
        generationId,
        operationId: veoResult.operationId,
        message: "Generation processing started, polling scheduled",
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Edge Function error:", error);
    return new Response(
      JSON.stringify({ error: (error as Error).message }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
});

/**
 * Veo API에 영상 생성 요청을 제출합니다.
 */
async function submitToVeoAPI(generation: GenerationRecord): Promise<VeoResponse> {
  const veoApiKey = Deno.env.get("VEO_API_KEY");
  const veoApiEndpoint = Deno.env.get("VEO_API_ENDPOINT");

  if (!veoApiKey || !veoApiEndpoint) {
    throw new Error("Veo API credentials not configured");
  }

  try {
    const response = await fetch(veoApiEndpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${veoApiKey}`,
      },
      body: JSON.stringify({
        instances: [
          {
            images: generation.input_image_urls,
            prompt: generation.prompt,
            duration: `${generation.input_image_urls.length * 5}s`,
          },
        ],
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Veo API error: ${response.status} ${error}`);
    }

    const result = await response.json();

    return {
      operationId: result.name || result.operationId,
      status: "PENDING",
    };
  } catch (error) {
    console.error("Veo API submission failed:", error);
    throw error;
  }
}
