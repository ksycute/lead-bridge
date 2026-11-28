import Link from "next/link";
import { Suspense } from "react";
import { Briefcase, Building2, Handshake, Plus, Tag, Type } from "lucide-react";
import { PersonAvatar } from "@/components/PersonAvatar";
import { RelationshipBadges, TagList } from "@/components/RelationshipBadges";
import { PageBody, Topbar } from "@/components/Topbar";
import { buttonVariants } from "@/components/ui/button";
import { fetchPeople } from "@/lib/queries";
import { cn } from "@/lib/utils";

const COLUMNS = [
  { label: "이름", icon: Type, className: "w-[28%]" },
  { label: "회사", icon: Building2, className: "w-[18%]" },
  { label: "직함", icon: Briefcase, className: "w-[14%]" },
  { label: "관계 유형", icon: Handshake, className: "w-[18%]" },
  { label: "태그", icon: Tag, className: "" },
];

async function PeopleTable() {
  const people = await fetchPeople();

  if (people.length === 0) {
    return (
      <div className="border-t border-border py-12 text-center text-sm text-muted-foreground">
        <p>아직 등록된 사람이 없습니다.</p>
        <Link
          href="/people/new"
          className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "mt-2 text-muted-foreground")}
        >
          <Plus />첫 번째 사람 추가하기
        </Link>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full table-fixed border-collapse text-sm">
        <thead>
          <tr className="border-y border-border text-left text-muted-foreground">
            {COLUMNS.map(({ label, icon: Icon, className }) => (
              <th
                key={label}
                className={cn("h-[33px] border-r border-border px-2 font-normal last:border-r-0", className)}
              >
                <span className="flex items-center gap-1.5">
                  <Icon className="size-3.5" />
                  {label}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {people.map((person) => (
            <tr key={person.id} className="group border-b border-border hover:bg-[#f9f9f8]">
              <td className="border-r border-border px-2 py-1.5">
                <Link
                  href={`/people/${person.id}`}
                  className="flex items-center gap-2 font-medium"
                >
                  <PersonAvatar name={person.name} />
                  <span className="truncate underline decoration-border underline-offset-4 group-hover:decoration-foreground/40">
                    {person.name}
                  </span>
                </Link>
              </td>
              <td className="truncate border-r border-border px-2 py-1.5">{person.company}</td>
              <td className="truncate border-r border-border px-2 py-1.5">{person.title}</td>
              <td className="border-r border-border px-2 py-1.5">
                <div className="flex flex-wrap gap-1">
                  <RelationshipBadges types={person.relationshipTypes} />
                </div>
              </td>
              <td className="px-2 py-1.5">
                <div className="flex flex-wrap gap-1">
                  <TagList tags={person.tags} />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <Link
        href="/people/new"
        className="flex h-[33px] items-center gap-1.5 border-b border-border px-2 text-sm text-muted-foreground hover:bg-[#f9f9f8]"
      >
        <Plus className="size-3.5" />새로 만들기
      </Link>
      <p className="px-2 pt-2 text-xs text-muted-foreground">총 {people.length}명</p>
    </div>
  );
}

export default function Home() {
  return (
    <>
      <Topbar crumbs={[{ label: "사람" }]} />
      <PageBody>
        <div className="mb-8">
          <div className="mb-2 text-[56px] leading-none">👥</div>
          <h1 className="text-[40px] leading-tight font-bold">사람</h1>
          <p className="mt-1 text-muted-foreground">만난 사람들을 기록하고, 다음 만남을 준비합니다.</p>
        </div>
        <Suspense fallback={<p className="text-sm text-muted-foreground">불러오는 중…</p>}>
          <PeopleTable />
        </Suspense>
      </PageBody>
    </>
  );
}
