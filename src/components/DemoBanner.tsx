import { TriangleAlert } from "lucide-react";
import { fetchIsDemoData } from "@/lib/queries";

/** Shown on every screen when the loaded database is demo data. */
export async function DemoBanner() {
  if (!(await fetchIsDemoData())) return null;
  return (
    <div
      role="note"
      className="flex items-center justify-center gap-2 bg-[#fdecc8] px-4 py-1.5 text-center text-xs text-[#402c1b]"
    >
      <TriangleAlert className="size-3.5 shrink-0" />
      <span>
        <strong>데모 데이터</strong> — 실존 기업명에 가상의 인물과 가상의 대화·딜 내용을 섞은 시연용 예시이며, 사실이 아닙니다.
      </span>
    </div>
  );
}
