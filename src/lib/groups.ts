import {
  RELATIONSHIP_LABELS,
  RELATIONSHIP_TYPES,
  type Person,
  type RelationshipType,
} from "@/db/schema";
import { RELATIONSHIP_COLORS, type NotionColor } from "./notion-colors";

export const UNCLASSIFIED = "unclassified";

export type RelationshipGroupKey = RelationshipType | typeof UNCLASSIFIED;

/**
 * A group of people under one grouping axis. Relationship-type groups come
 * straight from the person's field; AI-built axes (industry, interests) will
 * produce the same shape.
 */
export type Group<K extends string = string> = {
  key: K;
  label: string;
  color: NotionColor;
  members: Person[];
};

/**
 * One group per relationship type (always present, even if empty), plus
 * "미분류" for people with none. A person with several types appears in each.
 * Member order follows the input order.
 */
export function groupByRelationship(people: Person[]): Group<RelationshipGroupKey>[] {
  const groups: Group<RelationshipGroupKey>[] = RELATIONSHIP_TYPES.map((type) => ({
    key: type,
    label: RELATIONSHIP_LABELS[type],
    color: RELATIONSHIP_COLORS[type],
    members: people.filter((p) => p.relationshipTypes.includes(type)),
  }));
  groups.push({
    key: UNCLASSIFIED,
    label: "미분류",
    color: "gray",
    members: people.filter((p) => p.relationshipTypes.length === 0),
  });
  return groups;
}

export function parseRelationshipGroupKey(raw: string): RelationshipGroupKey | null {
  if (raw === UNCLASSIFIED) return UNCLASSIFIED;
  return (RELATIONSHIP_TYPES as readonly string[]).includes(raw) ? (raw as RelationshipType) : null;
}
