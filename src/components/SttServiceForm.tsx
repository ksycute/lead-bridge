"use client";

import { useFormStatus } from "react-dom";
import { CheckCircle2, CircleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { STT_SERVICE_LABELS, type SttService } from "@/db/schema";
import { cn } from "@/lib/utils";

const DETAILS: Record<SttService, { note: string; env: string }> = {
  rtzr: {
    note: "한국어 전문 · 2GB / 4시간까지 · 키워드는 한글만",
    env: "RTZR_CLIENT_ID, RTZR_CLIENT_SECRET",
  },
  openai: {
    note: "gpt-transcribe · 25MB까지 · amr 미지원 · 영어 섞인 키워드 가능",
    env: "OPENAI_API_KEY",
  },
};

function Save() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" disabled={pending}>
      {pending ? "저장 중…" : "기본 서비스 저장"}
    </Button>
  );
}

export function SttServiceForm({
  action,
  current,
  keyStatus,
}: {
  action: (formData: FormData) => Promise<void>;
  current: SttService;
  keyStatus: Record<SttService, boolean>;
}) {
  return (
    <form action={action} className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-2">
        {(Object.keys(DETAILS) as SttService[]).map((service) => (
          <label
            key={service}
            className={cn(
              "flex cursor-pointer gap-3 rounded-md border border-border p-3 hover:bg-[#fbfbfa]",
              "has-[:checked]:border-[#2383e2] has-[:checked]:bg-[#f2f8fd]",
            )}
          >
            <input
              type="radio"
              name="service"
              value={service}
              defaultChecked={current === service}
              className="mt-1 accent-[#2383e2]"
            />
            <span className="min-w-0 space-y-1">
              <span className="block font-medium">{STT_SERVICE_LABELS[service]}</span>
              <span className="block text-xs text-muted-foreground">{DETAILS[service].note}</span>
              <span
                className={cn(
                  "flex items-center gap-1 text-xs",
                  keyStatus[service] ? "text-[#0f7b6c]" : "text-[#5d1715]",
                )}
              >
                {keyStatus[service] ? <CheckCircle2 className="size-3.5" /> : <CircleAlert className="size-3.5" />}
                {keyStatus[service] ? "API 키 설정됨" : `API 키 없음 (.env.local의 ${DETAILS[service].env})`}
              </span>
            </span>
          </label>
        ))}
      </div>
      <Save />
    </form>
  );
}
