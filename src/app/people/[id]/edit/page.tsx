import { notFound } from "next/navigation";
import { Suspense } from "react";
import { updatePersonAction } from "@/app/actions";
import { PersonForm } from "@/components/PersonForm";
import { parseId } from "@/lib/people";
import { fetchPerson } from "@/lib/queries";

async function EditPerson({ params }: { params: Promise<{ id: string }> }) {
  const id = parseId((await params).id);
  const person = id === null ? undefined : await fetchPerson(id);
  if (!person) notFound();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{person.name} 수정</h1>
      <PersonForm
        action={updatePersonAction.bind(null, person.id)}
        person={person}
        submitLabel="저장"
        cancelHref={`/people/${person.id}`}
      />
    </div>
  );
}

export default function EditPersonPage({ params }: PageProps<"/people/[id]/edit">) {
  return (
    <Suspense fallback={<p className="text-slate-500">불러오는 중…</p>}>
      <EditPerson params={params} />
    </Suspense>
  );
}
