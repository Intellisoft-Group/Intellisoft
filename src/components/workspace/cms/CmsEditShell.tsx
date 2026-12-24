import Link from "next/link";

export function CmsEditShell({
  subtitle,
  error,
  children,
  cancelHref,
  formAction,
  formId = "ws-edit-form",
}: {
  subtitle: string;
  error?: boolean;
  children: React.ReactNode;
  cancelHref: string;
  formAction: (formData: FormData) => void | Promise<void>;
  formId?: string;
}) {
  return (
    <form id={formId} action={formAction} className="ws-profile-page">
      <div className="ws-profile-top">
        <p className="ws-profile-sub">{subtitle}</p>
      </div>
      {error ? <div className="ws-alert ws-alert-error">Please fill in the required fields.</div> : null}
      {children}
      <div className="ws-profile-sticky">
        <button type="submit" name="action" value="draft" className="ws-quiet-link">
          Save draft
        </button>
        <Link href={cancelHref} className="btn btn-secondary">
          Cancel
        </Link>
        <button type="submit" name="action" value="publish" className="btn btn-primary">
          Save &amp; Publish
        </button>
      </div>
    </form>
  );
}
