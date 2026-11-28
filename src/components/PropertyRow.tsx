import type { LucideIcon } from "lucide-react";

/** Notion-style property row: icon + label on the left, value on the right. */
export function PropertyRow({
  icon: Icon,
  label,
  children,
  htmlFor,
}: {
  icon: LucideIcon;
  label: string;
  children: React.ReactNode;
  htmlFor?: string;
}) {
  const LabelTag = htmlFor ? "label" : "div";
  return (
    <div className="flex min-h-[34px] items-start gap-1">
      <LabelTag
        htmlFor={htmlFor}
        className="flex h-[34px] w-40 shrink-0 items-center gap-1.5 rounded px-1.5 text-sm text-muted-foreground"
      >
        <Icon className="size-4" />
        {label}
      </LabelTag>
      <div className="flex min-h-[34px] min-w-0 flex-1 items-center">{children}</div>
    </div>
  );
}
