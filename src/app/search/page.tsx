import Link from "next/link";
import { Suspense } from "react";
import { FileText, Search } from "lucide-react";
import { PersonAvatar } from "@/components/PersonAvatar";
import { RelationshipBadges } from "@/components/RelationshipBadges";
import { PageBody, Topbar } from "@/components/Topbar";
import { formatMetOn } from "@/lib/notes";
import { fetchSearch } from "@/lib/queries";
import { cleanQuery, MAX_QUERY_LENGTH, type Snippet } from "@/lib/search";

function Highlight({ snippet }: { snippet: Snippet }) {
  return (
    <span className="break-words">
      {snippet.before}
      <mark className="rounded-[2px] bg-[#fdecc8] px-0.5 text-inherit">{snippet.match}</mark>
      {snippet.after}
    </span>
  );
}

async function Results({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const raw = (await searchParams).q;
  const q = cleanQuery(Array.isArray(raw) ? raw[0] : raw);

  return (
    <>
      <form action="/search" method="get" role="search" className="mb-8">
        <label className="flex h-10 items-center gap-2 rounded-md border border-border px-3 focus-within:shadow-[0_0_0_1px_rgb(35_131_226/0.57),0_0_0_3px_rgb(35_131_226/0.2)]">
          <Search className="size-4 text-muted-foreground" />
          <input
            type="search"
            name="q"
            defaultValue={q ?? ""}
            maxLength={MAX_QUERY_LENGTH}
            placeholder="이름, 회사, 태그, 기록 내용으로 검색"
            aria-label="검색어"
            className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted-foreground"
          />
        </label>
      </form>
      {q ? <SearchResults q={q} /> : <p className="text-sm text-muted-foreground">검색어를 입력해 주세요.</p>}
    </>
  );
}

async function SearchResults({ q }: { q: string }) {
  const results = await fetchSearch(q);
  if (results.length === 0) {
    return (
      <p className="border-t border-border py-12 text-center text-sm text-muted-foreground">
        &quot;{q}&quot;와 일치하는 사람이나 기록이 없습니다.
      </p>
    );
  }
  return (
    <div className="space-y-2">
      <p className="text-sm text-muted-foreground">
        &quot;{q}&quot; 검색 결과 · 사람 {results.length}명
      </p>
      <ul className="divide-y divide-border rounded-md border border-border">
        {results.map(({ person, matches }) => (
          <li key={person.id} className="px-4 py-3">
            <Link href={`/people/${person.id}`} className="group flex flex-wrap items-center gap-2">
              <PersonAvatar name={person.name} size="md" />
              <span className="font-semibold group-hover:underline">{person.name}</span>
              {(person.company || person.title) && (
                <span className="text-sm text-muted-foreground">
                  {[person.company, person.title].filter(Boolean).join(" · ")}
                </span>
              )}
              <span className="flex flex-wrap gap-1">
                <RelationshipBadges types={person.relationshipTypes} />
              </span>
            </Link>
            <ul className="mt-2 space-y-1 pl-8 text-sm">
              {matches.map((m, i) =>
                m.kind === "field" ? (
                  <li key={i} className="flex gap-2">
                    <span className="w-16 shrink-0 text-muted-foreground">{m.label}</span>
                    <Highlight snippet={m.snippet} />
                  </li>
                ) : (
                  <li key={i}>
                    <Link href={`/people/${person.id}#note-${m.noteId}`} className="flex gap-2 rounded hover:bg-accent">
                      <span className="flex w-16 shrink-0 items-center gap-1 text-muted-foreground">
                        <FileText className="size-3.5" />
                        기록
                      </span>
                      <span>
                        <span className="mr-1.5 text-xs text-muted-foreground">{formatMetOn(m.metOn)}</span>
                        <Highlight snippet={m.snippet} />
                      </span>
                    </Link>
                  </li>
                ),
              )}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <>
      <Topbar crumbs={[{ label: "검색" }]} />
      <PageBody>
        <div className="mb-6">
          <div className="mb-2 text-[56px] leading-none">🔎</div>
          <h1 className="text-[40px] leading-tight font-bold">검색</h1>
        </div>
        <Suspense fallback={<p className="text-sm text-muted-foreground">검색 중…</p>}>
          <Results searchParams={searchParams} />
        </Suspense>
      </PageBody>
    </>
  );
}
