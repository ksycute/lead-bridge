"use client";

import { useActionState } from "react";
import { RefreshCw } from "lucide-react";
import type { ReanalyzeState } from "@/app/actions";
import { Button } from "@/components/ui/button";

type Props = {
  action: (prev: ReanalyzeState, formData: FormData) => Promise<ReanalyzeState>;
  body: string;
};

/** The memo text, editable, with a button to run the AI analysis again. */
export function ReanalyzeForm({ action, body }: Props) {
  const [state, formAction, pending] = useActionState(action, { attempt: 0 });

  return (
    <form
      key={state.attempt}
      action={formAction}
      className="rounded-md border border-border transition-shadow focus-within:shadow-[0_0_0_1px_rgb(35_131_226/0.57),0_0_0_3px_rgb(35_131_226/0.2)]"
    >
      <textarea
        name="body"
        aria-label="메모"
        rows={6}
        defaultValue={body}
        className="block w-full resize-y bg-transparent px-3 py-2 text-[15px] leading-relaxed outline-none"
      />
      <div className="flex items-center gap-3 border-t border-border px-3 py-2">
        <p className="text-xs text-muted-foreground">
          AI가 잘못 알아들었다면 메모를 고친 뒤 다시 분석하세요.
        </p>
        {state.error && <p className="text-xs text-destructive">{state.error}</p>}
        <Button type="submit" variant="outline" size="sm" disabled={pending} className="ml-auto">
          <RefreshCw className={pending ? "animate-spin" : undefined} />
          {pending ? "분석 중…" : "다시 분석"}
        </Button>
      </div>
    </form>
  );
}
