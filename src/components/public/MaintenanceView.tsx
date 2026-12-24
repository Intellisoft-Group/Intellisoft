import Link from "next/link";
import { getContent } from "@/lib/content";

type SiteCompany = {
  email?: string;
  phone?: string;
  whatsapp?: string;
};

function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

export async function MaintenanceView() {
  const site = await getContent<{ company?: SiteCompany }>("site");
  const email = site.company?.email || "contact@intellisoft.in";
  const phone = site.company?.phone || "+91 9705134869";
  const whatsapp = site.company?.whatsapp || digitsOnly(phone) || "919705134869";
  const telHref = `tel:${phone.replace(/\s/g, "")}`;

  return (
    <main className="maintenance-page">
      <div className="maintenance-card">
        <Link className="maintenance-logo" href="/" aria-label="Intellisoft home">
          <img
            className="logo-img"
            src="/assets/images/logo.svg"
            alt="Intellisoft"
            width={180}
            height={44}
            decoding="async"
          />
        </Link>

        <div className="maintenance-art" aria-hidden="true">
          <svg viewBox="0 0 320 196" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="mnt-panel" x1="48" y1="28" x2="272" y2="168" gradientUnits="userSpaceOnUse">
                <stop stopColor="#2a2a48" />
                <stop offset="1" stopColor="#16162a" />
              </linearGradient>
              <linearGradient id="mnt-glow" x1="160" y1="18" x2="160" y2="178" gradientUnits="userSpaceOnUse">
                <stop stopColor="#9c27b0" stopOpacity="0.45" />
                <stop offset="1" stopColor="#7b1fa2" stopOpacity="0" />
              </linearGradient>
            </defs>
            <ellipse cx="160" cy="168" rx="118" ry="14" fill="#7b1fa2" fillOpacity="0.18" />
            <rect x="0" y="0" width="320" height="196" fill="url(#mnt-glow)" />
            <rect x="46" y="28" width="228" height="132" rx="16" fill="url(#mnt-panel)" stroke="#ce93d8" strokeOpacity="0.28" />
            <rect x="46" y="28" width="228" height="28" rx="16" fill="#1e1e36" />
            <rect x="46" y="44" width="228" height="12" fill="#1e1e36" />
            <circle cx="64" cy="42" r="4" fill="#ce93d8" />
            <circle cx="78" cy="42" r="4" fill="#8e24aa" />
            <circle cx="92" cy="42" r="4" fill="#7b1fa2" />
            <rect x="66" y="72" width="92" height="10" rx="5" fill="#ce93d8" fillOpacity="0.55" />
            <rect x="66" y="92" width="128" height="8" rx="4" fill="#ffffff" fillOpacity="0.16" />
            <rect x="66" y="108" width="108" height="8" rx="4" fill="#ffffff" fillOpacity="0.12" />
            <rect x="66" y="124" width="74" height="8" rx="4" fill="#ffffff" fillOpacity="0.1" />
            <rect x="208" y="74" width="46" height="46" rx="12" fill="#7b1fa2" fillOpacity="0.22" stroke="#ce93d8" strokeOpacity="0.4" />
            <path
              d="M231 86.5v4.2M231 111.3v4.2M219.2 98h4.2M238.6 98h4.2M221.6 88.6l3 3M237.4 104.4l3 3M240.4 88.6l-3 3M224.6 104.4l-3 3"
              stroke="#e8d0ef"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <circle cx="231" cy="98" r="5.2" stroke="#e8d0ef" strokeWidth="1.8" />
            <path
              d="M248 128.5c8.8-3.4 14.2-10.2 14.8-18.6.3-4.3-1.2-8.4-4.2-11.2"
              stroke="#ab47bc"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <circle cx="258.8" cy="96.2" r="3.4" fill="#ce93d8" />
            <path d="M46 70h228" stroke="#ffffff" strokeOpacity="0.08" />
          </svg>
        </div>

        <p className="maintenance-kicker">Scheduled maintenance</p>
        <h1>We’ll be back shortly</h1>
        <p className="maintenance-copy">
          The Intellisoft website is undergoing scheduled maintenance. Please check back soon.
          If your request is urgent, contact us using the details below.
        </p>

        <div className="maintenance-actions">
          <a className="btn btn-primary" href={`mailto:${email}`}>
            Email {email}
          </a>
          <a className="btn btn-ghost" href={telHref}>
            Call {phone}
          </a>
          <a
            className="btn btn-ghost"
            href={`https://wa.me/${whatsapp}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            WhatsApp
          </a>
        </div>

        <p className="maintenance-staff">
          Staff: <Link href="/workspace/login">Workspace sign-in</Link>
        </p>
      </div>
    </main>
  );
}
