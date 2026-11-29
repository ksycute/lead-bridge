"use client";

import { useActionState, useState } from "react";
import { CalendarDays, FileAudio, Loader2, Upload } from "lucide-react";
import type { AudioUploadState } from "@/app/actions";
import { Button } from "@/components/ui/button";

type Props = {
  action: (prev: AudioUploadState, formData: FormData) => Promise<AudioUploadState>;
  today: string;
};

const ACCEPT = ".m4a,.mp4,.mp3,.wav,.flac,.amr,audio/*";

function formatSize(bytes: number) {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)}MB` : `${Math.ceil(bytes / 1024)}KB`;
}

/** Upload a voice memo recorded after the meeting; it's converted to text, then analyzed. */
export function AudioNoteForm({ action, today }: Props) {
  const [state, formAction, pending] = useActionState(action, { attempt: 0 });
  const [picked, setPicked] = useState<{ name: string; size: number } | null>(null);

  return (
    <form
      key={state.attempt}
      action={formAction}
      encType="multipart/form-data"
      className="rounded-md border border-border transition-shadow focus-within:shadow-[0_0_0_1px_rgb(35_131_226/0.57),0_0_0_3px_rgb(35_131_226/0.2)]"
    >
      <label className="flex items-center gap-1.5 border-b border-border px-3 py-1.5 text-sm text-muted-foreground">
        <CalendarDays className="size-4" />
        만난 날
        <input
          type="date"
          name="metOn"
          defaultValue={today}
          className="rounded px-1 py-0.5 text-foreground outline-none hover:bg-accent"
        />
      </label>

      <label className="flex cursor-pointer flex-col items-center gap-1.5 px-3 py-6 text-center hover:bg-[#fbfbfa]">
        {picked ? (
          <>
            <FileAudio className="size-6 text-muted-foreground" />
            <span className="text-[15px] font-medium break-all">{picked.name}</span>
            <span className="text-xs text-muted-foreground">{formatSize(picked.size)} · 눌러서 다른 파일 고르기</span>
          </>
        ) : (
          <>
            <Upload className="size-6 text-muted-foreground" />
            <span className="text-[15px]">미팅 후 녹음한 파일을 골라 주세요</span>
            <span className="text-xs text-muted-foreground">m4a, mp3, wav, flac, amr, mp4 · 95MB까지</span>
          </>
        )}
        <input
          type="file"
          name="audio"
          accept={ACCEPT}
          className="sr-only"
          onChange={(e) => {
            const f = e.currentTarget.files?.[0];
            setPicked(f ? { name: f.name, size: f.size } : null);
          }}
        />
      </label>

      <div className="flex items-center gap-3 border-t border-border px-3 py-2">
        {pending ? (
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Loader2 className="size-3.5 animate-spin" />
            음성을 텍스트로 바꾸고 AI가 분석하는 중입니다. 녹음 길이에 따라 1~3분 걸릴 수 있어요.
          </p>
        ) : (
          state.error && <p className="text-xs text-destructive">{state.error}</p>
        )}
        <Button type="submit" size="sm" disabled={pending} className="ml-auto">
          {pending ? "변환 중…" : "녹음 올리기"}
        </Button>
      </div>
    </form>
  );
}
