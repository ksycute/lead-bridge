"use client";

import { useFormStatus } from "react-dom";
import { Loader2, Scale } from "lucide-react";
import { Button } from "@/components/ui/button";

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" disabled={pending}>
      {pending ? <Loader2 className="animate-spin" /> : <Scale />}
      {pending ? "두 서비스로 변환 중… (1~3분)" : label}
    </Button>
  );
}

export function CompareButton({ action, label }: { action: () => Promise<void>; label: string }) {
  return (
    <form action={action}>
      <Submit label={label} />
    </form>
  );
}
