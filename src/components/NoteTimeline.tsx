import Link from "next/link";
import { AlertCircle, Pencil, Sparkles } from "lucide-react";
import type { Note } from "@/db/schema";
import { formatMetOn } from "@/lib/notes";

function ReviewBadge({ note, personId }: { note: Note; personId: number }) {
  const href = `/people/${personId}/notes/${note.id}/review`;
  if (note.analysisStatus === "ready") {
    return (
      <Link
        href={href}
        className="inline-flex h-5 items-center gap-1 rounded-[3px] bg-[#d3e5ef] px-1.5 text-xs text-[#183347] hover:opacity-80"
      >
        <Sparkles className="size-3" />
        검토 필요
      </Link>
    );
  }
  if (note.analysisStatus === "failed" || note.analysisStatus === "pending") {
    return (
      <Link
        href={href}
        className="inline-flex h-5 items-center gap-1 rounded-[3px] bg-[#ffe2dd] px-1.5 text-xs text-[#5d1715] hover:opacity-80"
      >
        <AlertCircle className="size-3" />
        {note.transcriptionStatus === "failed"
          ? "변환 실패 · 다시 시도"
          : note.analysisStatus === "failed"
            ? "분석 실패 · 다시 시도"
            : "분석 대기"}
      </Link>
    );
  }
  return null;
}

/** Notes newest first, each as a dated block on a vertical line. */
export function NoteTimeline({ notes, personId }: { notes: Note[]; personId: number }) {
  if (notes.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-muted-foreground">
        아직 기록이 없습니다. 첫 만남을 기록해 보세요.
      </p>
    );
  }

  return (
    <ol className="relative ml-1.5 border-l border-border">
      {notes.map((note) => (
        <li key={note.id} id={`note-${note.id}`} className="group relative scroll-mt-16 pb-8 pl-6 last:pb-2 target:rounded-md target:bg-[#fbf3db]">
          <span className="absolute top-[7px] -left-[4.5px] size-2 rounded-full bg-[#c7c6c4]" />
          <div className="flex flex-wrap items-center gap-2">
            <time dateTime={note.metOn} className="text-sm font-semibold">
              {formatMetOn(note.metOn)}
            </time>
            <ReviewBadge note={note} personId={personId} />
            {(note.analysisStatus === "applied" || note.analysisStatus === "skipped") && (
              <Link
                href={`/people/${personId}/notes/${note.id}/edit`}
                aria-label={`${formatMetOn(note.metOn)} 기록 수정`}
                className="ml-auto inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs text-muted-foreground opacity-0 group-hover:opacity-100 hover:bg-accent focus-visible:opacity-100"
              >
                <Pencil className="size-3" />
                수정
              </Link>
            )}
          </div>
          {note.audioFile && (
            <audio
              controls
              preload="none"
              src={`/api/notes/${note.id}/audio`}
              aria-label={`${formatMetOn(note.metOn)} 녹음`}
              className="mt-2 h-9 w-full max-w-md"
            />
          )}
          {note.summary && (
            <p className="mt-2 rounded-md bg-[#f7f7f5] px-3 py-2 text-[15px] leading-relaxed">
              <Sparkles className="mr-1.5 inline size-3.5 -translate-y-px text-muted-foreground" />
              {note.summary}
            </p>
          )}
          <p
            className={
              note.summary
                ? "mt-2 text-sm leading-relaxed break-words whitespace-pre-wrap text-muted-foreground"
                : "mt-1.5 text-[15px] leading-relaxed break-words whitespace-pre-wrap"
            }
          >
            {note.body || (note.audioFile ? "(아직 텍스트로 변환되지 않은 녹음)" : "")}
          </p>
        </li>
      ))}
    </ol>
  );
}
