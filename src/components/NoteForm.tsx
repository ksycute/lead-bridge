"use client";

import { useActionState } from "react";
import { CalendarDays } from "lucide-react";
import type { NoteFormState } from "@/app/actions";
import { Button } from "@/components/ui/button";

type Props = {
  action: (prev: NoteFormState, formData: FormData) => Promise<NoteFormState>;
  /** Default meeting date (today in Korea), YYYY-MM-DD. */
  today: string;
};

export function NoteForm({ action, today }: Props) {
  const [state, formAction, pending] = useActionState(action, { attempt: 0 });
  const errors = state.errors ?? {};

  return (
    // Remount after every submit: clears the form after a save, refills it after an error.
    <form
      key={state.attempt}
      action={formAction}
      noValidate
      className="rounded-md border border-border transition-shadow focus-within:shadow-[0_0_0_1px_rgb(35_131_226/0.57),0_0_0_3px_rgb(35_131_226/0.2)]"
    >
      <label className="flex items-center gap-1.5 border-b border-border px-3 py-1.5 text-sm text-muted-foreground">
        <CalendarDays className="size-4" />
        만난 날
        <input
          type="date"
          name="metOn"
          defaultValue={state.values?.metOn ?? today}
          aria-invalid={errors.metOn ? true : undefined}
          className="rounded px-1 py-0.5 text-foreground outline-none hover:bg-accent"
        />
      </label>
      <textarea
        name="body"
        aria-label="기록 내용"
        rows={4}
        placeholder="오늘 나눈 이야기, 이 사람의 특징, 다음에 챙길 것을 자유롭게 적어 보세요…"
        defaultValue={state.values?.body ?? ""}
        aria-invalid={errors.body ? true : undefined}
        className="block w-full resize-y bg-transparent px-3 py-2 text-[15px] leading-relaxed outline-none placeholder:text-muted-foreground/60"
      />
      <div className="flex items-center gap-3 px-3 pb-2">
        <div className="text-xs text-destructive">
          {errors.metOn && <p>{errors.metOn}</p>}
          {errors.body && <p>{errors.body}</p>}
        </div>
        <Button type="submit" size="sm" disabled={pending} className="ml-auto">
          {pending ? "AI 분석 중…" : "기록 추가"}
        </Button>
      </div>
    </form>
  );
}
