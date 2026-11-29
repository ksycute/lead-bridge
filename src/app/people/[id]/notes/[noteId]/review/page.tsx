import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import {
  applyReviewAction,
  deleteNoteAction,
  reanalyzeNoteAction,
  retranscribeNoteAction,
  skipReviewAction,
} from "@/app/actions";
import { RetranscribeButton } from "@/components/RetranscribeButton";
import { ConfirmDeleteButton } from "@/components/ConfirmDeleteButton";
import { ReanalyzeForm } from "@/components/ReanalyzeForm";
import { ReviewForm } from "@/components/ReviewForm";
import { PageBody, Topbar } from "@/components/Topbar";
import { buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { formatMetOn } from "@/lib/notes";
import { parseId } from "@/lib/people";
import { fetchNoteForReview } from "@/lib/queries";

async function Review({ params }: { params: Promise<{ id: string; noteId: string }> }) {
  const raw = await params;
  const personId = parseId(raw.id);
  const noteId = parseId(raw.noteId);
  const found =
    personId === null || noteId === null ? undefined : await fetchNoteForReview(personId, noteId);
  if (!found) notFound();
  const { person, note } = found;
  const personHref = `/people/${person.id}`;
  const closed = note.analysisStatus === "applied" || note.analysisStatus === "skipped";

  return (
    <>
      <Topbar
        crumbs={[
          { label: "사람", href: "/" },
          { label: person.name, href: personHref },
          { label: "기록 검토" },
        ]}
        actions={
          <ConfirmDeleteButton
            label="기록 삭제"
            confirmMessage={`${formatMetOn(note.metOn)} 기록을 삭제할까요? 되돌릴 수 없습니다.`}
            action={deleteNoteAction.bind(null, person.id, note.id)}
          />
        }
      />
      <PageBody>
        <div className="mb-8">
          <div className="mb-2 text-[56px] leading-none">🪄</div>
          <h1 className="text-[40px] leading-tight font-bold">기록 검토</h1>
          <p className="mt-1 text-muted-foreground">
            {person.name} · {formatMetOn(note.metOn)}
          </p>
        </div>

        {closed ? (
          <div className="space-y-4">
            <p className="flex items-center gap-2 rounded-md bg-[#f7f7f5] px-3 py-2.5 text-sm">
              <CheckCircle2 className="size-4 text-[#0f7b6c]" />
              {note.analysisStatus === "applied"
                ? "이미 검토해서 프로필에 반영한 기록입니다."
                : "반영하지 않고 넘어간 기록입니다."}
            </p>
            {note.summary && <p className="text-[15px] leading-relaxed">{note.summary}</p>}
            <p className="text-[15px] leading-relaxed whitespace-pre-wrap text-muted-foreground">{note.body}</p>
            <Link href={personHref} className={buttonVariants({ variant: "outline" })}>
              {person.name} 페이지로
            </Link>
          </div>
        ) : (
          <div className="space-y-8">
            <section className="space-y-2">
              <h2 className="text-xl font-semibold">{note.audioFile ? "녹음과 변환된 텍스트" : "메모"}</h2>
              {note.audioFile && (
                <audio
                  controls
                  preload="metadata"
                  src={`/api/notes/${note.id}/audio`}
                  aria-label="원본 녹음"
                  className="h-10 w-full"
                />
              )}
              {note.audioFile && note.transcriptionStatus !== "done" && (
                <div className="flex items-start gap-2 rounded-md bg-[#fdebec] px-3 py-2.5 text-sm text-[#5d1715]">
                  <AlertCircle className="mt-0.5 size-4 shrink-0" />
                  <div className="flex-1">
                    <p className="font-medium">
                      {note.transcriptionStatus === "failed"
                        ? "음성을 텍스트로 바꾸지 못했습니다. 녹음은 저장되어 있습니다."
                        : "아직 텍스트로 바꾸지 않은 녹음입니다."}
                    </p>
                    {note.transcriptionError && <p className="mt-0.5">{note.transcriptionError}</p>}
                    <p className="mt-1 text-xs">
                      다시 변환하거나, 아래 칸에 내용을 직접 적고 &quot;다시 분석&quot;을 눌러도 됩니다.
                    </p>
                  </div>
                  <RetranscribeButton action={retranscribeNoteAction.bind(null, person.id, note.id)} />
                </div>
              )}
              <ReanalyzeForm
                action={reanalyzeNoteAction.bind(null, person.id, note.id)}
                body={note.body}
              />
            </section>

            <Separator />

            <section className="space-y-5">
              <h2 className="text-xl font-semibold">AI 제안</h2>
              {note.analysisStatus === "ready" && note.proposal ? (
                <ReviewForm
                  person={person}
                  proposal={note.proposal}
                  applyAction={applyReviewAction.bind(null, person.id, note.id)}
                  skipAction={skipReviewAction.bind(null, person.id, note.id)}
                />
              ) : note.analysisStatus === "failed" ? (
                <div className="flex items-start gap-2 rounded-md bg-[#fdebec] px-3 py-2.5 text-sm text-[#5d1715]">
                  <AlertCircle className="mt-0.5 size-4 shrink-0" />
                  <div>
                    <p className="font-medium">AI 분석에 실패했습니다. 기록은 저장되어 있습니다.</p>
                    <p className="mt-0.5">{note.analysisError}</p>
                    <p className="mt-1 text-xs">위의 &quot;다시 분석&quot;을 눌러 다시 시도할 수 있습니다.</p>
                  </div>
                </div>
              ) : note.audioFile && note.transcriptionStatus !== "done" ? (
                <p className="text-sm text-muted-foreground">
                  음성이 텍스트로 바뀌면 AI 제안이 나옵니다.
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">
                  아직 분석하지 않았습니다. 위의 &quot;다시 분석&quot;을 눌러 주세요.
                </p>
              )}
            </section>
          </div>
        )}
      </PageBody>
    </>
  );
}

export default function ReviewPage({ params }: PageProps<"/people/[id]/notes/[noteId]/review">) {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-muted-foreground">불러오는 중…</p>}>
      <Review params={params} />
    </Suspense>
  );
}
