import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Handshake, Pencil, Tag } from "lucide-react";
import { createNoteAction, deletePersonAction } from "@/app/actions";
import { DeletePersonButton } from "@/components/DeletePersonButton";
import { NoteForm } from "@/components/NoteForm";
import { NoteTimeline } from "@/components/NoteTimeline";
import { PersonAvatar } from "@/components/PersonAvatar";
import { PropertyRow } from "@/components/PropertyRow";
import { RelationshipBadges, TagList } from "@/components/RelationshipBadges";
import { PageBody, Topbar } from "@/components/Topbar";
import { buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { todayInSeoul } from "@/lib/notes";
import { parseId } from "@/lib/people";
import { PERSON_TEXT_FIELDS } from "@/lib/person-fields";
import { fetchNotes, fetchPerson } from "@/lib/queries";

const Empty = () => <span className="px-1.5 text-sm text-muted-foreground/60">비어 있음</span>;

async function PersonDetail({ params }: { params: Promise<{ id: string }> }) {
  const id = parseId((await params).id);
  const person = id === null ? undefined : await fetchPerson(id);
  if (!person) notFound();
  const notes = await fetchNotes(person.id);

  return (
    <>
      <Topbar
        crumbs={[{ label: "사람", href: "/" }, { label: person.name }]}
        actions={
          <>
            <Link
              href={`/people/${person.id}/edit`}
              className={buttonVariants({ variant: "ghost", size: "sm" })}
            >
              <Pencil />
              수정
            </Link>
            <DeletePersonButton
              name={person.name}
              deleteAction={deletePersonAction.bind(null, person.id)}
            />
          </>
        }
      />
      <PageBody>
        <PersonAvatar name={person.name} size="lg" className="mb-4" />
        <h1 className="mb-6 text-[40px] leading-tight font-bold break-words">{person.name}</h1>

        <div className="space-y-px">
          <PropertyRow icon={Handshake} label="관계 유형">
            {person.relationshipTypes.length > 0 ? (
              <div className="flex flex-wrap gap-1 px-1.5">
                <RelationshipBadges types={person.relationshipTypes} />
              </div>
            ) : (
              <Empty />
            )}
          </PropertyRow>
          {PERSON_TEXT_FIELDS.map(({ name, label, icon }) => (
            <PropertyRow key={name} icon={icon} label={label}>
              {person[name] ? (
                <span className="px-1.5 text-sm break-all">{person[name]}</span>
              ) : (
                <Empty />
              )}
            </PropertyRow>
          ))}
          <PropertyRow icon={Tag} label="태그">
            {person.tags.length > 0 ? (
              <div className="flex flex-wrap gap-1 px-1.5">
                <TagList tags={person.tags} />
              </div>
            ) : (
              <span className="px-1.5 text-sm text-muted-foreground/60">태그가 없습니다.</span>
            )}
          </PropertyRow>
        </div>

        <Separator className="my-6" />

        <section aria-labelledby="notes-heading" className="space-y-6">
          <h2 id="notes-heading" className="text-xl font-semibold">
            기록
          </h2>
          <NoteForm action={createNoteAction.bind(null, person.id)} today={todayInSeoul()} />
          <NoteTimeline notes={notes} personId={person.id} />
        </section>
      </PageBody>
    </>
  );
}

export default function PersonPage({ params }: PageProps<"/people/[id]">) {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-muted-foreground">불러오는 중…</p>}>
      <PersonDetail params={params} />
    </Suspense>
  );
}
