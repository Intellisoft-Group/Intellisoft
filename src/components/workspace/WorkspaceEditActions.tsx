import Link from "next/link";

export function WorkspaceEditActions({
  backHref,
  backLabel = "Back",
  formId = "ws-edit-form",
  saveLabel = "Save",
  withDraft = false,
}: {
  backHref: string;
  backLabel?: string;
  formId?: string;
  saveLabel?: string;
  withDraft?: boolean;
}) {
  return (
    <>
      <Link href={backHref} className="btn btn-secondary">
        {backLabel}
      </Link>
      {withDraft ? (
        <button type="submit" form={formId} name="action" value="draft" className="btn btn-secondary">
          Save draft
        </button>
      ) : null}
      <button
        type="submit"
        form={formId}
        name={withDraft ? "action" : undefined}
        value={withDraft ? "publish" : undefined}
        className="btn btn-primary"
      >
        {saveLabel}
      </button>
    </>
  );
}
