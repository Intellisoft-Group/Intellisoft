"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";

type FormType = "contact" | "quote";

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

  const defaults = useMemo(() => {
    const role = searchParams.get("role") || "";
    const service = searchParams.get("service") || "";
    let subject = "";
    let message = "";
    if (role) {
      subject = `Job application: ${role}`;
      message = `I would like to apply for the ${role} role at Intellisoft.\n\n`;
    } else if (service) {
      const label = service.replace(/[-_]+/g, " ");
      subject = `Inquiry: ${label}`;
      message = `Service interest: ${label}\n\n`;
    }
    return { subject, message, service };
  }, [searchParams]);

  const loadCaptcha = useCallback(async () => {
    setCaptchaLoading(true);
    setCaptchaAnswer("");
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
    } finally {
      setCaptchaLoading(false);
    }
  }, []);

  useEffect(() => {
    setStatus("idle");
    setError("");
    void loadCaptcha();
  }, [formType, loadCaptcha]);

  // Refresh CAPTCHA after idle time, and before the signed token expires.
  useEffect(() => {
    const IDLE_MS = 3 * 60 * 1000;
    const MAX_AGE_MS = 8 * 60 * 1000;
    let idleTimer: ReturnType<typeof setTimeout> | undefined;
    let maxAgeTimer: ReturnType<typeof setTimeout> | undefined;

    const armIdle = () => {
      if (idleTimer) clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        if (document.visibilityState === "visible") {
          void loadCaptcha();
          armIdle();
          armMaxAge();
        }
      }, IDLE_MS);
    };

    const armMaxAge = () => {
      if (maxAgeTimer) clearTimeout(maxAgeTimer);
      maxAgeTimer = setTimeout(() => {
        if (document.visibilityState === "visible") {
          void loadCaptcha();
          armIdle();
          armMaxAge();
        }
      }, MAX_AGE_MS);
    };

    const onActivity = () => {
      armIdle();
    };

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void loadCaptcha();
        armIdle();
        armMaxAge();
      }
    };

    const events: (keyof WindowEventMap)[] = ["mousemove", "keydown", "scroll", "touchstart", "click"];
    for (const ev of events) {
      window.addEventListener(ev, onActivity, { passive: true });
    }
    document.addEventListener("visibilitychange", onVisibility);

    armIdle();
    armMaxAge();

    return () => {
      if (idleTimer) clearTimeout(idleTimer);
      if (maxAgeTimer) clearTimeout(maxAgeTimer);
      for (const ev of events) {
        window.removeEventListener(ev, onActivity);
      }
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [loadCaptcha]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setStatus("idle");
    setError("");
    const form = e.currentTarget;
    const data = new FormData(form);
    if (String(data.get("website") || "").trim()) {
      setStatus("ok");
      setPending(false);
      return;
    }

    const answer = String(data.get("captcha_answer") || captchaAnswer || "").trim();
    if (!captchaToken || !answer) {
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
        subject: String(data.get("subject") || ""),
        service: String(data.get("service") || ""),
        budget: String(data.get("budget") || ""),
        message: String(data.get("message") || ""),
        website: String(data.get("website") || ""),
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
    <form onSubmit={onSubmit} data-form-type={formType}>
      <div className="form-grid">
        <div className="form-group">
          <label htmlFor="name">Full name</label>
          <input id="name" name="name" type="text" required placeholder="Your name" />
        </div>
        <div className="form-group">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" required placeholder="you@company.com" />
        </div>
        <div className="form-group">
          <label htmlFor="phone">Phone</label>
          <input id="phone" name="phone" type="tel" placeholder="+91 ..." />
        </div>
        {showCompany ? (
          <div className="form-group">
            <label htmlFor="company">Company</label>
            <input id="company" name="company" type="text" placeholder="Company name" />
          </div>
        ) : (
          <div className="form-group">
            <label htmlFor="subject">Subject</label>
            <input
              id="subject"
              name="subject"
              type="text"
              placeholder="How can we help?"
              defaultValue={defaults.subject}
            />
          </div>
        )}
        {showService ? (
          <div className="form-group">
            <label htmlFor="service">Service interest</label>
            <input
              id="service"
              name="service"
              type="text"
              placeholder="e.g. Website development"
              defaultValue={locationFields?.service || defaults.service}
            />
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
            <input id="budget" name="budget" type="text" placeholder="Optional" />
          </div>
        ) : null}
        {showCompany ? (
          <div className="form-group">
            <label htmlFor="subject">Subject</label>
            <input
              id="subject"
              name="subject"
              type="text"
              placeholder="How can we help?"
              defaultValue={defaults.subject}
            />
          </div>
        ) : null}
        <div className="form-group full">
          <label htmlFor="message">Message</label>
          <textarea
            id="message"
            name="message"
            required
            placeholder="Tell us about your project or inquiry"
            defaultValue={defaults.message}
          />
        </div>
        <div className="form-group full form-captcha">
          <label htmlFor="captcha_answer">Security check</label>
          <div className="form-captcha-row">
            <span className="form-captcha-question" id="captcha_question" aria-live="polite">
              {captchaLoading ? "…" : captchaQuestion || "—"}
            </span>
            <input
              id="captcha_answer"
              name="captcha_answer"
              type="text"
              inputMode="numeric"
              required
              autoComplete="off"
              aria-describedby="captcha_question"
              value={captchaAnswer}
              onChange={(e) => setCaptchaAnswer(e.target.value)}
              placeholder="Answer"
              disabled={captchaLoading || !captchaToken}
            />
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
        </div>
      </div>
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        style={{ position: "absolute", left: "-9999px", opacity: 0, height: 0, width: 0 }}
      />
      <button className="btn btn-primary mt-24" type="submit" disabled={pending || captchaLoading || !captchaToken}>
        {pending ? "Sending…" : formType === "quote" ? "Send enquiry" : "Send message"}
      </button>
      <p className="form-note">Required fields must be completed before submitting.</p>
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
