"use client";

import { useFormStatus } from "react-dom";
import { Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" variant="outline" disabled={pending} className="bg-background">
      {pending ? <Loader2 className="animate-spin" /> : <RefreshCw />}
      {pending ? "AI가 묶는 중…" : label}
    </Button>
  );
}

export function RebuildGroupsButton({ action, label }: { action: () => Promise<void>; label: string }) {
  return (
    <form action={action}>
      <Submit label={label} />
    </form>
  );
}
