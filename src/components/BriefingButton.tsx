"use client";

import { useFormStatus } from "react-dom";
import { Loader2, RefreshCw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

function Submit({ label, variant }: { label: string; variant: "prepare" | "remake" }) {
  const { pending } = useFormStatus();
  const Icon = pending ? Loader2 : variant === "prepare" ? Sparkles : RefreshCw;
  return (
    <Button type="submit" size="sm" variant={variant === "prepare" ? "default" : "outline"} disabled={pending}>
      <Icon className={pending ? "animate-spin" : undefined} />
      {pending ? "브리핑 만드는 중…" : label}
    </Button>
  );
}

/** "미팅 준비" on the person page, or "다시 만들기" on the briefing page. */
export function BriefingButton({
  action,
  label,
  variant = "prepare",
}: {
  action: () => Promise<void>;
  label: string;
  variant?: "prepare" | "remake";
}) {
  return (
    <form action={action}>
      <Submit label={label} variant={variant} />
    </form>
  );
}
