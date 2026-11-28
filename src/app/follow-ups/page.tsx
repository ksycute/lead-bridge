import Link from "next/link";
import { Suspense } from "react";
import { FollowUpList } from "@/components/FollowUpList";
import { PersonAvatar } from "@/components/PersonAvatar";
import { PageBody, Topbar } from "@/components/Topbar";
import type { FollowUpWithPerson } from "@/lib/follow-ups";
import { fetchAllFollowUps } from "@/lib/queries";
import { cn } from "@/lib/utils";

function byPerson(items: FollowUpWithPerson[]) {
  const groups = new Map<number, { name: string; items: FollowUpWithPerson[] }>();
  for (const item of items) {
    const group = groups.get(item.personId) ?? { name: item.personName, items: [] };
    group.items.push(item);
    groups.set(item.personId, group);
  }
  return [...groups.entries()];
}

async function AllFollowUps({ searchParams }: { searchParams: Promise<{ done?: string }> }) {
  const showDone = (await searchParams).done === "1";
  const items = await fetchAllFollowUps(showDone);
  const openCount = items.filter((f) => !f.done).length;

  return (
    <>
      <div className="mb-6 flex items-center gap-1 text-sm">
        <Link
          href="/follow-ups"
          className={cn("rounded px-2 py-1 hover:bg-accent", !showDone && "bg-accent font-medium")}
        >
          남은 할 일 {!showDone && openCount}
        </Link>
        <Link
          href="/follow-ups?done=1"
          className={cn("rounded px-2 py-1 hover:bg-accent", showDone && "bg-accent font-medium")}
        >
          완료 포함 전체
        </Link>
      </div>

      {items.length === 0 ? (
        <p className="border-t border-border py-12 text-center text-sm text-muted-foreground">
          {showDone ? "할 일이 없습니다." : "남은 할 일이 없습니다. 👏"}
        </p>
      ) : (
        <div className="space-y-6">
          {byPerson(items).map(([personId, group]) => (
            <section key={personId} className="space-y-1">
              <Link
                href={`/people/${personId}`}
                className="inline-flex items-center gap-2 rounded px-1 py-0.5 font-semibold hover:bg-accent"
              >
                <PersonAvatar name={group.name} />
                {group.name}
                <span className="text-sm font-normal text-muted-foreground">
                  {group.items.filter((f) => !f.done).length}
                </span>
              </Link>
              <FollowUpList followUps={group.items} />
            </section>
          ))}
        </div>
      )}
    </>
  );
}

export default function FollowUpsPage({ searchParams }: PageProps<"/follow-ups">) {
  return (
    <>
      <Topbar crumbs={[{ label: "할 일" }]} />
      <PageBody>
        <div className="mb-6">
          <div className="mb-2 text-[56px] leading-none">✅</div>
          <h1 className="text-[40px] leading-tight font-bold">할 일</h1>
          <p className="mt-1 text-muted-foreground">약속한 것, 요청받은 것, 다음에 확인할 것을 한 곳에서 챙깁니다.</p>
        </div>
        <Suspense fallback={<p className="text-sm text-muted-foreground">불러오는 중…</p>}>
          <AllFollowUps searchParams={searchParams} />
        </Suspense>
      </PageBody>
    </>
  );
}
