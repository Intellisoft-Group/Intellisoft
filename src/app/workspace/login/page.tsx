import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { WorkspaceLoginForm } from "@/components/workspace/WorkspaceLoginForm";
import { authenticateUser, createSession, getSessionUser } from "@/lib/auth";
import { verifyMathCaptcha } from "@/lib/math-captcha";
import { isRateLimited } from "@/lib/rate-limit";

export const metadata: Metadata = {
  title: "Workspace sign in | Intellisoft",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    noarchive: true,
    nosnippet: true,
  },
};

function safeWorkspaceNext(raw: FormDataEntryValue | string | null | undefined): string {
  const value = String(raw || "").trim();
  if (!value.startsWith("/workspace")) return "/workspace";
  if (value.startsWith("//") || value.includes("://")) return "/workspace";
  if (value.includes("\\") || value.includes("\n") || value.includes("\r")) return "/workspace";
  return value;
}

function loginErrorMessage(error?: string): string | null {
  if (error === "missing") return "Enter both email and password to continue.";
  if (error === "rate") return "Too many login attempts. Try again in 15 minutes.";
  if (error === "invalid") return "Invalid email or password.";
  if (error === "captcha") return "Incorrect or expired security check. Please try again.";
  return null;
}

async function loginAction(formData: FormData) {
  "use server";
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const next = safeWorkspaceNext(formData.get("next"));
  if (!email || !password) {
    redirect(`/workspace/login?error=missing${next !== "/workspace" ? `&next=${encodeURIComponent(next)}` : ""}`);
  }
  const headerStore = await headers();
  const ip = (headerStore.get("x-forwarded-for")?.split(",")[0]?.trim() || "local").slice(0, 45);
  if (isRateLimited(`login:${email}:${ip}`, 8, 15 * 60 * 1000)) {
    redirect(`/workspace/login?error=rate${next !== "/workspace" ? `&next=${encodeURIComponent(next)}` : ""}`);
  }
  const captchaToken = String(formData.get("captcha_token") || "");
  const captchaAnswer = String(formData.get("captcha_answer") || "");
  if (!verifyMathCaptcha(captchaToken, captchaAnswer)) {
    redirect(`/workspace/login?error=captcha${next !== "/workspace" ? `&next=${encodeURIComponent(next)}` : ""}`);
  }
  const user = await authenticateUser(email, password);
  if (!user) {
    redirect(`/workspace/login?error=invalid${next !== "/workspace" ? `&next=${encodeURIComponent(next)}` : ""}`);
  }
  await createSession(user);
  redirect(next);
}

export default async function WorkspaceLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const user = await getSessionUser();
  const sp = await searchParams;
  const next = safeWorkspaceNext(sp.next);
  if (user) redirect(next);

  const errorMessage = loginErrorMessage(sp.error);

  return (
    <div className="ws-login">
      <div className="ws-login-card">
        <a className="ws-login-brand" href="/" aria-label="Intellisoft home">
          <img
            src="/assets/images/intellisoft-logo.png"
            alt="Intellisoft"
            width={168}
            height={42}
          />
        </a>
        <p className="ws-login-kicker">Staff access</p>
        <h1>Sign in to Workspace</h1>
        <p className="ws-login-lead">Use your Intellisoft workspace account to manage the website.</p>

        <WorkspaceLoginForm action={loginAction} next={next} errorMessage={errorMessage} />

        <p className="ws-login-foot">
          <a href="/">Back to website</a>
        </p>
      </div>
    </div>
  );
}
