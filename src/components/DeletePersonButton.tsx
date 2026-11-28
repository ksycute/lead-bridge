"use client";

import { useFormStatus } from "react-dom";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

type Props = {
  name: string;
  deleteAction: () => Promise<void>;
};

function SubmitButton() {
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
      {pending ? "삭제 중…" : "삭제"}
    </Button>
  );
}

export function DeletePersonButton({ name, deleteAction }: Props) {
  return (
    <form
      action={deleteAction}
      onSubmit={(e) => {
        if (!confirm(`${name}님을 삭제할까요? 되돌릴 수 없습니다.`)) e.preventDefault();
      }}
    >
      <SubmitButton />
    </form>
  );
}
