import { NextRequest, NextResponse } from "next/server";
import { env } from "@/lib/env";

/**
 * API Proxy Route Handler
 * 
 * Purpose:
 * - Proxy browser requests to backend in local development
 * - Ensures same-origin cookies (SameSite=Lax) work correctly
 * - Forwards all requests to the real backend (configured via env)
 * 
 * Request Flow:
 * 1. Browser makes request to http://localhost:3000/api/...
 * 2. This handler captures the request
 * 3. Forwards it to backend (env.backendBaseUrl) with all headers/cookies
 * 4. Returns response with Set-Cookie headers preserved
 * 
 * This is transparent to the rest of the application
 * and only needed in local development (in prod, client calls backend directly)
 */

async function proxyRequest(
  request: NextRequest,
  method: string
): Promise<NextResponse> {
  try {
    // Extract the path segments from the catch-all route
    const url = new URL(request.url);
    const pathSegments = url.pathname.split("/api/").pop() || "";
    
    // Construct backend URL using env.backendUrl
    const backendUrl = `${env.backendUrl}/api/${pathSegments}${url.search}`;
    console.log(`[Proxy]==> ${method} -> ${backendUrl}`);

    // Prepare request headers
    const headers = new Headers();
    
    // Copy relevant headers from incoming request
    const headersToForward = [
      "content-type",
      "accept",
      "accept-language",
      "user-agent",
      "cookie", // Forward cookies to backend
      "authorization",
    ];

    for (const [key, value] of request.headers) {
      if (headersToForward.includes(key.toLowerCase())) {
        headers.set(key, value);
      }
    }

    // Ensure Content-Type is set for JSON requests
    if (!headers.has("content-type")) {
      headers.set("content-type", "application/json");
    }

    // Prepare request options
    const fetchOptions: RequestInit = {
      method,
      headers,
      // CRITICAL: Include credentials so cookies are sent to backend
      credentials: "include",
      cache: "no-store",
    };

    // For non-GET requests, include body
    if (method !== "GET" && method !== "HEAD") {
      try {
        const body = await request.text();
        if (body) {
          fetchOptions.body = body;
        }
      } catch (e) {
        console.warn("[Proxy]==>> Could not read request body:", e);
      }
    }

    // Forward request to backend
    const backendResponse = await fetch(backendUrl, fetchOptions);

    // Build response with backend's content
    // NOTE: 204 No Content and 304 Not Modified should not have a response body
    const isNoBodyStatus = backendResponse.status === 204 || backendResponse.status === 304;
    const response = new NextResponse(isNoBodyStatus ? null : backendResponse.body, {
      status: backendResponse.status,
      statusText: backendResponse.statusText,
    });

    // Forward relevant response headers
    const headersToReturn = [
      "content-type",
      "content-length",
      "cache-control",
      "etag",
      "vary",
      "access-control-allow-origin",
      "access-control-allow-credentials",
      "access-control-allow-methods",
      "access-control-allow-headers",
      "x-request-id",
      "x-response-time",
    ];

    for (const [key, value] of backendResponse.headers) {
      if (headersToReturn.includes(key.toLowerCase())) {
        response.headers.set(key, value);
      }
    }

    // CRITICAL: Forward Set-Cookie headers
    // The backend may set multiple cookies, so we need to handle all of them
    const setCookieHeaders = backendResponse.headers.getSetCookie?.() || [];
    if (setCookieHeaders.length > 0) {
      console.log(`[Proxy] Forwarding ${setCookieHeaders.length} Set-Cookie header(s)`);
      for (const cookie of setCookieHeaders) {
        response.headers.append("set-cookie", cookie);
      }
    }

    // Log response details
    console.log(`[Proxy] Response: ${backendResponse.status} ${backendResponse.statusText}`);

    return response;
  } catch (error) {
    console.error("[Proxy] Request failed:", error);
    
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      {
        error: "Proxy request failed",
        message: errorMessage,
      },
      { status: 502 }
    );
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  return proxyRequest(request, "GET");
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  return proxyRequest(request, "POST");
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  return proxyRequest(request, "PUT");
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  return proxyRequest(request, "PATCH");
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  return proxyRequest(request, "DELETE");
}

export async function HEAD(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  return proxyRequest(request, "HEAD");
}

export async function OPTIONS(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  return proxyRequest(request, "OPTIONS");
}
