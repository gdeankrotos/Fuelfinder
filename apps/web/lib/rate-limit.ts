import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { NextRequest, NextResponse } from "next/server";

// Initialise Redis + rate limiter (lazy, only if env vars are set)
let ratelimit: Ratelimit | null = null;

function getRatelimit(): Ratelimit | null {
  if (ratelimit) return ratelimit;
  if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
    return null; // Rate limiting disabled in dev
  }
  ratelimit = new Ratelimit({
    redis: Redis.fromEnv(),
    limiter: Ratelimit.slidingWindow(60, "1 m"), // 60 req/min default
    analytics: true,
  });
  return ratelimit;
}

interface RateLimitResult {
  limited: boolean;
  response?: NextResponse;
}

export async function checkRateLimit(req: NextRequest): Promise<RateLimitResult> {
  const limiter = getRatelimit();
  if (!limiter) return { limited: false }; // Skip in dev

  // Check for API key in header
  const apiKey = req.headers.get("x-api-key");

  // Use API key or IP as identifier
  const identifier = apiKey ?? (req.headers.get("x-forwarded-for") ?? "anonymous");

  // Different limits per tier
  let limit = 60; // anonymous: 60/min
  if (apiKey) {
    // TODO: Look up API key tier from database for pro limits
    limit = 300; // free API key: 300/min
  }

  // Create a tier-specific limiter
  const tierLimiter = new Ratelimit({
    redis: Redis.fromEnv(),
    limiter: Ratelimit.slidingWindow(limit, "1 m"),
    prefix: apiKey ? "api_key" : "anon",
  });

  const { success, remaining, reset } = await tierLimiter.limit(identifier);

  if (!success) {
    return {
      limited: true,
      response: NextResponse.json(
        {
          error: "rate_limit_exceeded",
          message: `Rate limit exceeded. ${apiKey ? "Upgrade to Pro for higher limits." : "Add an API key for higher limits."}`,
          status: 429,
        },
        {
          status: 429,
          headers: {
            "X-RateLimit-Limit": String(limit),
            "X-RateLimit-Remaining": String(remaining),
            "X-RateLimit-Reset": String(reset),
            "Retry-After": String(Math.ceil((reset - Date.now()) / 1000)),
          },
        },
      ),
    };
  }

  return { limited: false };
}

/** Add rate limit headers to a successful response. */
export function withRateLimitHeaders(
  response: NextResponse,
  remaining: number = -1,
  limit: number = 60,
): NextResponse {
  if (remaining >= 0) {
    response.headers.set("X-RateLimit-Limit", String(limit));
    response.headers.set("X-RateLimit-Remaining", String(remaining));
  }
  return response;
}
