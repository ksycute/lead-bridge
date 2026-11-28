import { Suspense } from "react";
import { Handshake } from "lucide-react";
import { GroupCard } from "@/components/GroupCard";
import { PageBody, Topbar } from "@/components/Topbar";
import { groupByRelationship } from "@/lib/groups";
import { fetchPeople } from "@/lib/queries";

/** One grouping axis: a heading and a gallery of its groups. */
function AxisSection({
  title,
  description,
  icon: Icon,
  children,
}: {
  title: string;
  description: string;
  icon: typeof Handshake;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3">
      <div>
        <h2 className="flex items-center gap-2 text-xl font-semibold">
          <Icon className="size-5 text-muted-foreground" />
          {title}
        </h2>
        <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
      </div>
      {children}
    </section>
  );
}

async function RelationshipGroups() {
  const groups = groupByRelationship(await fetchPeople());
  // "미분류" only matters when someone is in it.
  const visible = groups.filter((g) => g.key !== "unclassified" || g.members.length > 0);
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {visible.map((group) => (
        <GroupCard key={group.key} group={group} href={`/groups/relationship/${group.key}`} />
      ))}
    </div>
  );
}

export default function GroupsPage() {
  return (
    <>
      <Topbar crumbs={[{ label: "그룹" }]} />
      <PageBody>
        <div className="mb-10">
          <div className="mb-2 text-[56px] leading-none">🗂️</div>
          <h1 className="text-[40px] leading-tight font-bold">그룹</h1>
          <p className="mt-1 text-muted-foreground">기준별로 사람들을 묶어 봅니다.</p>
        </div>
        <AxisSection
          title="관계 유형"
          description="사람마다 입력한 관계 유형으로 나눕니다. 여러 유형인 사람은 각 그룹에 모두 들어갑니다."
          icon={Handshake}
        >
          <Suspense fallback={<p className="text-sm text-muted-foreground">불러오는 중…</p>}>
            <RelationshipGroups />
          </Suspense>
        </AxisSection>
      </PageBody>
    </>
  );
}
