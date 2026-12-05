import rateLimit from "express-rate-limit";

const skipTest = (): boolean => process.env.NODE_ENV === "test";

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipTest,
  message: { code: "RATE_LIMIT", message: "Too many attempts. Try later." },
});

export const sosLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipTest,
  message: { code: "RATE_LIMIT", message: "Too many SOS requests. Try later." },
});
