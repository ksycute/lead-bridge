"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, IdCard, Loader2, Upload } from "lucide-react";
import type { CardScanState, PersonFormState } from "@/app/actions";
import { PersonForm } from "@/components/PersonForm";
import { Button } from "@/components/ui/button";

type Props = {
  scanAction: (prev: CardScanState, formData: FormData) => Promise<CardScanState>;
  createAction: (prev: PersonFormState, formData: FormData) => Promise<PersonFormState>;
};

/** New-person page: optionally read a business card first, then the (prefilled) form. */
export function NewPersonWithCard({ scanAction, createAction }: Props) {
  const [scan, scanFormAction, scanning] = useActionState(scanAction, { attempt: 0 });
  const [picked, setPicked] = useState<string | null>(null);
  const card = scan.card;

  return (
    <div className="space-y-8">
      <form
        key={scan.attempt}
        action={scanFormAction}
        encType="multipart/form-data"
        className="rounded-md border border-dashed border-input bg-[#fbfbfa]"
      >
        <label className="flex cursor-pointer items-center gap-3 px-4 py-3 hover:bg-[#f7f7f5]">
          <IdCard className="size-5 shrink-0 text-muted-foreground" />
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-medium">명함 사진으로 채우기</span>
            <span className="block truncate text-xs text-muted-foreground">
              {picked ?? "명함 사진(JPG, PNG, WebP)을 고르면 AI가 읽어 아래 칸을 채웁니다. 저장 전에 고칠 수 있어요."}
            </span>
          </span>
          <Upload className="size-4 text-muted-foreground" />
          <input
            type="file"
            name="card"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(e) => setPicked(e.currentTarget.files?.[0]?.name ?? null)}
          />
        </label>
        <div className="flex items-center gap-3 border-t border-dashed border-input px-4 py-2">
          {scanning ? (
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" />
              명함을 읽는 중입니다…
            </p>
          ) : scan.error ? (
            <p className="flex items-start gap-1.5 text-xs text-destructive">
              <AlertCircle className="mt-px size-3.5 shrink-0" />
              {scan.error}
            </p>
          ) : card ? (
            <p className="flex items-center gap-1.5 text-xs text-[#0f7b6c]">
              <CheckCircle2 className="size-3.5" />
              명함을 읽었습니다. 아래 내용을 확인하고 &quot;추가&quot;를 눌러 주세요.
            </p>
          ) : null}
          <Button type="submit" size="sm" variant="outline" disabled={scanning} className="ml-auto bg-background">
            {scanning ? "읽는 중…" : "명함 읽기"}
          </Button>
        </div>
      </form>

      {card && scan.duplicates && scan.duplicates.length > 0 && (
        <div className="flex items-start gap-2 rounded-md bg-[#fbf3db] px-3 py-2.5 text-sm text-[#402c1b]">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          <div>
            <p className="font-medium">이미 등록된 사람일 수 있습니다.</p>
            <ul className="mt-1 space-y-0.5">
              {scan.duplicates.map((d) => (
                <li key={d.id}>
                  <Link href={`/people/${d.id}`} className="underline underline-offset-2">
                    {d.name}
                    {d.company ? ` · ${d.company}` : ""}
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-1 text-xs">같은 사람이면 새로 추가하지 말고 그 사람 페이지에서 정보를 고쳐 주세요.</p>
          </div>
        </div>
      )}

      {card && (
        // eslint-disable-next-line @next/next/no-img-element -- served from the local data folder
        <img
          src={`/api/cards/${card.image}`}
          alt="올린 명함 사진"
          className="max-h-56 rounded-md border border-border object-contain"
        />
      )}

      {/* Remount with the card's values each time a card is read. */}
      <PersonForm
        key={`card-${scan.attempt}`}
        action={createAction}
        initial={card ? { ...card, cardDetails: card.details } : undefined}
        cardImage={card?.image}
        submitLabel="추가"
        cancelHref="/"
      />
    </div>
  );
}
