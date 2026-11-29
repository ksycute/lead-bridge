import { Suspense } from "react";
import { LayoutGrid, ListChecks, Plus, Search, Settings, Users } from "lucide-react";
import { fetchPeople } from "@/lib/queries";
import { PersonAvatar } from "./PersonAvatar";
import { SidebarLink, SidebarLinkView } from "./SidebarLink";

async function SidebarPeople() {
  const people = await fetchPeople();
  if (people.length === 0) {
    return <p className="px-3 py-1 text-xs text-muted-foreground">아직 아무도 없어요</p>;
  }
  return (
    <ul className="space-y-px">
      {people.map((person) => (
        <li key={person.id}>
          <SidebarLink href={`/people/${person.id}`}>
            <PersonAvatar name={person.name} />
            <span className="truncate">{person.name}</span>
          </SidebarLink>
        </li>
      ))}
    </ul>
  );
}

const NAV = [
  { href: "/", label: "사람", icon: Users, exact: true },
  { href: "/groups", label: "그룹", icon: LayoutGrid, exact: false },
  { href: "/follow-ups", label: "할 일", icon: ListChecks, exact: false },
  { href: "/people/new", label: "새 사람", icon: Plus, exact: true },
];

export function Sidebar() {
  return (
    <aside className="flex h-screen w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sm text-sidebar-foreground">
      <div className="flex h-11 items-center gap-2 px-3">
        <span className="inline-flex size-5 items-center justify-center rounded-[4px] bg-foreground text-[11px] font-bold text-background">
          L
        </span>
        <span className="font-semibold text-sidebar-accent-foreground">Lead Bridge</span>
      </div>

      <form action="/search" method="get" role="search" className="px-1.5 pb-1">
        <label className="flex h-[30px] items-center gap-2 rounded-md px-2 text-muted-foreground focus-within:bg-background focus-within:shadow-[0_0_0_1px_rgb(35_131_226/0.57)] hover:bg-sidebar-accent">
          <Search className="size-4 shrink-0" />
          <input
            type="search"
            name="q"
            placeholder="검색"
            aria-label="사람·회사·태그·기록 검색"
            className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
          />
        </label>
      </form>

      <nav className="space-y-px px-1.5 py-1">
        {NAV.map(({ href, label, icon: Icon, exact }) => (
          <Suspense
            key={href}
            fallback={
              <SidebarLinkView href={href}>
                <Icon className="size-4" />
                {label}
              </SidebarLinkView>
            }
          >
            <SidebarLink href={href} exact={exact}>
              <Icon className="size-4" />
              {label}
            </SidebarLink>
          </Suspense>
        ))}
      </nav>

      <div className="mt-3 flex-1 overflow-y-auto px-1.5 pb-4">
        <p className="px-2 pb-1 text-xs font-medium text-muted-foreground">사람</p>
        <Suspense fallback={<p className="px-3 py-1 text-xs text-muted-foreground">불러오는 중…</p>}>
          <SidebarPeople />
        </Suspense>
      </div>

      <div className="border-t border-sidebar-border px-1.5 py-1.5">
        <Suspense
          fallback={
            <SidebarLinkView href="/settings">
              <Settings className="size-4" />
              설정
            </SidebarLinkView>
          }
        >
          <SidebarLink href="/settings">
            <Settings className="size-4" />
            설정
          </SidebarLink>
        </Suspense>
      </div>
    </aside>
  );
}
