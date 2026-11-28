"use client";

import { useActionState } from "react";
import { Plus } from "lucide-react";
import type { AddFollowUpState } from "@/app/actions";

type Props = {
  action: (prev: AddFollowUpState, formData: FormData) => Promise<AddFollowUpState>;
};

/** Inline "+ 할 일 추가" row; clears after each add. */
export function AddFollowUpForm({ action }: Props) {
  const [state, formAction, pending] = useActionState(action, { attempt: 0 });
  return (
    <form key={state.attempt} action={formAction} className="px-1">
      <label className="flex min-h-[30px] items-center gap-2 text-muted-foreground">
        <Plus className="size-4" />
        <input
          name="text"
          placeholder="할 일 추가 (Enter)"
          aria-label="할 일 추가"
          disabled={pending}
          className="min-w-0 flex-1 bg-transparent text-[15px] text-foreground outline-none placeholder:text-muted-foreground/70"
        />
      </label>
      {state.error && <p className="pl-6 text-xs text-destructive">{state.error}</p>}
    </form>
  );
}
