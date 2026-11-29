"use client";

import { useState } from "react";
import { Mic, Type } from "lucide-react";
import type { AudioUploadState, NoteFormState } from "@/app/actions";
import { cn } from "@/lib/utils";
import { AudioNoteForm } from "./AudioNoteForm";
import { NoteForm } from "./NoteForm";

type Props = {
  textAction: (prev: NoteFormState, formData: FormData) => Promise<NoteFormState>;
  audioAction: (prev: AudioUploadState, formData: FormData) => Promise<AudioUploadState>;
  today: string;
};

const TABS = [
  { key: "text", label: "텍스트", icon: Type },
  { key: "audio", label: "녹음", icon: Mic },
] as const;

/** New note: type it, or upload a recording. Both forms stay mounted; the inactive one is hidden. */
export function NoteComposer({ textAction, audioAction, today }: Props) {
  const [mode, setMode] = useState<"text" | "audio">("text");
  return (
    <div className="space-y-2">
      <div role="tablist" aria-label="기록 방식" className="flex gap-1 text-sm">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={mode === key}
            onClick={() => setMode(key)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded px-2 py-1 text-muted-foreground hover:bg-accent",
              mode === key && "bg-accent font-medium text-foreground",
            )}
          >
            <Icon className="size-3.5" />
            {label}
          </button>
        ))}
      </div>
      <div hidden={mode !== "text"}>
        <NoteForm action={textAction} today={today} />
      </div>
      <div hidden={mode !== "audio"}>
        <AudioNoteForm action={audioAction} today={today} />
      </div>
    </div>
  );
}
