"use client";

import Link from "next/link";
import { useActionState } from "react";
import { CalendarDays, Sparkles } from "lucide-react";
import type { NoteEditState } from "@/app/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import type { Note } from "@/db/schema";

type Props = {
  action: (prev: NoteEditState, formData: FormData) => Promise<NoteEditState>;
  note: Note;
  cancelHref: string;
};

const box =
  "rounded-md border border-border transition-shadow focus-within:shadow-[0_0_0_1px_rgb(35_131_226/0.57),0_0_0_3px_rgb(35_131_226/0.2)]";

export function NoteEditForm({ action, note, cancelHref }: Props) {
  const [state, formAction, pending] = useActionState(action, { attempt: 0 });
  const errors = state.errors ?? {};
  const values = state.values ?? { metOn: note.metOn, body: note.body, summary: note.summary ?? "" };

  return (
    <form key={state.attempt} action={formAction} noValidate className="space-y-5">
      <div className={box}>
        <label className="flex items-center gap-1.5 border-b border-border px-3 py-1.5 text-sm text-muted-foreground">
          <CalendarDays className="size-4" />
          만난 날
          <input
            type="date"
            name="metOn"
            defaultValue={values.metOn}
            aria-invalid={errors.metOn ? true : undefined}
            className="rounded px-1 py-0.5 text-foreground outline-none hover:bg-accent"
          />
        </label>
        <textarea
          name="body"
          aria-label="메모"
          rows={8}
          defaultValue={values.body}
          aria-invalid={errors.body ? true : undefined}
          className="block w-full resize-y bg-transparent px-3 py-2 text-[15px] leading-relaxed outline-none"
        />
      </div>

      <label className="block space-y-1.5">
        <span className="flex items-center gap-1.5 text-sm font-semibold">
          <Sparkles className="size-4 text-muted-foreground" />
          대화 요약
          <span className="font-normal text-xs text-muted-foreground">비워 두면 요약 없이 메모만 보입니다.</span>
        </span>
        <textarea
          name="summary"
          rows={3}
          defaultValue={values.summary}
          className={`block w-full resize-y bg-[#fbfbfa] px-3 py-2 text-[15px] leading-relaxed outline-none ${box}`}
        />
      </label>

      <p className="text-xs text-muted-foreground">
        저장해도 회사·태그 같은 프로필 값은 바뀌지 않습니다. 사람의 AI 요약만 다시 만듭니다.
      </p>

      <div className="flex items-center gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "저장 중…" : "저장"}
        </Button>
        <Link href={cancelHref} className={buttonVariants({ variant: "ghost" })}>
          취소
        </Link>
        <div className="ml-2 text-xs text-destructive">
          {errors.metOn && <p>{errors.metOn}</p>}
          {errors.body && <p>{errors.body}</p>}
        </div>
      </div>
    </form>
  );
}
