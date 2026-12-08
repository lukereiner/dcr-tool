import { rateLimit, ipKeyGenerator } from "express-rate-limit";


export function createRateLimiters({
  parseCookies,
  decryptSessionPayload,
  sessionCookieName,
}) {
  function getRateLimitKey(req) {
    const cookies = parseCookies(req);
    const session = decryptSessionPayload(cookies[sessionCookieName]);
    if (session?.email) {
      return `user:${session.email.toLowerCase().trim()}`;
    }
    return ipKeyGenerator(req.ip || "", 56);
  }


  // Pre-login auth route: IP-based, generous enough for a company VPN morning rush
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    limit: 60,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    keyGenerator: (req) => ipKeyGenerator(req.ip || "", 56),
    message: {
      error:
        "Too many sign-in attempts. Please wait a few minutes and try again.",
    },
  });


  // General API routes: per authenticated user (falls back to IP if unauthenticated)
  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    limit: 300,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    keyGenerator: getRateLimitKey,
    message: {
      error: "Too many requests. Please slow down and try again shortly.",
    },
  });


  // Drive upload route: stricter per-user burst limit to protect RAM & Drive quotas
  const uploadLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    limit: 100,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    keyGenerator: getRateLimitKey,
    message: {
      error:
        "Too many upload batches in a short time. Please wait a few minutes.",
    },
  });


  return { authLimiter, apiLimiter, uploadLimiter };
}