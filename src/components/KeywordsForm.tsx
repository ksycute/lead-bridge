"use client";

import { useActionState } from "react";
import { CheckCircle2 } from "lucide-react";
import type { KeywordsState } from "@/app/actions";
import { Button } from "@/components/ui/button";

type Props = {
  action: (prev: KeywordsState, formData: FormData) => Promise<KeywordsState>;
  keywords: string[];
};

export function KeywordsForm({ action, keywords }: Props) {
  const [state, formAction, pending] = useActionState(action, { attempt: 0 });
  return (
    <form action={formAction} className="space-y-2">
      <textarea
        name="keywords"
        rows={10}
        defaultValue={keywords.join("\n")}
        placeholder={"한 줄에 하나씩 적어 주세요\n예) 디이에프\n에스티티\n판교"}
        aria-label="음성 변환 키워드"
        className="block w-full resize-y rounded-md border border-border px-3 py-2 font-mono text-sm leading-relaxed outline-none focus-visible:shadow-[0_0_0_1px_rgb(35_131_226/0.57),0_0_0_3px_rgb(35_131_226/0.2)]"
      />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? "저장 중…" : "키워드 저장"}
        </Button>
        {state.saved && (
          <span className="flex items-center gap-1 text-xs text-[#0f7b6c]">
            <CheckCircle2 className="size-3.5" />
            저장했습니다.
          </span>
        )}
        {state.tooLong && state.tooLong.length > 0 && (
          <span className="text-xs text-destructive">
            20자가 넘어 빠진 키워드: {state.tooLong.join(", ")}
          </span>
        )}
        {state.overLimit && <span className="text-xs text-destructive">500개까지만 저장했습니다.</span>}
      </div>
    </form>
  );
}
