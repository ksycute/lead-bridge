import { cn } from "@/lib/utils";
import { RELATIONSHIP_LABELS, type RelationshipType } from "@/db/schema";
import {
  colorFor,
  NOTION_COLORS,
  RELATIONSHIP_COLORS,
  type NotionColor,
} from "@/lib/notion-colors";

export function Pill({ color, children }: { color: NotionColor; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center rounded-[3px] px-1.5 text-[13px] leading-none whitespace-nowrap",
        NOTION_COLORS[color],
      )}
    >
      {children}
    </span>
  );
}

export function RelationshipBadges({ types }: { types: RelationshipType[] }) {
  return (
    <>
      {types.map((type) => (
        <Pill key={type} color={RELATIONSHIP_COLORS[type]}>
          {RELATIONSHIP_LABELS[type]}
        </Pill>
      ))}
    </>
  );
}

export function TagList({ tags }: { tags: string[] }) {
  return (
    <>
      {tags.map((tag) => (
        <Pill key={tag} color={colorFor(tag)}>
          {tag}
        </Pill>
      ))}
    </>
  );
}
