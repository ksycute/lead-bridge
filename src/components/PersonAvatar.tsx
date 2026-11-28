import { cn } from "@/lib/utils";
import { colorFor, NOTION_COLORS } from "@/lib/notion-colors";

const SIZES = {
  sm: "size-5 text-[11px] rounded-[3px]",
  md: "size-6 text-xs rounded-[4px]",
  lg: "size-[72px] text-4xl rounded-lg",
} as const;

/** Notion-style page icon: the first letter of the name on a stable color. */
export function PersonAvatar({
  name,
  size = "sm",
  className,
}: {
  name: string;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center justify-center font-semibold",
        SIZES[size],
        NOTION_COLORS[colorFor(name)],
        className,
      )}
    >
      {[...name.trim()][0] ?? "?"}
    </span>
  );
}
