import { Check, X } from "lucide-react";
import { deleteFollowUpAction, setFollowUpDoneAction } from "@/app/actions";
import type { FollowUp } from "@/db/schema";
import { cn } from "@/lib/utils";

/** One follow-up row: a checkbox-like toggle button, the text, and a delete button. */
function FollowUpRow({ followUp }: { followUp: FollowUp }) {
  return (
    <li className="group flex min-h-[30px] items-center gap-2 rounded px-1 hover:bg-[#f9f9f8]">
      <form action={setFollowUpDoneAction.bind(null, followUp.id, !followUp.done)}>
        <button
          type="submit"
          aria-label={followUp.done ? `완료 취소: ${followUp.text}` : `완료: ${followUp.text}`}
          aria-pressed={followUp.done}
          className={cn(
            "flex size-4 items-center justify-center rounded-[3px] border transition-colors",
            followUp.done
              ? "border-[#2383e2] bg-[#2383e2] text-white"
              : "border-[#c7c6c4] bg-background hover:bg-accent",
          )}
        >
          {followUp.done && <Check className="size-3" strokeWidth={3} />}
        </button>
      </form>
      <span
        className={cn(
          "min-w-0 flex-1 text-[15px] break-words",
          followUp.done && "text-muted-foreground line-through",
        )}
      >
        {followUp.text}
      </span>
      <form action={deleteFollowUpAction.bind(null, followUp.id)}>
        <button
          type="submit"
          aria-label={`삭제: ${followUp.text}`}
          className="flex size-6 items-center justify-center rounded text-muted-foreground opacity-0 group-hover:opacity-100 hover:bg-accent focus-visible:opacity-100"
        >
          <X className="size-3.5" />
        </button>
      </form>
    </li>
  );
}

export function FollowUpList({ followUps }: { followUps: FollowUp[] }) {
  return (
    <ul className="space-y-px">
      {followUps.map((f) => (
        <FollowUpRow key={f.id} followUp={f} />
      ))}
    </ul>
  );
}
