import { removeLeaderAction, reorderLeadersAction } from "@/app/workspace/content/leadership/actions";
import { PeopleReorderList } from "@/components/workspace/PeopleReorderList";
import type { LeadershipDoc } from "@/lib/people-content";

export function LeadershipManager({
  doc,
  saved,
}: {
  doc: LeadershipDoc;
  saved?: boolean;
}) {
  return (
    <div className="ws-people">
      {saved ? <div className="ws-alert ws-alert-success">Leadership updated.</div> : null}

      <section className="ws-panel">
        <PeopleReorderList
          emptyMessage="No leaders yet. Add the first person to appear on the Leadership page."
          removeAction={removeLeaderAction}
          reorderAction={reorderLeadersAction}
          rows={doc.leaders.map((leader, index) => ({
            key: `${leader.slug || leader.name}-${index}`,
            sourceIndex: index,
            name: leader.name || "Untitled",
            detail: leader.title || "No title",
            initials: leader.initials || "?",
            portrait: leader.portrait,
            editHref: `/workspace/content/leadership/edit?index=${index}`,
            removeMessage: `Remove ${leader.name || "this leader"}?`,
          }))}
        />
      </section>
    </div>
  );
}
