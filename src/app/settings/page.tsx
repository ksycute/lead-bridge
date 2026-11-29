import { Suspense } from "react";
import { AlertCircle, Mic } from "lucide-react";
import { saveKeywordsAction } from "@/app/actions";
import { KeywordsForm } from "@/components/KeywordsForm";
import { PageBody, Topbar } from "@/components/Topbar";
import { isRtzrKeyword } from "@/lib/keywords";
import { fetchKeywords } from "@/lib/queries";

async function Keywords() {
  const keywords = await fetchKeywords();
  const skipped = keywords.filter((k) => !isRtzrKeyword(k));
  return (
    <>
      <KeywordsForm action={saveKeywordsAction} keywords={keywords} />
      <p className="text-xs text-muted-foreground">저장된 키워드 {keywords.length}개</p>
      {skipped.length > 0 && (
        <p className="flex items-start gap-1.5 rounded-md bg-[#fbf3db] px-3 py-2 text-xs text-[#402c1b]">
          <AlertCircle className="mt-px size-3.5 shrink-0" />
          <span>
            리턴제로는 한글로만 된 키워드를 받아서, 다음 키워드는 리턴제로에 보내지 않습니다:{" "}
            <strong>{skipped.join(", ")}</strong>. 영어·숫자는 소리 나는 대로 적어 주세요 (예: STT → 에스티티).
          </span>
        </p>
      )}
    </>
  );
}

export default function SettingsPage() {
  return (
    <>
      <Topbar crumbs={[{ label: "설정" }]} />
      <PageBody>
        <div className="mb-10">
          <div className="mb-2 text-[56px] leading-none">⚙️</div>
          <h1 className="text-[40px] leading-tight font-bold">설정</h1>
        </div>

        <section className="space-y-3">
          <div>
            <h2 className="flex items-center gap-2 text-xl font-semibold">
              <Mic className="size-5 text-muted-foreground" />
              음성 변환 키워드
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              녹음에 자주 나오는 사람 이름, 회사 이름, 업계 용어를 적어 두면 음성 변환이 더 정확해집니다.
              한 줄에 하나씩, 20자 이내로 500개까지 적을 수 있습니다.
            </p>
          </div>
          <Suspense fallback={<p className="text-sm text-muted-foreground">불러오는 중…</p>}>
            <Keywords />
          </Suspense>
        </section>
      </PageBody>
    </>
  );
}
