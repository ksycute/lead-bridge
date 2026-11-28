import Link from "next/link";
import { Suspense } from "react";
import { RelationshipBadges, TagList } from "@/components/RelationshipBadges";
import { fetchPeople } from "@/lib/queries";

async function PeopleList() {
  const people = await fetchPeople();

  if (people.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-slate-300 bg-white p-10 text-center text-slate-600">
        <p>아직 등록된 사람이 없습니다.</p>
        <Link href="/people/new" className="mt-3 inline-block text-indigo-600 hover:underline">
          첫 번째 사람 추가하기
        </Link>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
      {people.map((person) => (
        <li key={person.id}>
          <Link
            href={`/people/${person.id}`}
            className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-4 hover:bg-slate-50"
          >
            <span className="font-semibold">{person.name}</span>
            {(person.company || person.title) && (
              <span className="text-sm text-slate-600">
                {[person.company, person.title].filter(Boolean).join(" · ")}
              </span>
            )}
            <span className="flex flex-wrap gap-1">
              <RelationshipBadges types={person.relationshipTypes} />
              <TagList tags={person.tags} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function Home() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">사람</h1>
      <Suspense fallback={<p className="text-slate-500">불러오는 중…</p>}>
        <PeopleList />
      </Suspense>
    </div>
  );
}
