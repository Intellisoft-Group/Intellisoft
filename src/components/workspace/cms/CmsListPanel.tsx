import Link from "next/link";
import { ConfirmSubmitButton } from "@/components/workspace/ConfirmSubmitButton";

export type CmsListRow = {
  key: string;
  primary: string;
  secondary?: string;
  imageSrc?: string;
  initials?: string;
  editHref: string;
  removeIndex: number;
};

function mediaSrc(path: string) {
  if (!path) return "";
  if (path.startsWith("http") || path.startsWith("/")) return path;
  return `/${path.replace(/^\//, "")}`;
}

export function CmsListPanel({
  rows,
  emptyMessage,
  removeAction,
  savedMessage,
  saved,
  leading,
  removeFields,
}: {
  rows: CmsListRow[];
  emptyMessage: string;
  removeAction: (formData: FormData) => void | Promise<void>;
  savedMessage?: string;
  saved?: boolean;
  leading?: React.ReactNode;
  removeFields?: { name: string; value: string }[];
}) {
  return (
    <div className="ws-people">
      {saved ? <div className="ws-alert ws-alert-success">{savedMessage || "Saved."}</div> : null}
      {leading}
      <section className="ws-panel">
        {rows.length === 0 ? (
          <p className="ws-empty">{emptyMessage}</p>
        ) : (
          <ul className="ws-people-list">
            {rows.map((row) => {
              const src = row.imageSrc ? mediaSrc(row.imageSrc) : "";
              return (
                <li key={row.key} className="ws-people-row">
                  <div className="ws-people-main">
                    {src ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={src} alt="" className="ws-people-avatar" />
                    ) : row.initials !== undefined ? (
                      <div className="ws-people-avatar ws-people-avatar-empty">
                        {(row.initials || "?").slice(0, 2)}
                      </div>
                    ) : null}
                    <div className="ws-people-copy">
                      <div className="ws-people-name">{row.primary || "Untitled"}</div>
                      {row.secondary ? <div className="ws-muted">{row.secondary}</div> : null}
                    </div>
                  </div>
                  <div className="ws-people-actions">
                    <Link href={row.editHref} className="btn btn-secondary">
                      Edit
                    </Link>
                    <form action={removeAction}>
                      {(removeFields || []).map((field) => (
                        <input key={field.name} type="hidden" name={field.name} value={field.value} />
                      ))}
                      <input type="hidden" name="index" value={row.removeIndex} />
                      <ConfirmSubmitButton
                        className="ws-link-btn"
                        message={`Remove ${row.primary || "this item"}?`}
                      >
                        Remove
                      </ConfirmSubmitButton>
                    </form>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
