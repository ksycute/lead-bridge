import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const RELATIONSHIP_TYPES = [
  "investor",
  "customer",
  "partner",
  "peer",
  "other",
] as const;

export type RelationshipType = (typeof RELATIONSHIP_TYPES)[number];

export const RELATIONSHIP_LABELS: Record<RelationshipType, string> = {
  investor: "투자자",
  customer: "고객",
  partner: "파트너",
  peer: "동료",
  other: "기타",
};

export const people = sqliteTable("people", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  company: text("company"),
  title: text("title"),
  phone: text("phone"),
  email: text("email"),
  firstMetPlace: text("first_met_place"),
  /** YYYY-MM-DD */
  firstMetDate: text("first_met_date"),
  relationshipTypes: text("relationship_types", { mode: "json" })
    .$type<RelationshipType[]>()
    .notNull()
    .default(sql`'[]'`),
  tags: text("tags", { mode: "json" })
    .$type<string[]>()
    .notNull()
    .default(sql`'[]'`),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(datetime('now'))`),
  updatedAt: text("updated_at")
    .notNull()
    .default(sql`(datetime('now'))`),
});

export type Person = typeof people.$inferSelect;

/** One meeting with one person. */
export const notes = sqliteTable(
  "notes",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    personId: integer("person_id")
      .notNull()
      .references(() => people.id, { onDelete: "cascade" }),
    /** Date of the meeting, YYYY-MM-DD. */
    metOn: text("met_on").notNull(),
    body: text("body").notNull(),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (t) => [index("notes_person_met_on_idx").on(t.personId, t.metOn)],
);

export type Note = typeof notes.$inferSelect;
