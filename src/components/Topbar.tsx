import Link from "next/link";
import { ChevronRight } from "lucide-react";

export type Crumb = { label: string; href?: string };

/** Notion-style top bar: breadcrumb on the left, page actions on the right. */
export function Topbar({ crumbs, actions }: { crumbs: Crumb[]; actions?: React.ReactNode }) {
  return (
    <div className="sticky top-0 z-10 flex h-11 items-center gap-2 bg-background/95 px-3 backdrop-blur">
      <nav className="flex min-w-0 items-center gap-0.5 text-sm">
        {crumbs.map((crumb, i) => (
          <span key={i} className="flex min-w-0 items-center gap-0.5">
            {i > 0 && <ChevronRight className="size-3.5 shrink-0 text-muted-foreground/60" />}
            {crumb.href ? (
              <Link
                href={crumb.href}
                className="truncate rounded px-1.5 py-0.5 text-foreground/80 hover:bg-accent"
              >
                {crumb.label}
              </Link>
            ) : (
              <span className="truncate px-1.5 py-0.5">{crumb.label}</span>
            )}
          </span>
        ))}
      </nav>
      {actions && <div className="ml-auto flex items-center gap-1">{actions}</div>}
    </div>
  );
}

/** Centered Notion page body. */
export function PageBody({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto w-full max-w-[900px] px-12 pt-16 pb-32 sm:px-24">{children}</div>;
}
