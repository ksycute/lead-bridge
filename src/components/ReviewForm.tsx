"use client";

import { useFormStatus } from "react-dom";
import { ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  RELATIONSHIP_LABELS,
  type Person,
  type ProposableField,
  type Proposal,
} from "@/db/schema";
import {
  colorFor,
  NOTION_COLORS_PEER_CHECKED,
  RELATIONSHIP_COLORS,
  type NotionColor,
} from "@/lib/notion-colors";
import { PERSON_TEXT_FIELDS } from "@/lib/person-fields";
import { cn } from "@/lib/utils";

const FIELD_META = Object.fromEntries(PERSON_TEXT_FIELDS.map((f) => [f.name, f])) as Record<
  ProposableField,
  (typeof PERSON_TEXT_FIELDS)[number]
>;

type Props = {
  person: Person;
  proposal: Proposal;
  applyAction: (formData: FormData) => Promise<void>;
  skipAction: () => Promise<void>;
};

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <div className="flex items-baseline gap-2">
        <h3 className="text-sm font-semibold">{title}</h3>
        {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
      </div>
      {children}
    </section>
  );
}

/** A toggleable Notion pill backed by a checkbox (checked = approved). */
function PillToggle({
  name,
  value,
  color,
  label,
}: {
  name: string;
  value: string;
  color: NotionColor;
  label: string;
}) {
  return (
    <label className="cursor-pointer">
      <input type="checkbox" name={name} value={value} defaultChecked className="peer sr-only" />
      <span
        className={cn(
          "inline-flex h-7 items-center gap-1 rounded-[3px] border border-dashed border-input px-2 text-[13px] text-muted-foreground line-through transition-colors select-none",
          "peer-checked:border-transparent peer-checked:no-underline",
          "peer-focus-visible:ring-2 peer-focus-visible:ring-ring/50",
          NOTION_COLORS_PEER_CHECKED[color],
        )}
      >
        + {label}
      </span>
    </label>
  );
}

function SubmitButtons({ skipAction }: { skipAction: () => Promise<void> }) {
  const { pending } = useFormStatus();
  return (
    <div className="flex gap-2">
      <Button type="submit" disabled={pending}>
        <Check />
        {pending ? "반영 중…" : "프로필에 반영"}
      </Button>
      <Button type="submit" variant="ghost" formAction={skipAction} disabled={pending}>
        반영하지 않고 넘어가기
      </Button>
    </div>
  );
}

export function ReviewForm({ person, proposal, applyAction, skipAction }: Props) {
  const nothingToChange =
    proposal.fieldChanges.length === 0 &&
    proposal.relationshipTypes.length === 0 &&
    proposal.tags.length === 0 &&
    (proposal.followUps ?? []).length === 0;

  return (
    <form action={applyAction} className="space-y-7">
      <Section title="대화 요약" hint="타임라인에 이 요약이 붙습니다. 고쳐도 됩니다.">
        <textarea
          name="summary"
          rows={3}
          defaultValue={proposal.summary}
          className="block w-full resize-y rounded-md border border-border bg-[#fbfbfa] px-3 py-2 text-[15px] leading-relaxed outline-none focus-visible:bg-background focus-visible:shadow-[0_0_0_1px_rgb(35_131_226/0.57),0_0_0_3px_rgb(35_131_226/0.2)]"
        />
      </Section>

      {proposal.fieldChanges.length > 0 && (
        <Section title="프로필 변경" hint="체크를 풀면 반영하지 않습니다. 값은 고칠 수 있습니다.">
          <ul className="divide-y divide-border rounded-md border border-border">
            {proposal.fieldChanges.map((change) => {
              const meta = FIELD_META[change.field];
              const Icon = meta.icon;
              const current = person[change.field];
              return (
                <li key={change.field} className="flex items-start gap-3 px-3 py-2.5">
                  <input
                    type="checkbox"
                    name="apply_field"
                    value={change.field}
                    defaultChecked
                    aria-label={`${meta.label} 변경 반영`}
                    className="mt-2 size-4 accent-[#2383e2]"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="flex w-28 shrink-0 items-center gap-1.5 text-muted-foreground">
                        <Icon className="size-4" />
                        {meta.label}
                      </span>
                      <span className={current ? "text-muted-foreground line-through" : "text-muted-foreground/60"}>
                        {current ?? "비어 있음"}
                      </span>
                      <ArrowRight className="size-3.5 text-muted-foreground" />
                      <input
                        name={`value_${change.field}`}
                        type={meta.type}
                        defaultValue={change.value}
                        aria-label={`새 ${meta.label}`}
                        className="h-7 min-w-0 flex-1 rounded-[4px] px-1.5 font-medium outline-none hover:bg-accent focus-visible:bg-background focus-visible:shadow-[0_0_0_1px_rgb(35_131_226/0.57),0_0_0_3px_rgb(35_131_226/0.2)]"
                      />
                    </div>
                    {change.reason && (
                      <p className="pl-[120px] text-xs text-muted-foreground">근거: {change.reason}</p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </Section>
      )}

      {proposal.relationshipTypes.length > 0 && (
        <Section title="관계 유형 추가" hint="눌러서 끄고 켤 수 있습니다.">
          <div className="flex flex-wrap gap-1.5">
            {proposal.relationshipTypes.map((type) => (
              <PillToggle
                key={type}
                name="relationshipType"
                value={type}
                color={RELATIONSHIP_COLORS[type]}
                label={RELATIONSHIP_LABELS[type]}
              />
            ))}
          </div>
        </Section>
      )}

      {proposal.tags.length > 0 && (
        <Section title="태그 추가" hint="눌러서 끄고 켤 수 있습니다.">
          <div className="flex flex-wrap gap-1.5">
            {proposal.tags.map((tag) => (
              <PillToggle key={tag} name="tag" value={tag} color={colorFor(tag)} label={tag} />
            ))}
          </div>
        </Section>
      )}

      {(proposal.followUps ?? []).length > 0 && (
        <Section title="후속 할 일" hint="체크한 항목이 할 일 목록에 추가됩니다. 문구는 고칠 수 있습니다.">
          <ul className="divide-y divide-border rounded-md border border-border">
            {(proposal.followUps ?? []).map((text, i) => (
              <li key={i} className="flex items-center gap-3 px-3 py-1.5">
                <input
                  type="checkbox"
                  name="apply_followup"
                  value={i}
                  defaultChecked
                  aria-label={`할 일 추가: ${text}`}
                  className="size-4 accent-[#2383e2]"
                />
                <input
                  name={`followup_${i}`}
                  defaultValue={text}
                  aria-label="할 일 문구"
                  className="h-7 min-w-0 flex-1 rounded-[4px] px-1.5 text-sm outline-none hover:bg-accent focus-visible:bg-background focus-visible:shadow-[0_0_0_1px_rgb(35_131_226/0.57),0_0_0_3px_rgb(35_131_226/0.2)]"
                />
              </li>
            ))}
          </ul>
        </Section>
      )}

      {nothingToChange && (
        <p className="rounded-md bg-[#f7f7f5] px-3 py-2.5 text-sm text-muted-foreground">
          이 메모에서는 프로필에 새로 반영할 내용을 찾지 못했습니다. 요약만 저장됩니다.
        </p>
      )}

      <SubmitButtons skipAction={skipAction} />
    </form>
  );
}
