"use client";

import { useFormStatus } from "react-dom";
import { AlertCircle, RefreshCw, Sparkles } from "lucide-react";
import type { Person } from "@/db/schema";

function RefreshButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs text-muted-foreground hover:bg-accent disabled:opacity-60"
    >
      <RefreshCw className={pending ? "size-3 animate-spin" : "size-3"} />
      {pending ? "만드는 중…" : label}
    </button>
  );
}

/** "2026-11-28 12:30:00" (UTC, from SQLite) -> "11월 28일 21:30" in Korea. */
function formatUpdatedAt(value: string): string {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(`${value.replace(" ", "T")}Z`));
}

/** Notion-callout style AI summary of the person, with a refresh button. */
export function ProfileSummary({
  person,
  hasNotes,
  refreshAction,
}: {
  person: Person;
  hasNotes: boolean;
  refreshAction: () => Promise<void>;
}) {
  if (!hasNotes && !person.summary) return null;

  return (
    <div className="mb-6 rounded-md bg-[#f7f7f5] px-4 py-3">
      <div className="mb-1 flex items-center gap-2 text-xs text-muted-foreground">
        <Sparkles className="size-3.5" />
        <span className="font-medium">AI 요약</span>
        {person.summaryUpdatedAt && <span>· {formatUpdatedAt(person.summaryUpdatedAt)} 갱신</span>}
        <form action={refreshAction} className="ml-auto">
          <RefreshButton label={person.summary ? "다시 만들기" : "요약 만들기"} />
        </form>
      </div>
      {person.summary ? (
        <p className="text-[15px] leading-relaxed">{person.summary}</p>
      ) : (
        <p className="text-sm text-muted-foreground">아직 요약이 없습니다.</p>
      )}
      {person.summaryError && (
        <p className="mt-2 flex items-start gap-1.5 text-xs text-[#5d1715]">
          <AlertCircle className="mt-px size-3.5 shrink-0" />
          요약을 갱신하지 못했습니다{person.summary ? " (이전 요약을 보여 주고 있습니다)" : ""}. {person.summaryError}
        </p>
      )}
    </div>
  );
}
