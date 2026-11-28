"use client";

import { useFormStatus } from "react-dom";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

type Props = {
  /** Shown in a browser confirm dialog before submitting. */
  confirmMessage: string;
  action: () => Promise<void>;
  label?: string;
};

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      variant="ghost"
      size="sm"
      disabled={pending}
      className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
    >
      <Trash2 />
      {pending ? "삭제 중…" : label}
    </Button>
  );
}

/** A delete button in its own form, asking for confirmation first. */
export function ConfirmDeleteButton({ confirmMessage, action, label = "삭제" }: Props) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!confirm(confirmMessage)) e.preventDefault();
      }}
    >
      <SubmitButton label={label} />
    </form>
  );
}
