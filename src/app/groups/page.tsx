import { Suspense } from "react";
import { AlertCircle, Building2, Handshake, Heart, Sparkles } from "lucide-react";
import { rebuildAiGroupsAction } from "@/app/actions";
import { GroupCard } from "@/components/GroupCard";
import { RebuildGroupsButton } from "@/components/RebuildGroupsButton";
import { PageBody, Topbar } from "@/components/Topbar";
import { AI_GROUP_AXIS_LABELS, type AiGroupAxis } from "@/db/schema";
import { groupByRelationship } from "@/lib/groups";
import { fetchAiGroups, fetchPeople } from "@/lib/queries";

/** "2026-11-28 12:30:00" (UTC) -> "11월 28일 21:30" in Korea. */
function formatGeneratedAt(value: string): string {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(`${value.replace(" ", "T")}Z`));
}

const AXIS_ICONS = { industry: Building2, interest: Heart } as const;
const AXIS_DESCRIPTIONS: Record<AiGroupAxis, string> = {
  industry: "AI가 회사·직함·태그·요약을 보고 하는 일의 분야별로 묶습니다.",
  interest: "AI가 태그와 요약을 보고 취미·관심 주제별로 묶습니다.",
};

/** The AI-built axes, with the shared rebuild button and status. */
async function AiGroupSections() {
  const { groups, meta } = await fetchAiGroups();
  return (
    <>
      <div className="flex flex-wrap items-center gap-3 rounded-md bg-[#f7f7f5] px-4 py-3 text-sm">
        <Sparkles className="size-4 text-muted-foreground" />
        <span>
          {meta.generatedAt
            ? `AI 그룹 · ${formatGeneratedAt(meta.generatedAt)}에 만듦`
            : "아직 AI 그룹을 만들지 않았습니다."}
        </span>
        <span className="text-xs text-muted-foreground">버튼을 누를 때만 새로 만듭니다.</span>
        <div className="ml-auto">
          <RebuildGroupsButton action={rebuildAiGroupsAction} label={meta.generatedAt ? "다시 만들기" : "AI 그룹 만들기"} />
        </div>
        {meta.error && (
          <p className="flex w-full items-start gap-1.5 text-xs text-[#5d1715]">
            <AlertCircle className="mt-px size-3.5 shrink-0" />
            그룹을 새로 만들지 못했습니다{meta.generatedAt ? " (이전 그룹을 보여 주고 있습니다)" : ""}. {meta.error}
          </p>
        )}
      </div>
      {(Object.keys(AI_GROUP_AXIS_LABELS) as AiGroupAxis[]).map((axis) => {
        const axisGroups = groups.filter((g) => g.axis === axis);
        return (
          <AxisSection key={axis} title={AI_GROUP_AXIS_LABELS[axis]} description={AXIS_DESCRIPTIONS[axis]} icon={AXIS_ICONS[axis]}>
            {axisGroups.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {meta.generatedAt ? "이 기준으로 묶인 그룹이 없습니다." : "AI 그룹을 만들면 여기에 나옵니다."}
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {axisGroups.map((group) => (
                  <GroupCard key={group.id} group={group} href={`/groups/ai/${group.id}`} />
                ))}
              </div>
            )}
          </AxisSection>
        );
      })}
    </>
  );
}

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
        <div className="mt-10 space-y-10">
          <Suspense fallback={<p className="text-sm text-muted-foreground">불러오는 중…</p>}>
            <AiGroupSections />
          </Suspense>
        </div>
      </PageBody>
    </>
  );
}
