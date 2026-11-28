import { notFound } from "next/navigation";
import { Suspense } from "react";
import { updatePersonAction } from "@/app/actions";
import { PersonForm } from "@/components/PersonForm";
import { PageBody, Topbar } from "@/components/Topbar";
import { parseId } from "@/lib/people";
import { fetchPerson } from "@/lib/queries";

async function EditPerson({ params }: { params: Promise<{ id: string }> }) {
  const id = parseId((await params).id);
  const person = id === null ? undefined : await fetchPerson(id);
  if (!person) notFound();

  return (
    <>
      <Topbar
        crumbs={[
          { label: "사람", href: "/" },
          { label: person.name, href: `/people/${person.id}` },
          { label: "수정" },
        ]}
      />
      <PageBody>
        <PersonForm
          action={updatePersonAction.bind(null, person.id)}
          person={person}
          submitLabel="저장"
          cancelHref={`/people/${person.id}`}
        />
      </PageBody>
    </>
  );
}

export default function EditPersonPage({ params }: PageProps<"/people/[id]/edit">) {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-muted-foreground">불러오는 중…</p>}>
      <EditPerson params={params} />
    </Suspense>
  );
}
