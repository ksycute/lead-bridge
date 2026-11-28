"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

type Props = { href: string; exact?: boolean; children: React.ReactNode };

/** Highlights itself on the current route. Render inside <Suspense> (it reads the URL). */
export function SidebarLink({ href, exact = false, children }: Props) {
  const pathname = usePathname();
  const active = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
  return <SidebarLinkView href={href} active={active}>{children}</SidebarLinkView>;
}

/** The same link without route highlighting, for Suspense fallbacks. */
export function SidebarLinkView({
  href,
  active = false,
  children,
}: {
  href: string;
  active?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-[30px] items-center gap-2 rounded-md px-2 hover:bg-sidebar-accent",
        active && "bg-sidebar-accent font-medium text-sidebar-accent-foreground",
      )}
    >
      {children}
    </Link>
  );
}
