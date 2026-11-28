import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { deleteNoteAction, updateNoteAction } from "@/app/actions";
import { ConfirmDeleteButton } from "@/components/ConfirmDeleteButton";
import { NoteEditForm } from "@/components/NoteEditForm";
import { PageBody, Topbar } from "@/components/Topbar";
import { formatMetOn } from "@/lib/notes";
import { parseId } from "@/lib/people";
import { fetchNoteForReview } from "@/lib/queries";

async function EditNote({ params }: { params: Promise<{ id: string; noteId: string }> }) {
  const raw = await params;
  const personId = parseId(raw.id);
  const noteId = parseId(raw.noteId);
  const found =
    personId === null || noteId === null ? undefined : await fetchNoteForReview(personId, noteId);
  if (!found) notFound();
  const { person, note } = found;
  // Notes still under review are edited on the review page.
  if (note.analysisStatus !== "applied" && note.analysisStatus !== "skipped") {
    redirect(`/people/${person.id}/notes/${note.id}/review`);
  }
  const personHref = `/people/${person.id}`;

  return (
    <>
      <Topbar
        crumbs={[
          { label: "사람", href: "/" },
          { label: person.name, href: personHref },
          { label: "기록 수정" },
        ]}
        actions={
          <ConfirmDeleteButton
            label="기록 삭제"
            confirmMessage={`${formatMetOn(note.metOn)} 기록을 삭제할까요? 되돌릴 수 없습니다. (프로필 값과 할 일은 그대로 남습니다)`}
            action={deleteNoteAction.bind(null, person.id, note.id)}
          />
        }
      />
      <PageBody>
        <div className="mb-8">
          <div className="mb-2 text-[56px] leading-none">📝</div>
          <h1 className="text-[40px] leading-tight font-bold">기록 수정</h1>
          <p className="mt-1 text-muted-foreground">
            {person.name} · {formatMetOn(note.metOn)}
          </p>
        </div>
        <NoteEditForm
          action={updateNoteAction.bind(null, person.id, note.id)}
          note={note}
          cancelHref={personHref}
        />
      </PageBody>
    </>
  );
}

export default function EditNotePage({ params }: PageProps<"/people/[id]/notes/[noteId]/edit">) {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-muted-foreground">불러오는 중…</p>}>
      <EditNote params={params} />
    </Suspense>
  );
}
