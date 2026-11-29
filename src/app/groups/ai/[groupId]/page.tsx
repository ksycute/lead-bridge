import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Sparkles } from "lucide-react";
import { PeopleTable } from "@/components/PeopleTable";
import { Pill } from "@/components/RelationshipBadges";
import { PageBody, Topbar } from "@/components/Topbar";
import { AI_GROUP_AXIS_LABELS } from "@/db/schema";
import { parseId } from "@/lib/people";
import { fetchAiGroups } from "@/lib/queries";

async function AiGroup({ params }: { params: Promise<{ groupId: string }> }) {
  const id = parseId((await params).groupId);
  const { groups } = await fetchAiGroups();
  const group = groups.find((g) => g.id === id);
  if (!group) notFound();
  const axis = AI_GROUP_AXIS_LABELS[group.axis];

  return (
    <>
      <Topbar crumbs={[{ label: "그룹", href: "/groups" }, { label: axis, href: "/groups" }, { label: group.label }]} />
      <PageBody>
        <div className="mb-6">
          <p className="mb-2 text-sm text-muted-foreground">{axis} · AI 그룹</p>
          <h1 className="flex flex-wrap items-center gap-3 text-[40px] leading-tight font-bold">
            {group.label}
            <Pill color={group.color}>{group.members.length}명</Pill>
          </h1>
        </div>
        {group.reason && (
          <p className="mb-6 flex items-start gap-2 rounded-md bg-[#f7f7f5] px-4 py-3 text-[15px] leading-relaxed">
            <Sparkles className="mt-1 size-4 shrink-0 text-muted-foreground" />
            <span>
              <span className="mr-1 text-sm text-muted-foreground">묶인 이유</span>
              {group.reason}
            </span>
          </p>
        )}
        <PeopleTable people={group.members} />
      </PageBody>
    </>
  );
}

export default function AiGroupPage({ params }: PageProps<"/groups/ai/[groupId]">) {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-muted-foreground">불러오는 중…</p>}>
      <AiGroup params={params} />
    </Suspense>
  );
}
