"use client";

import { useFormStatus } from "react-dom";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="outline" size="sm" disabled={pending} className="shrink-0 bg-background">
      <RefreshCw className={pending ? "animate-spin" : undefined} />
      {pending ? "변환 중…" : "다시 변환"}
    </Button>
  );
}

/** Retries speech-to-text for a recording (then re-analyzes). */
export function RetranscribeButton({ action }: { action: () => Promise<void> }) {
  return (
    <form action={action}>
      <Submit />
    </form>
  );
}
