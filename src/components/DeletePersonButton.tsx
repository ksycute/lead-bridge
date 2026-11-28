"use client";

import { useFormStatus } from "react-dom";

type Props = {
  name: string;
  deleteAction: () => Promise<void>;
};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded-md px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50"
    >
      {pending ? "삭제 중…" : "삭제"}
    </button>
  );
}

export function DeletePersonButton({ name, deleteAction }: Props) {
  return (
    <form
      action={deleteAction}
      onSubmit={(e) => {
        if (!confirm(`${name}님을 삭제할까요? 되돌릴 수 없습니다.`)) e.preventDefault();
      }}
    >
      <SubmitButton />
    </form>
  );
}
