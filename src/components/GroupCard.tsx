import Link from "next/link";
import { Pill } from "@/components/RelationshipBadges";
import { PersonAvatar } from "@/components/PersonAvatar";
import type { Group } from "@/lib/groups";

const PREVIEW = 5;

/** Notion gallery-style card: group name, member count and a few members. */
export function GroupCard({ group, href }: { group: Group; href: string }) {
  const shown = group.members.slice(0, PREVIEW);
  const more = group.members.length - shown.length;

  return (
    <Link
      href={href}
      className="flex flex-col rounded-md border border-border bg-background p-3 shadow-[0_1px_2px_rgb(15_15_15/0.04)] transition-colors hover:bg-[#f9f9f8]"
    >
      <div className="mb-2 flex items-center gap-2">
        <Pill color={group.color}>{group.label}</Pill>
        <span className="text-sm text-muted-foreground">{group.members.length}명</span>
      </div>
      {shown.length === 0 ? (
        <p className="text-sm text-muted-foreground/60">아직 없음</p>
      ) : (
        <ul className="space-y-1">
          {shown.map((person) => (
            <li key={person.id} className="flex items-center gap-2 text-sm">
              <PersonAvatar name={person.name} />
              <span className="truncate">{person.name}</span>
              {person.company && (
                <span className="truncate text-xs text-muted-foreground">{person.company}</span>
              )}
            </li>
          ))}
          {more > 0 && <li className="pl-7 text-xs text-muted-foreground">외 {more}명</li>}
        </ul>
      )}
    </Link>
  );
}
