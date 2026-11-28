import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { deletePersonAction } from "@/app/actions";
import { DeletePersonButton } from "@/components/DeletePersonButton";
import { RelationshipBadges, TagList } from "@/components/RelationshipBadges";
import { parseId } from "@/lib/people";
import { fetchPerson } from "@/lib/queries";

async function PersonDetail({ params }: { params: Promise<{ id: string }> }) {
  const id = parseId((await params).id);
  const person = id === null ? undefined : await fetchPerson(id);
  if (!person) notFound();

  const fields: [string, string | null][] = [
    ["회사", person.company],
    ["직함", person.title],
    ["전화", person.phone],
    ["이메일", person.email],
    ["처음 만난 곳", person.firstMetPlace],
    ["처음 만난 날", person.firstMetDate],
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{person.name}</h1>
        <RelationshipBadges types={person.relationshipTypes} />
        <div className="ml-auto flex gap-2">
          <Link
            href={`/people/${person.id}/edit`}
            className="rounded-md px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-100"
          >
            수정
          </Link>
          <DeletePersonButton
            name={person.name}
            deleteAction={deletePersonAction.bind(null, person.id)}
          />
        </div>
      </div>

      <dl className="grid gap-x-6 gap-y-3 rounded-lg border border-slate-200 bg-white p-5 sm:grid-cols-2">
        {fields.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs text-slate-500">{label}</dt>
            <dd className={value ? "" : "text-slate-400"}>{value ?? "—"}</dd>
          </div>
        ))}
      </dl>

      <section>
        <h2 className="mb-2 text-sm font-medium text-slate-700">태그</h2>
        {person.tags.length > 0 ? (
          <div className="flex flex-wrap gap-1">
            <TagList tags={person.tags} />
          </div>
        ) : (
          <p className="text-sm text-slate-400">태그가 없습니다.</p>
        )}
      </section>
    </div>
  );
}

export default function PersonPage({ params }: PageProps<"/people/[id]">) {
  return (
    <Suspense fallback={<p className="text-slate-500">불러오는 중…</p>}>
      <PersonDetail params={params} />
    </Suspense>
  );
}
