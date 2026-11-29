import Link from "next/link";
import { Suspense } from "react";
import { AlertCircle } from "lucide-react";
import { compareRecordingAction, setVerdictAction } from "@/app/actions";
import { CompareButton } from "@/components/CompareButton";
import { Pill } from "@/components/RelationshipBadges";
import { PageBody, Topbar } from "@/components/Topbar";
import { buttonVariants } from "@/components/ui/button";
import { STT_SERVICE_LABELS, type SttService, type SttVerdict } from "@/db/schema";
import { formatMetOn } from "@/lib/notes";
import { parseId } from "@/lib/people";
import { fetchComparisons, fetchRecordings } from "@/lib/queries";
import type { ComparisonRow } from "@/lib/stt-compare";
import { tallyVerdicts } from "@/lib/stt-compare";
import { cn } from "@/lib/utils";

const VERDICT_LABELS: Record<SttVerdict, string> = {
  rtzr: "리턴제로가 더 정확",
  openai: "OpenAI가 더 정확",
  tie: "비슷함",
};

function Result({ service, row }: { service: SttService; row: ComparisonRow }) {
  const text = service === "rtzr" ? row.rtzrText : row.openaiText;
  const error = service === "rtzr" ? row.rtzrError : row.openaiError;
  const ms = service === "rtzr" ? row.rtzrMs : row.openaiMs;
  return (
    <div className="min-w-0 rounded-md border border-border">
      <div className="flex items-center gap-2 border-b border-border px-3 py-1.5 text-sm">
        <span className="font-semibold">{STT_SERVICE_LABELS[service]}</span>
        {ms !== null && <span className="text-xs text-muted-foreground">{(ms / 1000).toFixed(1)}초</span>}
        {text && <span className="ml-auto text-xs text-muted-foreground">{text.length}자</span>}
      </div>
      {error ? (
        <p className="flex items-start gap-1.5 px-3 py-2 text-sm text-[#5d1715]">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          {error}
        </p>
      ) : (
        <p className="px-3 py-2 text-[15px] leading-relaxed break-words whitespace-pre-wrap">{text}</p>
      )}
    </div>
  );
}

function VerdictButtons({ row }: { row: ComparisonRow }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="mr-1 text-sm text-muted-foreground">어느 쪽이 더 정확했나요?</span>
      {(Object.keys(VERDICT_LABELS) as SttVerdict[]).map((v) => (
        <form key={v} action={setVerdictAction.bind(null, row.id, row.verdict === v ? null : v)}>
          <button
            type="submit"
            aria-pressed={row.verdict === v}
            className={cn(
              "rounded-[3px] border px-2 py-1 text-[13px] transition-colors",
              row.verdict === v
                ? "border-[#2383e2] bg-[#2383e2] text-white"
                : "border-border text-muted-foreground hover:bg-accent",
            )}
          >
            {VERDICT_LABELS[v]}
          </button>
        </form>
      ))}
    </div>
  );
}

async function Compare({ searchParams }: { searchParams: Promise<{ note?: string }> }) {
  const [recordings, all] = await Promise.all([fetchRecordings(), fetchComparisons()]);
  const tally = tallyVerdicts(all);
  const judged = tally.rtzr + tally.openai + tally.tie;
  const noteId = parseId((await searchParams).note ?? "");
  const selected = recordings.find((r) => r.noteId === noteId);
  const latest = selected ? all.find((c) => c.noteId === selected.noteId) : undefined;

  if (recordings.length === 0) {
    return (
      <p className="border-t border-border py-12 text-center text-sm text-muted-foreground">
        아직 올린 녹음이 없습니다. 사람 페이지의 &quot;녹음&quot; 탭에서 녹음을 올리면 여기서 비교할 수 있습니다.
      </p>
    );
  }

  return (
    <div className="space-y-8">
      <section className="flex flex-wrap items-center gap-2 rounded-md bg-[#f7f7f5] px-4 py-3 text-sm">
        <span className="font-medium">지금까지 비교한 녹음 {judged}개</span>
        <Pill color="blue">리턴제로 {tally.rtzr}</Pill>
        <Pill color="green">OpenAI {tally.openai}</Pill>
        <Pill color="gray">비슷함 {tally.tie}</Pill>
        <span className="text-xs text-muted-foreground">10~20개를 비교한 뒤 설정에서 기본 서비스를 정하세요.</span>
      </section>

      <form method="get" className="flex flex-wrap items-center gap-2">
        <label htmlFor="note" className="text-sm font-medium">
          녹음 고르기
        </label>
        <select
          id="note"
          name="note"
          defaultValue={selected?.noteId ?? ""}
          className="h-8 min-w-0 flex-1 rounded-md border border-border bg-background px-2 text-sm"
        >
          <option value="" disabled>
            비교할 녹음을 고르세요
          </option>
          {recordings.map((r) => (
            <option key={r.noteId} value={r.noteId}>
              {r.personName} · {formatMetOn(r.metOn)}
              {all.some((c) => c.noteId === r.noteId) ? " (비교함)" : ""}
            </option>
          ))}
        </select>
        <button type="submit" className={buttonVariants({ variant: "outline", size: "sm" })}>
          열기
        </button>
      </form>

      {selected && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-xl font-semibold">
              {selected.personName} · {formatMetOn(selected.metOn)}
            </h2>
            <CompareButton
              action={compareRecordingAction.bind(null, selected.noteId)}
              label={latest ? "다시 비교" : "두 서비스로 변환해 비교"}
            />
          </div>
          <audio controls preload="metadata" src={`/api/notes/${selected.noteId}/audio`} className="h-10 w-full" />
          {latest ? (
            <>
              <div className="grid gap-3 md:grid-cols-2">
                <Result service="rtzr" row={latest} />
                <Result service="openai" row={latest} />
              </div>
              <VerdictButtons row={latest} />
              {latest.noteBody && (
                <details className="text-sm">
                  <summary className="cursor-pointer text-muted-foreground select-none">
                    기록에 저장된 텍스트 보기 (직접 고친 내용이 있으면 정답에 가깝습니다)
                  </summary>
                  <p className="mt-2 rounded-md bg-[#f7f7f5] px-3 py-2 leading-relaxed whitespace-pre-wrap">
                    {latest.noteBody}
                  </p>
                </details>
              )}
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              아직 비교하지 않았습니다. 두 서비스로 변환하는 데 1~3분 걸릴 수 있어요. 기록 내용은 바뀌지 않습니다.
            </p>
          )}
        </section>
      )}

      {all.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-muted-foreground">비교 기록</h2>
          <ul className="divide-y divide-border rounded-md border border-border text-sm">
            {all.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center gap-2 px-3 py-2">
                <Link href={`/settings/compare?note=${c.noteId}`} className="font-medium hover:underline">
                  {c.personName} · {formatMetOn(c.metOn)}
                </Link>
                <span className="ml-auto text-xs text-muted-foreground">
                  {c.verdict ? VERDICT_LABELS[c.verdict] : "판정 전"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export default function ComparePage({ searchParams }: PageProps<"/settings/compare">) {
  return (
    <>
      <Topbar crumbs={[{ label: "설정", href: "/settings" }, { label: "음성 변환 비교" }]} />
      <PageBody>
        <div className="mb-8">
          <div className="mb-2 text-[56px] leading-none">⚖️</div>
          <h1 className="text-[40px] leading-tight font-bold">음성 변환 비교</h1>
          <p className="mt-1 text-muted-foreground">
            같은 녹음을 리턴제로와 OpenAI로 변환해 나란히 봅니다. 비교해도 기록 내용은 바뀌지 않습니다.
          </p>
        </div>
        <Suspense fallback={<p className="text-sm text-muted-foreground">불러오는 중…</p>}>
          <Compare searchParams={searchParams} />
        </Suspense>
      </PageBody>
    </>
  );
}
