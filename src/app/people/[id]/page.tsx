import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Handshake, IdCard, Pencil, Tag } from "lucide-react";
import {
  addFollowUpAction,
  createNoteAction,
  deletePersonAction,
  prepareBriefingAction,
  refreshSummaryAction,
  uploadAudioNoteAction,
} from "@/app/actions";
import { AddFollowUpForm } from "@/components/AddFollowUpForm";
import { BriefingButton } from "@/components/BriefingButton";
import { ConfirmDeleteButton } from "@/components/ConfirmDeleteButton";
import { FollowUpList } from "@/components/FollowUpList";
import { NoteComposer } from "@/components/NoteComposer";
import { NoteTimeline } from "@/components/NoteTimeline";
import { PersonAvatar } from "@/components/PersonAvatar";
import { ProfileSummary } from "@/components/ProfileSummary";
import { PropertyRow } from "@/components/PropertyRow";
import { RelationshipBadges, TagList } from "@/components/RelationshipBadges";
import { PageBody, Topbar } from "@/components/Topbar";
import { buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { todayInSeoul } from "@/lib/notes";
import { parseId } from "@/lib/people";
import { PERSON_TEXT_FIELDS } from "@/lib/person-fields";
import { fetchFollowUps, fetchNotes, fetchPerson } from "@/lib/queries";

const Empty = () => <span className="px-1.5 text-sm text-muted-foreground/60">비어 있음</span>;

async function PersonDetail({ params }: { params: Promise<{ id: string }> }) {
  const id = parseId((await params).id);
  const person = id === null ? undefined : await fetchPerson(id);
  if (!person) notFound();
  const notes = await fetchNotes(person.id);
  const followUps = await fetchFollowUps(person.id);
  const openFollowUps = followUps.filter((f) => !f.done);
  const doneFollowUps = followUps.filter((f) => f.done);

  return (
    <>
      <Topbar
        crumbs={[{ label: "사람", href: "/" }, { label: person.name }]}
        actions={
          <>
            <BriefingButton action={prepareBriefingAction.bind(null, person.id)} label="미팅 준비" />
            <Link
              href={`/people/${person.id}/edit`}
              className={buttonVariants({ variant: "ghost", size: "sm" })}
            >
              <Pencil />
              수정
            </Link>
            <ConfirmDeleteButton
              confirmMessage={`${person.name}님을 삭제할까요? 기록과 할 일도 함께 삭제되며 되돌릴 수 없습니다.`}
              action={deletePersonAction.bind(null, person.id)}
            />
          </>
        }
      />
      <PageBody>
        <PersonAvatar name={person.name} size="lg" className="mb-4" />
        <h1 className="mb-6 text-[40px] leading-tight font-bold break-words">{person.name}</h1>
        <ProfileSummary
          person={person}
          hasNotes={notes.length > 0}
          refreshAction={refreshSummaryAction.bind(null, person.id)}
        />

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
          {(person.cardImage || person.cardDetails) && (
            <PropertyRow icon={IdCard} label="명함">
              <div className="space-y-2 px-1.5 py-1.5">
                {person.cardImage && (
                  <a href={`/api/cards/${person.cardImage}`} target="_blank" rel="noreferrer" className="block w-fit">
                    {/* eslint-disable-next-line @next/next/no-img-element -- served from the local data folder */}
                    <img
                      src={`/api/cards/${person.cardImage}`}
                      alt={`${person.name} 명함`}
                      className="max-h-40 rounded-md border border-border object-contain hover:opacity-90"
                    />
                  </a>
                )}
                {person.cardDetails && (
                  <p className="text-sm whitespace-pre-wrap text-muted-foreground">{person.cardDetails}</p>
                )}
              </div>
            </PropertyRow>
          )}
        </div>

        <Separator className="my-6" />

        <section aria-labelledby="follow-ups-heading" className="space-y-2">
          <h2 id="follow-ups-heading" className="text-xl font-semibold">
            할 일
            {openFollowUps.length > 0 && (
              <span className="ml-2 text-base font-normal text-muted-foreground">
                {openFollowUps.length}
              </span>
            )}
          </h2>
          {openFollowUps.length === 0 && (
            <p className="px-1 text-sm text-muted-foreground">남은 할 일이 없습니다.</p>
          )}
          <FollowUpList followUps={openFollowUps} />
          <AddFollowUpForm action={addFollowUpAction.bind(null, person.id)} />
          {doneFollowUps.length > 0 && (
            <details className="px-1 pt-1">
              <summary className="cursor-pointer text-sm text-muted-foreground select-none">
                완료한 할 일 {doneFollowUps.length}개
              </summary>
              <div className="mt-1">
                <FollowUpList followUps={doneFollowUps} />
              </div>
            </details>
          )}
        </section>

        <Separator className="my-6" />

        <section aria-labelledby="notes-heading" className="space-y-6">
          <h2 id="notes-heading" className="text-xl font-semibold">
            기록
          </h2>
          <NoteComposer
            textAction={createNoteAction.bind(null, person.id)}
            audioAction={uploadAudioNoteAction.bind(null, person.id)}
            today={todayInSeoul()}
          />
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
