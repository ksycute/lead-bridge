import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AlertCircle, History, Lightbulb, ListChecks, UserRound } from "lucide-react";
import { prepareBriefingAction, remakeBriefingAction } from "@/app/actions";
import { BriefingButton } from "@/components/BriefingButton";
import { FollowUpList } from "@/components/FollowUpList";
import { PersonAvatar } from "@/components/PersonAvatar";
import { PageBody, Topbar } from "@/components/Topbar";
import { buttonVariants } from "@/components/ui/button";
import { parseId } from "@/lib/people";
import { fetchBriefingView } from "@/lib/queries";

/** "2026-11-28 12:30:00" (UTC, from SQLite) -> "11월 28일 21:30" in Korea. */
function formatMadeAt(value: string): string {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(`${value.replace(" ", "T")}Z`));
}

function Section({
  icon: Icon,
  title,
  children,
}: {
  icon: typeof UserRound;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-2">
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <Icon className="size-5 text-muted-foreground" />
        {title}
      </h2>
      {children}
    </section>
  );
}

const bullets = "list-disc space-y-1 pl-6 text-[15px] leading-relaxed marker:text-muted-foreground";

async function BriefingView({ params }: { params: Promise<{ id: string }> }) {
  const id = parseId((await params).id);
  const view = id === null ? undefined : await fetchBriefingView(id);
  if (!view) notFound();
  const { person, hasNotes, stale, followUps } = view;
  const personHref = `/people/${person.id}`;
  const briefing = person.briefing;

  return (
    <>
      <Topbar
        crumbs={[
          { label: "사람", href: "/" },
          { label: person.name, href: personHref },
          { label: "미팅 준비" },
        ]}
        actions={
          hasNotes && briefing ? (
            <BriefingButton action={remakeBriefingAction.bind(null, person.id)} label="다시 만들기" variant="remake" />
          ) : undefined
        }
      />
      <PageBody>
        <div className="mb-8 flex items-center gap-4">
          <PersonAvatar name={person.name} size="lg" />
          <div>
            <p className="text-sm text-muted-foreground">미팅 준비</p>
            <h1 className="text-[40px] leading-tight font-bold">{person.name}</h1>
            {briefing && person.briefingAt && (
              <p className="text-xs text-muted-foreground">{formatMadeAt(person.briefingAt)}에 만든 브리핑</p>
            )}
          </div>
        </div>

        {!hasNotes ? (
          <div className="rounded-md bg-[#f7f7f5] px-4 py-6 text-center text-sm text-muted-foreground">
            <p>아직 {person.name}님과의 기록이 없어 브리핑을 만들 수 없습니다.</p>
            <p className="mt-1">만난 뒤 기록을 남기면 다음 미팅 전에 브리핑을 받을 수 있어요.</p>
            <Link href={personHref} className={buttonVariants({ variant: "outline", size: "sm", className: "mt-3" })}>
              기록 남기러 가기
            </Link>
          </div>
        ) : (
          <div className="space-y-8">
            {person.briefingError && (
              <p className="flex items-start gap-2 rounded-md bg-[#fdebec] px-3 py-2.5 text-sm text-[#5d1715]">
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span>
                  브리핑을 {briefing ? "새로 " : ""}만들지 못했습니다{briefing ? " (이전 브리핑을 보여 주고 있습니다)" : ""}.{" "}
                  {person.briefingError}
                </span>
              </p>
            )}
            {briefing && stale && (
              <p className="flex flex-wrap items-center gap-2 rounded-md bg-[#fbf3db] px-3 py-2 text-sm text-[#402c1b]">
                브리핑을 만든 뒤 기록이나 할 일이 바뀌었습니다.
                <BriefingButton action={prepareBriefingAction.bind(null, person.id)} label="최신 내용으로 다시 만들기" variant="remake" />
              </p>
            )}

            {!briefing ? (
              <div className="rounded-md bg-[#f7f7f5] px-4 py-6 text-center">
                <p className="mb-3 text-sm text-muted-foreground">아직 브리핑이 없습니다.</p>
                <BriefingButton action={prepareBriefingAction.bind(null, person.id)} label="브리핑 만들기" />
              </div>
            ) : (
              <>
                <Section icon={UserRound} title="핵심 정보">
                  <ul className={bullets}>
                    {briefing.keyFacts.map((fact, i) => (
                      <li key={i}>{fact}</li>
                    ))}
                  </ul>
                </Section>

                <Section icon={History} title="지난 만남">
                  <p className="text-[15px] leading-relaxed">{briefing.lastMeeting}</p>
                </Section>

                <Section icon={ListChecks} title="남은 약속과 이어 갈 이야기">
                  {followUps.length > 0 && (
                    <div className="rounded-md border border-border px-2 py-1">
                      <p className="px-1 pt-1 text-xs text-muted-foreground">할 일 (완료 체크하면 바로 반영됩니다)</p>
                      <FollowUpList followUps={followUps} />
                    </div>
                  )}
                  {briefing.openThreads.length > 0 ? (
                    <ul className={bullets}>
                      {briefing.openThreads.map((thread, i) => (
                        <li key={i}>{thread}</li>
                      ))}
                    </ul>
                  ) : (
                    followUps.length === 0 && <p className="text-sm text-muted-foreground">남은 약속이 없습니다.</p>
                  )}
                </Section>

                <Section icon={Lightbulb} title="꺼낼 만한 주제와 질문">
                  <ol className="list-decimal space-y-1 pl-6 text-[15px] leading-relaxed marker:text-muted-foreground">
                    {briefing.talkingPoints.map((point, i) => (
                      <li key={i}>{point}</li>
                    ))}
                  </ol>
                </Section>
              </>
            )}
          </div>
        )}
      </PageBody>
    </>
  );
}

export default function BriefingPage({ params }: PageProps<"/people/[id]/briefing">) {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-muted-foreground">불러오는 중…</p>}>
      <BriefingView params={params} />
    </Suspense>
  );
}
