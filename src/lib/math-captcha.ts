import crypto from "node:crypto";

function getSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET is not set.");
  }
  return "dev-only-change-this-session-secret-32chars";
}

type CaptchaPayload = {
  exp: number;
  nonce: string;
  answerHash: string;
};

const usedNonces = new Map<string, number>();

function sign(payloadB64: string): string {
  return crypto.createHmac("sha256", getSecret()).update(`math-captcha:${payloadB64}`).digest("base64url");
}

function hashAnswer(nonce: string, answer: number): string {
  return crypto.createHmac("sha256", getSecret()).update(`math-captcha-answer:${nonce}:${answer}`).digest("base64url");
}

function safeEqual(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function randomInt(min: number, max: number): number {
  return crypto.randomInt(min, max + 1);
}

function consumeNonce(nonce: string, exp: number): boolean {
  const now = Date.now();
  for (const [key, until] of usedNonces) {
    if (until <= now) usedNonces.delete(key);
  }
  if (usedNonces.has(nonce)) return false;
  usedNonces.set(nonce, exp);
  return true;
}

export function createMathCaptcha(): { question: string; token: string } {
  const a = randomInt(10, 18);
  const b = randomInt(1, 9);
  const nonce = crypto.randomBytes(8).toString("base64url");
  const payload: CaptchaPayload = {
    exp: Date.now() + 10 * 60 * 1000,
    nonce,
    answerHash: hashAnswer(nonce, a - b),
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const token = `${payloadB64}.${sign(payloadB64)}`;
  return {
    question: `${a} - ${b}`,
    token,
  };
}

export function verifyMathCaptcha(token: string, answerRaw: string | number): boolean {
  try {
    if (!token || typeof token !== "string") return false;
    const idx = token.lastIndexOf(".");
    if (idx <= 0) return false;
    const payloadB64 = token.slice(0, idx);
    const sig = token.slice(idx + 1);
    const expected = sign(payloadB64);
    if (!safeEqual(sig, expected)) return false;

    const payload = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8")) as CaptchaPayload;
    if (!payload.exp || !payload.nonce || !payload.answerHash) return false;
    if (Date.now() > payload.exp) return false;
    if (!consumeNonce(payload.nonce, payload.exp)) return false;

    const answer = typeof answerRaw === "number" ? answerRaw : Number(String(answerRaw).trim());
    if (!Number.isFinite(answer)) return false;
    return safeEqual(hashAnswer(payload.nonce, answer), payload.answerHash);
  } catch {
    return false;
  }
}
