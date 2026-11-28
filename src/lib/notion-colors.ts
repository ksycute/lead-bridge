import type { RelationshipType } from "@/db/schema";

/** Notion's light-mode select-option colors (background + text). */
export const NOTION_COLORS = {
  gray: "bg-[#e3e2e0] text-[#32302c]",
  brown: "bg-[#eee0da] text-[#442a1e]",
  orange: "bg-[#fadec9] text-[#49290e]",
  yellow: "bg-[#fdecc8] text-[#402c1b]",
  green: "bg-[#dbeddb] text-[#1c3829]",
  blue: "bg-[#d3e5ef] text-[#183347]",
  purple: "bg-[#e8deee] text-[#412454]",
  pink: "bg-[#f5e0e9] text-[#4c2337]",
  red: "bg-[#ffe2dd] text-[#5d1715]",
} as const;

export type NotionColor = keyof typeof NOTION_COLORS;

/** The same colors applied when a sibling `peer` checkbox is checked (literal strings so Tailwind sees them). */
export const NOTION_COLORS_PEER_CHECKED: Record<NotionColor, string> = {
  gray: "peer-checked:bg-[#e3e2e0] peer-checked:text-[#32302c]",
  brown: "peer-checked:bg-[#eee0da] peer-checked:text-[#442a1e]",
  orange: "peer-checked:bg-[#fadec9] peer-checked:text-[#49290e]",
  yellow: "peer-checked:bg-[#fdecc8] peer-checked:text-[#402c1b]",
  green: "peer-checked:bg-[#dbeddb] peer-checked:text-[#1c3829]",
  blue: "peer-checked:bg-[#d3e5ef] peer-checked:text-[#183347]",
  purple: "peer-checked:bg-[#e8deee] peer-checked:text-[#412454]",
  pink: "peer-checked:bg-[#f5e0e9] peer-checked:text-[#4c2337]",
  red: "peer-checked:bg-[#ffe2dd] peer-checked:text-[#5d1715]",
};

export const RELATIONSHIP_COLORS: Record<RelationshipType, NotionColor> = {
  investor: "purple",
  customer: "blue",
  partner: "green",
  peer: "orange",
  other: "gray",
};

const TAG_PALETTE: NotionColor[] = [
  "brown",
  "orange",
  "yellow",
  "green",
  "blue",
  "purple",
  "pink",
  "red",
  "gray",
];

/** Same text always gets the same color, like a Notion multi-select. */
export function colorFor(text: string): NotionColor {
  let hash = 0;
  for (const ch of text) hash = (hash * 31 + ch.codePointAt(0)!) >>> 0;
  return TAG_PALETTE[hash % TAG_PALETTE.length];
}
