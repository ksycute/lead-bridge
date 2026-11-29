"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Handshake, IdCard, Tag } from "lucide-react";
import type { PersonFormState } from "@/app/actions";
import { PersonAvatar } from "@/components/PersonAvatar";
import { PropertyRow } from "@/components/PropertyRow";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { RELATIONSHIP_LABELS, RELATIONSHIP_TYPES, type Person } from "@/db/schema";
import { NOTION_COLORS_PEER_CHECKED, RELATIONSHIP_COLORS } from "@/lib/notion-colors";
import { PERSON_TEXT_FIELDS } from "@/lib/person-fields";
import { cn } from "@/lib/utils";

type Props = {
  action: (prev: PersonFormState, formData: FormData) => Promise<PersonFormState>;
  person?: Person;
  /** Prefill for a new person (e.g. read from a business card). */
  initial?: Partial<Record<"name" | "company" | "title" | "phone" | "email" | "cardDetails", string>>;
  /** Business card photo to attach to a new person (data/cards file name). */
  cardImage?: string;
  submitLabel: string;
  cancelHref: string;
};

/** Borderless until hovered or focused, like a Notion property value. */
const propertyInput =
  "h-[34px] rounded-[4px] border-transparent bg-transparent px-1.5 shadow-none hover:bg-accent focus-visible:border-transparent focus-visible:bg-background focus-visible:ring-0 focus-visible:shadow-[0_0_0_1px_rgb(35_131_226/0.57),0_0_0_3px_rgb(35_131_226/0.2)] md:text-sm";

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-0.5 mb-1 ml-[164px] text-xs text-destructive">{message}</p>;
}

export function PersonForm({ action, person, initial, cardImage, submitLabel, cancelHref }: Props) {
  const [state, formAction, pending] = useActionState(action, { attempt: 0 });
  const errors = state.errors ?? {};

  const initialText = (name: string): string => {
    if (state.values) return state.values.text[name] ?? "";
    if (!person) return initial?.[name as keyof NonNullable<Props["initial"]>] ?? "";
    if (name === "tags") return person.tags.join(", ");
    const value = person[name as keyof Person];
    return typeof value === "string" ? value : "";
  };
  // Card details are only part of the form when there's a card (so other edits never clear them).
  const showCardDetails = !!cardImage || !!person?.cardImage || !!person?.cardDetails;
  const initialTypes: string[] =
    state.values?.relationshipTypes ?? person?.relationshipTypes ?? [];

  return (
    // Remount on each failed attempt so inputs show what the user typed.
    <form key={state.attempt} action={formAction} noValidate>
      <PersonAvatar name={initialText("name") || "?"} size="lg" className="mb-4" />
      <input
        name="name"
        type="text"
        aria-label="이름"
        placeholder="이름"
        autoFocus={!person}
        defaultValue={initialText("name")}
        aria-invalid={errors.name ? true : undefined}
        className="mb-1 w-full bg-transparent text-[40px] leading-tight font-bold outline-none placeholder:text-[#e1e1e0]"
      />
      {errors.name ? (
        <p className="mb-4 text-sm text-destructive">{errors.name}</p>
      ) : (
        <div className="mb-5" />
      )}

      <div className="space-y-px">
        <PropertyRow icon={Handshake} label="관계 유형">
          <div className="flex flex-wrap gap-1.5 px-1.5 py-1">
            {RELATIONSHIP_TYPES.map((type) => (
              <label key={type} className="cursor-pointer">
                <input
                  type="checkbox"
                  name="relationshipTypes"
                  value={type}
                  defaultChecked={initialTypes.includes(type)}
                  className="peer sr-only"
                />
                <span
                  className={cn(
                    "inline-flex h-6 items-center rounded-[3px] border border-dashed border-input px-2 text-[13px] text-muted-foreground transition-colors select-none hover:bg-accent",
                    "peer-checked:border-transparent peer-checked:hover:opacity-80",
                    "peer-focus-visible:ring-2 peer-focus-visible:ring-ring/50",
                    NOTION_COLORS_PEER_CHECKED[RELATIONSHIP_COLORS[type]],
                  )}
                >
                  {RELATIONSHIP_LABELS[type]}
                </span>
              </label>
            ))}
          </div>
        </PropertyRow>
        <FieldError message={errors.relationshipTypes} />

        {PERSON_TEXT_FIELDS.map((field) => (
          <div key={field.name}>
            <PropertyRow icon={field.icon} label={field.label} htmlFor={`field-${field.name}`}>
              <Input
                id={`field-${field.name}`}
                name={field.name}
                type={field.type}
                placeholder="비어 있음"
                defaultValue={initialText(field.name)}
                aria-invalid={errors[field.name] ? true : undefined}
                className={propertyInput}
              />
            </PropertyRow>
            <FieldError message={errors[field.name]} />
          </div>
        ))}

        <PropertyRow icon={Tag} label="태그" htmlFor="field-tags">
          <Input
            id="field-tags"
            name="tags"
            type="text"
            placeholder="쉼표로 구분 (예: 골프, 반도체, 술 안 마심)"
            defaultValue={initialText("tags")}
            className={propertyInput}
          />
        </PropertyRow>
        {showCardDetails && (
          <PropertyRow icon={IdCard} label="명함 기타 정보" htmlFor="field-cardDetails">
            <textarea
              id="field-cardDetails"
              name="cardDetails"
              rows={3}
              placeholder="부서, 주소, 웹사이트 등"
              defaultValue={initialText("cardDetails")}
              className="min-h-[34px] w-full resize-y rounded-[4px] bg-transparent px-1.5 py-1.5 text-sm outline-none hover:bg-accent focus-visible:bg-background focus-visible:shadow-[0_0_0_1px_rgb(35_131_226/0.57),0_0_0_3px_rgb(35_131_226/0.2)]"
            />
          </PropertyRow>
        )}
      </div>
      {cardImage && <input type="hidden" name="cardImage" value={cardImage} />}

      <Separator className="my-6" />

      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "저장 중…" : submitLabel}
        </Button>
        <Link href={cancelHref} className={buttonVariants({ variant: "ghost" })}>
          취소
        </Link>
      </div>
    </form>
  );
}
