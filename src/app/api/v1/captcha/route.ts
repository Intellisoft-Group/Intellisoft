import { NextResponse } from "next/server";
import { createMathCaptcha } from "@/lib/math-captcha";

export async function GET() {
  const challenge = createMathCaptcha();
  return NextResponse.json({
    ok: true,
    question: challenge.question,
    token: challenge.token,
  });
}
