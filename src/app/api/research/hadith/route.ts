import { NextRequest } from "next/server";
import { env } from "@/lib/env";
import { createStreamingResponse, validateRequest } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";

/**
 * Streaming Hadith Research API endpoint
 * - Uses Edge Runtime for optimal performance
 * - Streams responses from backend /api/v1/research/hadith endpoint
 * - Uses shared streaming utility for consistent behavior
 * - Automatically adds ?stream=true query parameter
 * - Follows same pattern as /api/chat
 */

export const runtime = "edge";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as unknown;

    // Validate request
    const validation = validateRequest({
      body,
      requiredFields: ["query"],
    });

    if (!validation.valid) {
      return validation.response!;
    }

    const bodyObj = body as Record<string, unknown>;

    // Extract cookies from request to forward to backend
    const cookieHeader = request.headers.get("cookie") || undefined;

    // Create streaming response
    return await createStreamingResponse({
      backendUrl: `${env.backendUrl}${API_ENDPOINTS.HADITH_QUERY}`,
      requestBody: bodyObj,
      authHeader: request.headers.get("authorization") || undefined,
      cookieHeader,
      endpointName: "Hadith",
    });
  } catch (error) {
    console.error("[Hadith] stream error:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}







