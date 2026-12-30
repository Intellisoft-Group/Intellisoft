import { removeTeamMemberAction, reorderTeamMembersAction } from "@/app/workspace/content/team/actions";
import { PeopleReorderList } from "@/components/workspace/PeopleReorderList";
import type { TeamDoc } from "@/lib/people-content";

export function TeamManager({
  doc,
  saved,
}: {
  doc: TeamDoc;
  saved?: boolean;
}) {
  return (
    <div className="ws-people">
      {saved ? <div className="ws-alert ws-alert-success">Team updated.</div> : null}

      <section className="ws-panel">
        <PeopleReorderList
          emptyMessage="No team members yet. Add people to show on the Team page."
          removeAction={removeTeamMemberAction}
          reorderAction={reorderTeamMembersAction}
          rows={doc.members.map((member, index) => ({
            key: `${member.name}-${index}`,
            sourceIndex: index,
            name: member.name || "Untitled",
            detail: [member.title, member.department].filter(Boolean).join(" · ") || "No title",
            initials: member.initials || "?",
            portrait: member.portrait,
            editHref: `/workspace/content/team/edit?index=${index}`,
            removeMessage: `Remove ${member.name || "this member"}?`,
          }))}
        />
      </section>
    </div>
  );
}
