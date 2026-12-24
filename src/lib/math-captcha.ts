import crypto from "node:crypto";

function getSecret(): string {
  return process.env.SESSION_SECRET || "dev-only-change-this-session-secret-32chars";
}

type CaptchaPayload = {
  a: number;
  b: number;
  op: "-";
  exp: number;
  nonce: string;
};

function sign(payloadB64: string): string {
  return crypto.createHmac("sha256", getSecret()).update(`math-captcha:${payloadB64}`).digest("base64url");
}

function randomInt(min: number, max: number): number {
  return crypto.randomInt(min, max + 1);
}

export function createMathCaptcha(): { question: string; token: string } {
  const a = randomInt(10, 18);
  const b = randomInt(1, 9);
  const payload: CaptchaPayload = {
    a,
    b,
    op: "-",
    exp: Date.now() + 10 * 60 * 1000,
    nonce: crypto.randomBytes(8).toString("base64url"),
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const token = `${payloadB64}.${sign(payloadB64)}`;
  return {
    question: `${a} - ${b}`,
    token,
  };
}

export function verifyMathCaptcha(token: string, answerRaw: string | number): boolean {
  if (!token || typeof token !== "string") return false;
  const idx = token.lastIndexOf(".");
  if (idx <= 0) return false;
  const payloadB64 = token.slice(0, idx);
  const sig = token.slice(idx + 1);
  const expected = sign(payloadB64);
  if (sig.length !== expected.length) return false;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return false;

  let payload: CaptchaPayload;
  try {
    payload = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8")) as CaptchaPayload;
  } catch {
    return false;
  }

  if (!Number.isInteger(payload.a) || !Number.isInteger(payload.b) || payload.op !== "-" || !payload.exp) {
    return false;
  }
  if (payload.a < payload.b) return false;
  if (Date.now() > payload.exp) return false;

  const answer = typeof answerRaw === "number" ? answerRaw : Number(String(answerRaw).trim());
  if (!Number.isFinite(answer)) return false;
  return answer === payload.a - payload.b;
}
