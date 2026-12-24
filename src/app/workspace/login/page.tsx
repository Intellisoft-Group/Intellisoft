import { redirect } from "next/navigation";
import { authenticateUser, createSession, getSessionUser } from "@/lib/auth";
import { isRateLimited } from "@/lib/rate-limit";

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
  if (isRateLimited(`login:${email}`, 8, 15 * 60 * 1000)) {
    redirect(`/workspace/login?error=rate${next !== "/workspace" ? `&next=${encodeURIComponent(next)}` : ""}`);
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

        <form action={loginAction} className="ws-login-form">
          <input type="hidden" name="next" value={next} />
          {errorMessage ? (
            <div className="ws-alert ws-alert-error" role="alert">
              {errorMessage}
            </div>
          ) : null}
          <label className="ws-login-field">
            Email
            <input name="email" type="email" autoComplete="username" required />
          </label>
          <label className="ws-login-field">
            Password
            <input name="password" type="password" autoComplete="current-password" required />
          </label>
          <button type="submit" className="btn btn-primary ws-login-submit">
            Sign in
          </button>
        </form>

        <p className="ws-login-foot">
          <a href="/">Back to website</a>
        </p>
      </div>
    </div>
  );
}
