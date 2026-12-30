const SOCIAL_LINKS = [
  {
    id: "instagram",
    label: "Instagram",
    href: "https://www.instagram.com/theintellisoft/",
  },
  {
    id: "facebook",
    label: "Facebook",
    href: "https://www.facebook.com/TheIntellisoft/",
  },
  {
    id: "youtube",
    label: "YouTube",
    href: "https://www.youtube.com/@TheIntellisoft",
  },
  {
    id: "linkedin",
    label: "LinkedIn",
    href: "https://in.linkedin.com/company/intellisoft-official",
  },
  {
    id: "github",
    label: "GitHub",
    href: "https://github.com/TheIntellisoft",
  },
] as const;

function SocialIcon({ id }: { id: (typeof SOCIAL_LINKS)[number]["id"] }) {
  if (id === "instagram") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M7.5 3h9A4.5 4.5 0 0 1 21 7.5v9A4.5 4.5 0 0 1 16.5 21h-9A4.5 4.5 0 0 1 3 16.5v-9A4.5 4.5 0 0 1 7.5 3Zm0 1.8A2.7 2.7 0 0 0 4.8 7.5v9a2.7 2.7 0 0 0 2.7 2.7h9a2.7 2.7 0 0 0 2.7-2.7v-9a2.7 2.7 0 0 0-2.7-2.7h-9Zm9.45 1.35a1.05 1.05 0 1 1 0 2.1 1.05 1.05 0 0 1 0-2.1ZM12 7.8A4.2 4.2 0 1 1 7.8 12 4.2 4.2 0 0 1 12 7.8Zm0 1.8A2.4 2.4 0 1 0 14.4 12 2.4 2.4 0 0 0 12 9.6Z" />
      </svg>
    );
  }
  if (id === "facebook") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M14.2 8.2V6.7c0-.7.5-1.2 1.2-1.2H17V3h-2.2C12.5 3 11 4.6 11 6.8v1.4H9v2.6h2V21h3.1v-10.2h2.2l.4-2.6h-2.5Z" />
      </svg>
    );
  }
  if (id === "youtube") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M21.6 7.4a2.7 2.7 0 0 0-1.9-1.9C18 5.1 12 5.1 12 5.1s-6 0-7.7.4A2.7 2.7 0 0 0 2.4 7.4 28 28 0 0 0 2 12a28 28 0 0 0 .4 4.6 2.7 2.7 0 0 0 1.9 1.9c1.7.4 7.7.4 7.7.4s6 0 7.7-.4a2.7 2.7 0 0 0 1.9-1.9A28 28 0 0 0 22 12a28 28 0 0 0-.4-4.6ZM10.2 15.1V8.9L15.5 12l-5.3 3.1Z" />
      </svg>
    );
  }
  if (id === "linkedin") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M6.4 9.2H3.6V20h2.8V9.2ZM5 4a1.7 1.7 0 1 0 0 3.4A1.7 1.7 0 0 0 5 4Zm5.2 5.2H7.5V20h2.8v-5.6c0-1.5.3-2.9 2.1-2.9 1.8 0 1.8 1.7 1.8 3V20H17v-6.2c0-3-1.6-4.5-3.8-4.5-1.8 0-2.6 1-3 1.7V9.2Z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M12 2.4A9.6 9.6 0 0 0 8.9 21c.5.1.7-.2.7-.5v-1.7c-2.8.6-3.4-1.2-3.4-1.2-.4-1.1-1.1-1.4-1.1-1.4-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.9.8.1-.7.4-1.1.6-1.3-2.2-.3-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.8 1a9.5 9.5 0 0 1 5 0c1.9-1.3 2.8-1 2.8-1 .5 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.9-2.4 4.7-4.6 5 .4.3.7.9.7 1.9v2.8c0 .3.2.6.7.5A9.6 9.6 0 0 0 12 2.4Z" />
    </svg>
  );
}

export function SocialLinks({ tone = "dark" }: { tone?: "dark" | "light" }) {
  return (
    <nav className={`social-links${tone === "light" ? " social-links--light" : ""}`} aria-label="Intellisoft social media">
      {SOCIAL_LINKS.map((item) => (
        <a
          key={item.id}
          href={item.href}
          target="_blank"
          rel="nofollow noopener noreferrer"
          aria-label={`${item.label} (opens in a new tab)`}
        >
          <SocialIcon id={item.id} />
        </a>
      ))}
    </nav>
  );
}
