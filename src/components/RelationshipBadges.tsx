import { RELATIONSHIP_LABELS, type RelationshipType } from "@/db/schema";

export function RelationshipBadges({ types }: { types: RelationshipType[] }) {
  return (
    <>
      {types.map((type) => (
        <span
          key={type}
          className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700"
        >
          {RELATIONSHIP_LABELS[type]}
        </span>
      ))}
    </>
  );
}

export function TagList({ tags }: { tags: string[] }) {
  return (
    <>
      {tags.map((tag) => (
        <span key={tag} className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-700">
          #{tag}
        </span>
      ))}
    </>
  );
}
