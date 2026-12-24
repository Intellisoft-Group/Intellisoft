"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

type FormType = "contact" | "quote";

function RequiredMark() {
  return (
    <>
      <span className="req" aria-hidden="true">
        *
      </span>
      <span className="sr-only"> required</span>
    </>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p className="form-field-error" id={id} role="alert">
      {message}
    </p>
  );
}

function FieldIcon({ children, align = "center" }: { children: ReactNode; align?: "center" | "top" }) {
  return (
    <span className={`form-field-icon${align === "top" ? " form-field-icon-top" : ""}`} aria-hidden="true">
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

export function InquiryForm({
  formType = "contact",
  showService = false,
  showBudget = false,
  showCompany = false,
  locationFields,
}: {
  formType?: FormType;
  showService?: boolean;
  showBudget?: boolean;
  showCompany?: boolean;
  locationFields?: { city?: string; service?: string; pageUrl?: string };
}) {
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<"idle" | "ok" | "error">("idle");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [captchaQuestion, setCaptchaQuestion] = useState("");
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaAnswer, setCaptchaAnswer] = useState("");
  const [captchaLoading, setCaptchaLoading] = useState(true);
  const [captchaError, setCaptchaError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const defaults = useMemo(() => {
    const role = searchParams.get("role") || "";
    const service = searchParams.get("service") || "";
    const serviceLabel = service.replace(/[-_]+/g, " ");
    let message = "";
    if (role) {
      message = `I would like to apply for the ${role} role at Intellisoft.\n\n`;
    }
    return { message, service: serviceLabel };
  }, [searchParams]);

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
    setStatus("idle");
    setError("");
    void loadCaptcha();
  }, [formType, loadCaptcha]);

  // Refresh the security check before the signed token expires. Keep the typed answer until then.
  useEffect(() => {
    const MAX_AGE_MS = 8 * 60 * 1000;
    const timer = window.setTimeout(() => {
      void loadCaptcha();
    }, MAX_AGE_MS);
    return () => window.clearTimeout(timer);
  }, [captchaToken, loadCaptcha]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setStatus("idle");
    setError("");
    const form = e.currentTarget;
    const data = new FormData(form);
    if (String(data.get("hp_company") || "").trim()) {
      setStatus("ok");
      setPending(false);
      return;
    }

    const name = String(data.get("name") || "").trim();
    const email = String(data.get("email") || "").trim();
    const message = String(data.get("message") || "").trim();
    const answer = String(data.get("captcha_answer") || captchaAnswer || "").trim();
    const nextErrors: Record<string, string> = {};
    if (!name) nextErrors.name = "Full name is required.";
    if (!email) nextErrors.email = "Email is required.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) nextErrors.email = "Enter a valid email.";
    if (!message) nextErrors.message = "Message is required.";
    if (!answer) nextErrors.captcha_answer = "Security check is required.";
    if (Object.keys(nextErrors).length) {
      setFieldErrors(nextErrors);
      setPending(false);
      return;
    }
    setFieldErrors({});

    if (!captchaToken) {
      setStatus("error");
      setError("Please complete the security check.");
      setPending(false);
      void loadCaptcha();
      return;
    }

    try {
      const csrfRes = await fetch("/api/v1/csrf");
      const csrfJson = (await csrfRes.json()) as { ok?: boolean; token?: string };
      if (!csrfJson.token) throw new Error("Could not start a secure session. Please refresh.");

      const payload = {
        inquiry_type: formType,
        name: String(data.get("name") || ""),
        email: String(data.get("email") || ""),
        phone: String(data.get("phone") || ""),
        company: String(data.get("company") || ""),
        service: String(data.get("service") || ""),
        budget: String(data.get("budget") || ""),
        message: String(data.get("message") || ""),
        marketing_consent: data.get("marketing_consent") === "yes",
        hp_company: String(data.get("hp_company") || ""),
        website: String(data.get("hp_company") || ""),
        source_page: locationFields?.pageUrl || (typeof window !== "undefined" ? window.location.pathname : ""),
        city: locationFields?.city || "",
        page_url: locationFields?.pageUrl || (typeof window !== "undefined" ? window.location.pathname : ""),
        utm_source: searchParams.get("utm_source") || "",
        utm_medium: searchParams.get("utm_medium") || "",
        utm_campaign: searchParams.get("utm_campaign") || "",
        utm_content: searchParams.get("utm_content") || "",
        utm_term: searchParams.get("utm_term") || "",
        _csrf: csrfJson.token,
        captcha_token: captchaToken,
        captcha_answer: answer,
      };

      const res = await fetch("/api/v1/inquiries", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": csrfJson.token,
        },
        body: JSON.stringify(payload),
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "We could not submit your request right now. Please try again.");
      }
      form.reset();
      setFieldErrors({});
      setStatus("ok");
      void loadCaptcha();
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Something went wrong.");
      void loadCaptcha();
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} data-form-type={formType} noValidate>
      <div className="form-grid">
        <div className="form-group">
          <label htmlFor="name">
            Full name
            <RequiredMark />
          </label>
          <div className="form-field">
            <FieldIcon>
              <circle cx="12" cy="8" r="3.25" />
              <path d="M5.5 19.25c.7-3.1 3.2-5 6.5-5s5.8 1.9 6.5 5" />
            </FieldIcon>
            <input
              id="name"
              name="name"
              type="text"
              required
              placeholder="Your name"
              aria-invalid={fieldErrors.name ? true : undefined}
              aria-describedby={fieldErrors.name ? "name-error" : undefined}
              onChange={() => setFieldErrors((prev) => ({ ...prev, name: "" }))}
            />
          </div>
          <FieldError id="name-error" message={fieldErrors.name} />
        </div>
        <div className="form-group">
          <label htmlFor="email">
            Email
            <RequiredMark />
          </label>
          <div className="form-field">
            <FieldIcon>
              <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
              <path d="M4.5 7.5 12 13l7.5-5.5" />
            </FieldIcon>
            <input
              id="email"
              name="email"
              type="email"
              required
              placeholder="you@company.com"
              aria-invalid={fieldErrors.email ? true : undefined}
              aria-describedby={fieldErrors.email ? "email-error" : undefined}
              onChange={() => setFieldErrors((prev) => ({ ...prev, email: "" }))}
            />
          </div>
          <FieldError id="email-error" message={fieldErrors.email} />
        </div>
        <div className="form-group">
          <label htmlFor="phone">Phone</label>
          <div className="form-field">
            <FieldIcon>
              <path d="M7.5 3.75h3.1l1.15 3.2-1.7 1.15a12.4 12.4 0 0 0 5.85 5.85l1.15-1.7 3.2 1.15v3.1c0 .7-.55 1.3-1.25 1.35A15.4 15.4 0 0 1 3.15 5c.05-.7.65-1.25 1.35-1.25Z" />
            </FieldIcon>
            <input id="phone" name="phone" type="tel" placeholder="+91 ..." />
          </div>
        </div>
        {showCompany ? (
          <div className="form-group">
            <label htmlFor="company">Company</label>
            <div className="form-field">
              <FieldIcon>
                <path d="M4.5 20.5V6.5A1.5 1.5 0 0 1 6 5h7.5A1.5 1.5 0 0 1 15 6.5v14" />
                <path d="M15 10.5h3.5A1.5 1.5 0 0 1 20 12v8.5" />
                <path d="M3.5 20.5h17" />
                <path d="M7.5 8.5h1.5M11 8.5h1.5M7.5 12h1.5M11 12h1.5M7.5 15.5h1.5M11 15.5h1.5" />
              </FieldIcon>
              <input id="company" name="company" type="text" placeholder="Company name" />
            </div>
          </div>
        ) : null}
        {showService ? (
          <div className="form-group">
            <label htmlFor="service">Service interest</label>
            <div className="form-field">
              <FieldIcon>
                <rect x="3.5" y="4.5" width="17" height="12" rx="2" />
                <path d="M8 20h8" />
                <path d="M12 16.5V20" />
              </FieldIcon>
              <input
                id="service"
                name="service"
                type="text"
                placeholder="e.g. Website development"
                defaultValue={locationFields?.service || defaults.service}
              />
            </div>
          </div>
        ) : null}
        {locationFields ? (
          <>
            <input type="hidden" name="city" value={locationFields.city || ""} />
            <input type="hidden" name="page_url" value={locationFields.pageUrl || ""} />
            {!showService ? <input type="hidden" name="service" value={locationFields.service || ""} /> : null}
          </>
        ) : null}
        {showBudget ? (
          <div className="form-group">
            <label htmlFor="budget">Budget range</label>
            <div className="form-field">
              <FieldIcon>
                <rect x="3.5" y="6.5" width="17" height="11" rx="2" />
                <path d="M3.5 10h17" />
                <circle cx="12" cy="13.75" r="1.6" />
              </FieldIcon>
              <input id="budget" name="budget" type="text" placeholder="Optional" />
            </div>
          </div>
        ) : null}
        <div className="form-group full">
          <label htmlFor="message">
            Message
            <RequiredMark />
          </label>
          <div className="form-field form-field-textarea">
            <FieldIcon align="top">
              <path d="M5 6.5h14A1.5 1.5 0 0 1 20.5 8v7A1.5 1.5 0 0 1 19 16.5H9.5L5 20v-3.5A1.5 1.5 0 0 1 3.5 15V8A1.5 1.5 0 0 1 5 6.5Z" />
            </FieldIcon>
            <textarea
              id="message"
              name="message"
              required
              placeholder="Tell us about your project or inquiry"
              defaultValue={defaults.message}
              aria-invalid={fieldErrors.message ? true : undefined}
              aria-describedby={fieldErrors.message ? "message-error" : undefined}
              onChange={() => setFieldErrors((prev) => ({ ...prev, message: "" }))}
            />
          </div>
          <FieldError id="message-error" message={fieldErrors.message} />
        </div>
        <div className="form-group full form-captcha">
          <label htmlFor="captcha_answer">
            Security check
            <RequiredMark />
          </label>
          <div className="form-captcha-row">
            <span className="form-captcha-question" id="captcha_question" aria-live="polite">
              {captchaLoading ? "…" : captchaQuestion || "—"}
            </span>
            <div className="form-field">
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
                value={captchaAnswer}
                onChange={(e) => {
                  setCaptchaAnswer(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, captcha_answer: "" }));
                }}
                placeholder="Answer"
                disabled={captchaLoading || !captchaToken}
                aria-invalid={fieldErrors.captcha_answer ? true : undefined}
                aria-describedby={fieldErrors.captcha_answer ? "captcha_question captcha-error" : "captcha_question"}
              />
            </div>
            <button
              type="button"
              className="form-captcha-refresh"
              onClick={() => void loadCaptcha()}
              disabled={captchaLoading || pending}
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
          <FieldError id="captcha-error" message={fieldErrors.captcha_answer || captchaError} />
        </div>
      </div>
      <div className="form-consent">
        <input id="marketing_consent" type="checkbox" name="marketing_consent" value="yes" defaultChecked />
        <span>
          <label htmlFor="marketing_consent">
            I agree that Intellisoft may use my details to contact me about this request and for related
            marketing calls and updates.
          </label>{" "}
          See the <Link href="/privacy-policy">Privacy Policy</Link> and{" "}
          <Link href="/terms-of-service">Terms of Service</Link>.
        </span>
      </div>
      <input
        type="text"
        name="hp_company"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        style={{ position: "absolute", left: "-9999px", opacity: 0, height: 0, width: 0 }}
      />
      <button className="btn btn-primary mt-24" type="submit" disabled={pending || captchaLoading || !captchaToken}>
        {pending ? "Sending…" : formType === "quote" ? "Send enquiry" : "Send message"}
      </button>
      {status === "error" ? (
        <div className="form-error show" role="alert">
          {error}
        </div>
      ) : null}
      {status === "ok" ? (
        <div className="form-success show" role="status">
          <h3 className="form-success-title">Message received</h3>
          <p className="form-success-body">
            Thank you for contacting Intellisoft. Your message has been received and our team will respond shortly.
          </p>
        </div>
      ) : null}
    </form>
  );
}
