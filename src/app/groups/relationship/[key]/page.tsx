import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PeopleTable } from "@/components/PeopleTable";
import { Pill } from "@/components/RelationshipBadges";
import { PageBody, Topbar } from "@/components/Topbar";
import { groupByRelationship, parseRelationshipGroupKey } from "@/lib/groups";
import { fetchPeople } from "@/lib/queries";

async function RelationshipGroup({ params }: { params: Promise<{ key: string }> }) {
  const key = parseRelationshipGroupKey((await params).key);
  if (!key) notFound();
  const group = groupByRelationship(await fetchPeople()).find((g) => g.key === key)!;

  return (
    <>
      <Topbar
        crumbs={[
          { label: "그룹", href: "/groups" },
          { label: "관계 유형", href: "/groups" },
          { label: group.label },
        ]}
      />
      <PageBody>
        <div className="mb-8">
          <p className="mb-2 text-sm text-muted-foreground">관계 유형</p>
          <h1 className="flex items-center gap-3 text-[40px] leading-tight font-bold">
            {group.label}
            <Pill color={group.color}>{group.members.length}명</Pill>
          </h1>
        </div>
        {group.members.length === 0 ? (
          <p className="border-t border-border py-12 text-center text-sm text-muted-foreground">
            이 그룹에 속한 사람이 없습니다. 사람 페이지에서 관계 유형을 지정해 보세요.
          </p>
        ) : (
          <PeopleTable people={group.members} />
        )}
      </PageBody>
    </>
  );
}

export default function RelationshipGroupPage({ params }: PageProps<"/groups/relationship/[key]">) {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-muted-foreground">불러오는 중…</p>}>
      <RelationshipGroup params={params} />
    </Suspense>
  );
}
