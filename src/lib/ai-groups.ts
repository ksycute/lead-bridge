import { asc, eq, inArray } from "drizzle-orm";
import type { Db } from "@/db/client";
import {
  AI_GROUP_AXES,
  aiGroupMembers,
  aiGroups,
  people,
  settings,
  type AiGroup,
  type AiGroupAxis,
  type Person,
} from "@/db/schema";
import { AnalysisError, type GroupInputPerson, type Grouper, type RawGroups } from "./ai/analyzer";
import type { Group } from "./groups";
import { colorFor } from "./notion-colors";

const META_KEY = "ai_groups_meta";
const MAX_GROUPS_PER_AXIS = 12;

export type AiGroupsMeta = { generatedAt: string | null; error: string | null };

export type CleanGroup = { axis: AiGroupAxis; name: string; reason: string; memberIds: number[] };

/** Drops unknown ids, duplicate members, empty or unnamed groups, and merges same-named groups. */
export function normalizeGroups(raw: RawGroups, knownIds: Set<number>): CleanGroup[] {
  const result: CleanGroup[] = [];
  for (const axis of AI_GROUP_AXES) {
    const byName = new Map<string, CleanGroup>();
    for (const g of raw[axis]) {
      const name = g.name.trim().slice(0, 40);
      const ids = [...new Set(g.memberIds)].filter((id) => knownIds.has(id));
      if (!name || ids.length === 0) continue;
      const existing = byName.get(name);
      if (existing) {
        existing.memberIds = [...new Set([...existing.memberIds, ...ids])];
      } else if (byName.size < MAX_GROUPS_PER_AXIS) {
        byName.set(name, { axis, name, reason: g.reason.trim(), memberIds: ids });
      }
    }
    result.push(...byName.values());
  }
  return result;
}

export function getAiGroupsMeta(db: Db): AiGroupsMeta {
  const value = db.select().from(settings).where(eq(settings.key, META_KEY)).get()?.value as Partial<AiGroupsMeta> | undefined;
  return { generatedAt: value?.generatedAt ?? null, error: value?.error ?? null };
}

function setMeta(db: Pick<Db, "insert">, meta: AiGroupsMeta) {
  db.insert(settings)
    .values({ key: META_KEY, value: meta })
    .onConflictDoUpdate({ target: settings.key, set: { value: meta } })
    .run();
}

function toInput(p: Person): GroupInputPerson {
  return {
    id: p.id,
    name: p.name,
    company: p.company,
    title: p.title,
    relationshipTypes: p.relationshipTypes,
    tags: p.tags,
    summary: p.summary,
  };
}

/**
 * Rebuilds all AI groups from everyone's profile. Never throws: on failure the
 * existing groups stay and the error is recorded. Returns whether it worked.
 */
export async function rebuildAiGroups(db: Db, grouper: Grouper): Promise<boolean> {
  const everyone = db.select().from(people).all();
  const previous = getAiGroupsMeta(db);
  if (everyone.length === 0) {
    setMeta(db, { ...previous, error: "그룹을 만들 사람이 없습니다. 먼저 사람을 추가해 주세요." });
    return false;
  }

  let groups: CleanGroup[];
  try {
    groups = normalizeGroups(await grouper(everyone.map(toInput)), new Set(everyone.map((p) => p.id)));
  } catch (error) {
    const message =
      error instanceof AnalysisError
        ? error.message
        : `그룹을 만들지 못했습니다: ${error instanceof Error ? error.message : String(error)}`;
    setMeta(db, { ...previous, error: message });
    return false;
  }

  db.transaction((tx) => {
    tx.delete(aiGroups).run(); // members go with them (cascade)
    groups.forEach((g, position) => {
      const { id } = tx
        .insert(aiGroups)
        .values({ axis: g.axis, name: g.name, reason: g.reason, position })
        .returning({ id: aiGroups.id })
        .get();
      tx.insert(aiGroupMembers)
        .values(g.memberIds.map((personId) => ({ groupId: id, personId })))
        .run();
    });
    // Same "YYYY-MM-DD HH:MM:SS" UTC format SQLite's datetime('now') uses elsewhere.
    const now = new Date().toISOString().slice(0, 19).replace("T", " ");
    const meta: AiGroupsMeta = { generatedAt: now, error: null };
    tx.insert(settings)
      .values({ key: META_KEY, value: meta })
      .onConflictDoUpdate({ target: settings.key, set: { value: meta } })
      .run();
  });
  return true;
}

export type AiGroupWithMembers = Group<string> & { id: number; axis: AiGroupAxis; reason: string };

/** All AI groups (in the order the AI gave them) with members sorted by name; empty groups are left out. */
export function listAiGroups(db: Db): AiGroupWithMembers[] {
  const groups = db.select().from(aiGroups).orderBy(asc(aiGroups.position)).all();
  if (groups.length === 0) return [];
  const rows = db
    .select({ groupId: aiGroupMembers.groupId, person: people })
    .from(aiGroupMembers)
    .innerJoin(people, eq(people.id, aiGroupMembers.personId))
    .where(inArray(aiGroupMembers.groupId, groups.map((g) => g.id)))
    .orderBy(asc(people.name))
    .all();
  return groups
    .map((g: AiGroup) => ({
      id: g.id,
      key: String(g.id),
      axis: g.axis,
      label: g.name,
      reason: g.reason,
      color: colorFor(g.name),
      members: rows.filter((r) => r.groupId === g.id).map((r) => r.person),
    }))
    .filter((g) => g.members.length > 0);
}
