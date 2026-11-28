"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { PersonFormState } from "@/app/actions";
import {
  RELATIONSHIP_LABELS,
  RELATIONSHIP_TYPES,
  type Person,
} from "@/db/schema";

type Props = {
  action: (prev: PersonFormState, formData: FormData) => Promise<PersonFormState>;
  person?: Person;
  submitLabel: string;
  cancelHref: string;
};

const TEXT_FIELDS = [
  { name: "name", label: "이름", required: true, type: "text" },
  { name: "company", label: "회사", type: "text" },
  { name: "title", label: "직함", type: "text" },
  { name: "phone", label: "전화", type: "tel" },
  { name: "email", label: "이메일", type: "email" },
  { name: "firstMetPlace", label: "처음 만난 곳", type: "text" },
  { name: "firstMetDate", label: "처음 만난 날", type: "date" },
] as const;

export function PersonForm({ action, person, submitLabel, cancelHref }: Props) {
  const [state, formAction, pending] = useActionState(action, { attempt: 0 });
  const errors = state.errors ?? {};

  const initialText = (name: string): string => {
    if (state.values) return state.values.text[name] ?? "";
    if (name === "tags") return person?.tags.join(", ") ?? "";
    const value = person?.[name as keyof Person];
    return typeof value === "string" ? value : "";
  };
  const initialTypes: string[] =
    state.values?.relationshipTypes ?? person?.relationshipTypes ?? [];

  return (
    // Remount on each failed attempt so inputs show what the user typed.
    <form key={state.attempt} action={formAction} className="space-y-5" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        {TEXT_FIELDS.map((field) => (
          <label key={field.name} className="block">
            <span className="text-sm font-medium text-slate-700">
              {field.label}
              {"required" in field && <span className="text-red-600"> *</span>}
            </span>
            <input
              name={field.name}
              type={field.type}
              defaultValue={initialText(field.name)}
              className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2"
            />
            {errors[field.name] && (
              <span className="mt-1 block text-sm text-red-600">{errors[field.name]}</span>
            )}
          </label>
        ))}
      </div>

      <fieldset>
        <legend className="text-sm font-medium text-slate-700">관계 유형 (여러 개 선택 가능)</legend>
        <div className="mt-2 flex flex-wrap gap-4">
          {RELATIONSHIP_TYPES.map((type) => (
            <label key={type} className="flex items-center gap-2">
              <input
                type="checkbox"
                name="relationshipTypes"
                value={type}
                defaultChecked={initialTypes.includes(type)}
              />
              {RELATIONSHIP_LABELS[type]}
            </label>
          ))}
        </div>
        {errors.relationshipTypes && (
          <span className="mt-1 block text-sm text-red-600">{errors.relationshipTypes}</span>
        )}
      </fieldset>

      <label className="block">
        <span className="text-sm font-medium text-slate-700">태그 (쉼표로 구분)</span>
        <input
          name="tags"
          type="text"
          placeholder="예: 골프, 반도체, 술 안 마심"
          defaultValue={initialText("tags")}
          className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2"
        />
      </label>

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-slate-900 px-4 py-2 text-white hover:bg-slate-700 disabled:opacity-50"
        >
          {pending ? "저장 중…" : submitLabel}
        </button>
        <Link href={cancelHref} className="rounded-md px-4 py-2 text-slate-600 hover:bg-slate-100">
          취소
        </Link>
      </div>
    </form>
  );
}
