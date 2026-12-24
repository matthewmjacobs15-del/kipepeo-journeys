import { createClient } from "npm:@supabase/supabase-js@2";

export function corsHeaders(request: Request): HeadersInit {
  const origin = request.headers.get("origin") ?? "";
  const allowedOrigins = (Deno.env.get("SITE_ORIGINS") ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);

  if (!origin || !allowedOrigins.includes(origin)) {
    throw new Error("This site origin is not configured for the Supabase functions.");
  }

  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}

export function jsonResponse(
  request: Request,
  body: Record<string, unknown>,
  status = 200,
): Response {
  let cors: HeadersInit;
  try {
    cors = corsHeaders(request);
  } catch {
    return new Response(JSON.stringify({ error: "Request origin is not allowed." }), {
      status: 403,
      headers: { "Content-Type": "application/json" },
    });
  }

  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

export function optionsResponse(request: Request): Response {
  try {
    return new Response("ok", { headers: corsHeaders(request) });
  } catch {
    return new Response("Request origin is not allowed.", { status: 403 });
  }
}

export function requirePost(request: Request): Response | null {
  if (request.method === "OPTIONS") {
    return optionsResponse(request);
  }
  if (request.method !== "POST") {
    return jsonResponse(request, { error: "Method not allowed." }, 405);
  }
  try {
    corsHeaders(request);
    return null;
  } catch {
    return jsonResponse(request, { error: "Request origin is not allowed." }, 403);
  }
}

export function createServiceClient() {
  const url = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceRoleKey) {
    throw new Error("Supabase server configuration is incomplete.");
  }

  return createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
