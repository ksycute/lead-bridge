import type { Note } from "@/db/schema";
import { formatMetOn } from "@/lib/notes";

/** Notes newest first, each as a dated block on a vertical line. */
export function NoteTimeline({ notes }: { notes: Note[] }) {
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
        <li key={note.id} className="relative pb-8 pl-6 last:pb-2">
          <span className="absolute top-[7px] -left-[4.5px] size-2 rounded-full bg-[#c7c6c4]" />
          <time dateTime={note.metOn} className="text-sm font-semibold">
            {formatMetOn(note.metOn)}
          </time>
          <p className="mt-1.5 text-[15px] leading-relaxed break-words whitespace-pre-wrap">
            {note.body}
          </p>
        </li>
      ))}
    </ol>
  );
}
