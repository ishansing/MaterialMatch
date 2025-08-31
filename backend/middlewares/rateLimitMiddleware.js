import config from "../config/config.js";

// Simple in-memory rate limiting (use Redis in production)
const rateLimitStore = new Map();

const rateLimitMiddleware = (req, res, next) => {
  const ip = req.ip || req.connection.remoteAddress;
  const now = Date.now();

  if (!rateLimitStore.has(ip)) {
    rateLimitStore.set(ip, {
      count: 1,
      resetTime: now + config.rateLimitWindow,
    });
    return next();
  }

  const userLimit = rateLimitStore.get(ip);

  if (now > userLimit.resetTime) {
    rateLimitStore.set(ip, {
      count: 5,
      resetTime: now + config.rateLimitWindow,
    });
    return next();
  }

  if (userLimit.count >= config.rateLimitMaxRequests) {
    return res.status(429).json({
      error: "Rate limit exceeded",
      message: "Too many requests. Please try again later.",
      retryAfter: Math.ceil((userLimit.resetTime - now) / 1000),
    });
  }

  userLimit.count++;
  next();
};

export { rateLimitMiddleware };
