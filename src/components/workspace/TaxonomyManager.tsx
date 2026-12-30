import Link from "next/link";
import {
  deleteCategoryAction,
  deleteTagAction,
} from "@/app/workspace/blog/categories/actions";
import { ConfirmSubmitButton } from "@/components/workspace/ConfirmSubmitButton";

type Item = { id: number; name: string; slug: string };

export function TaxonomyManager({
  tab,
  categories,
  tags,
  saved,
}: {
  tab: "categories" | "tags";
  categories: Item[];
  tags: Item[];
  saved?: boolean;
}) {
  const items = tab === "categories" ? categories : tags;
  const removeAction = tab === "categories" ? deleteCategoryAction : deleteTagAction;
  const kind = tab === "categories" ? "category" : "tag";
  const emptyMessage =
    tab === "categories" ? "No categories yet. Add one for blog posts." : "No tags yet. Add one for blog posts.";

  return (
    <div className="ws-people">
      {saved ? <div className="ws-alert ws-alert-success">Categories &amp; tags updated.</div> : null}

      <nav className="ws-cms-tabs" aria-label="Taxonomy">
        <Link
          href="/workspace/blog/categories?tab=categories"
          className={`ws-cms-tab${tab === "categories" ? " is-active" : ""}`}
        >
          Categories
        </Link>
        <Link
          href="/workspace/blog/categories?tab=tags"
          className={`ws-cms-tab${tab === "tags" ? " is-active" : ""}`}
        >
          Tags
        </Link>
      </nav>

      <section className="ws-panel">
        {items.length === 0 ? (
          <p className="ws-empty">
            {emptyMessage}
          </p>
        ) : (
          <ul className="ws-people-list">
            {items.map((item) => (
              <li key={item.id} className="ws-people-row">
                <div className="ws-people-main">
                  <div className="ws-people-avatar ws-people-avatar-empty">
                    {(item.name || "?").slice(0, 2).toUpperCase()}
                  </div>
                  <div className="ws-people-copy">
                    <div className="ws-people-name">{item.name || "Untitled"}</div>
                    <div className="ws-muted">{item.slug}</div>
                  </div>
                </div>
                <div className="ws-people-actions">
                  <Link
                    href={`/workspace/blog/categories/edit?kind=${kind}&id=${item.id}`}
                    className="btn btn-secondary"
                  >
                    Edit
                  </Link>
                  <form action={removeAction}>
                    <input type="hidden" name="id" value={item.id} />
                    <ConfirmSubmitButton
                      className="ws-link-btn"
                      message={`Remove ${item.name || `this ${kind}`}?`}
                    >
                      Remove
                    </ConfirmSubmitButton>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
