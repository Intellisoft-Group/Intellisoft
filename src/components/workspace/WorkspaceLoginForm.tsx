"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";

function FieldIcon({ children }: { children: ReactNode }) {
  return (
    <span className="ws-login-field-icon" aria-hidden="true">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        focusable="false"
      >
        {children}
      </svg>
    </span>
  );
}

export function WorkspaceLoginForm({
  action,
  next,
  errorMessage,
}: {
  action: (formData: FormData) => void | Promise<void>;
  next: string;
  errorMessage: string | null;
}) {
  const [showPassword, setShowPassword] = useState(false);
  const [captchaQuestion, setCaptchaQuestion] = useState("");
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaAnswer, setCaptchaAnswer] = useState("");
  const [captchaLoading, setCaptchaLoading] = useState(true);
  const [captchaError, setCaptchaError] = useState("");

  const loadCaptcha = useCallback(async () => {
    setCaptchaLoading(true);
    setCaptchaAnswer("");
    setCaptchaError("");
    try {
      const res = await fetch("/api/v1/captcha");
      const json = (await res.json()) as { ok?: boolean; question?: string; token?: string };
      if (!json.ok || !json.question || !json.token) {
        throw new Error("Could not load security check.");
      }
      setCaptchaQuestion(json.question);
      setCaptchaToken(json.token);
    } catch {
      setCaptchaQuestion("");
      setCaptchaToken("");
      setCaptchaError("Could not load the security check. Refresh and try again.");
    } finally {
      setCaptchaLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCaptcha();
  }, [loadCaptcha]);

  return (
    <form action={action} className="ws-login-form">
      <input type="hidden" name="next" value={next} />
      <input type="hidden" name="captcha_token" value={captchaToken} />
      {errorMessage ? (
        <div className="ws-alert ws-alert-error" role="alert">
          {errorMessage}
        </div>
      ) : null}
      <label className="ws-login-field">
        Email
        <span className="ws-login-control">
          <FieldIcon>
            <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
            <path d="M4.5 7.5 12 13l7.5-5.5" />
          </FieldIcon>
          <input name="email" type="email" autoComplete="username" required />
        </span>
      </label>
      <label className="ws-login-field">
        Password
        <span className="ws-login-password">
          <FieldIcon>
            <rect x="5" y="11" width="14" height="9" rx="2" />
            <path d="M8.5 11V8.25a3.5 3.5 0 0 1 7 0V11" />
          </FieldIcon>
          <input
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
          />
          <button
            type="button"
            className="ws-login-eye"
            onClick={() => setShowPassword((open) => !open)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
          >
            {showPassword ? (
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path
                  fill="currentColor"
                  d="M12 6.5c3.79 0 7.17 2.13 8.82 5.5-.7 1.43-1.72 2.66-2.94 3.61l1.42 1.42A11.8 11.8 0 0 0 23 12c-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l1.55 1.55c.78-.16 1.59-.25 2.43-.25ZM2.71 3.16 1.39 4.48l2.37 2.37A11.7 11.7 0 0 0 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l2.42 2.42 1.32-1.32L2.71 3.16ZM12 17.5c-3.79 0-7.17-2.13-8.82-5.5.74-1.52 1.86-2.81 3.21-3.77l1.55 1.55A4.98 4.98 0 0 0 7 12a5 5 0 0 0 5 5c.74 0 1.44-.16 2.08-.45l1.54 1.54c-.84.26-1.72.41-2.62.41Zm-.07-8.99 3.56 3.56.01-.07a3.5 3.5 0 0 0-3.5-3.5l-.07.01Z"
                />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path
                  fill="currentColor"
                  d="M12 5c-5 0-9.27 3.11-11 7.5C2.73 16.89 7 20 12 20s9.27-3.11 11-7.5C21.27 8.11 17 5 12 5Zm0 12.5A5 5 0 1 1 12 7a5 5 0 0 1 0 10.5Zm0-8A3 3 0 1 0 12 15a3 3 0 0 0 0-6Z"
                />
              </svg>
            )}
          </button>
        </span>
      </label>
      <div className="ws-login-field ws-login-captcha">
        <label htmlFor="captcha_answer">Security check</label>
        <div className="ws-login-captcha-row">
          <span className="ws-login-captcha-question" id="login_captcha_question" aria-live="polite">
            {captchaLoading ? "…" : captchaQuestion || "—"}
          </span>
          <span className="ws-login-control">
            <FieldIcon>
              <rect x="5" y="11" width="14" height="9" rx="2" />
              <path d="M8.5 11V8.25a3.5 3.5 0 0 1 7 0V11" />
            </FieldIcon>
            <input
              id="captcha_answer"
              name="captcha_answer"
              type="text"
              inputMode="numeric"
              required
              autoComplete="off"
              aria-describedby="login_captcha_question"
              value={captchaAnswer}
              onChange={(e) => setCaptchaAnswer(e.target.value)}
              placeholder="Answer"
              disabled={captchaLoading || !captchaToken}
            />
          </span>
          <button
            type="button"
            className="ws-login-captcha-refresh"
            onClick={() => void loadCaptcha()}
            disabled={captchaLoading}
            aria-label="Get a new security check"
            title="Get a new security check"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path
                fill="currentColor"
                d="M17.65 6.35A7.95 7.95 0 0 0 12 4V1L7 6l5 5V7a6 6 0 1 1-6 6H4a8 8 0 1 0 13.65-6.65Z"
              />
            </svg>
          </button>
        </div>
        {captchaError ? (
          <p className="ws-alert ws-alert-error" role="alert">
            {captchaError}
          </p>
        ) : null}
      </div>
      <button
        type="submit"
        className="btn btn-primary ws-login-submit"
        disabled={captchaLoading || !captchaToken}
      >
        Sign in
      </button>
    </form>
  );
}
