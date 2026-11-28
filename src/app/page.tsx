import Link from "next/link";
import { Suspense } from "react";
import { Plus } from "lucide-react";
import { PeopleTable } from "@/components/PeopleTable";
import { PageBody, Topbar } from "@/components/Topbar";
import { buttonVariants } from "@/components/ui/button";
import { fetchPeople } from "@/lib/queries";
import { cn } from "@/lib/utils";

async function People() {
  const people = await fetchPeople();

  if (people.length === 0) {
    return (
      <div className="border-t border-border py-12 text-center text-sm text-muted-foreground">
        <p>아직 등록된 사람이 없습니다.</p>
        <Link
          href="/people/new"
          className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "mt-2 text-muted-foreground")}
        >
          <Plus />첫 번째 사람 추가하기
        </Link>
      </div>
    );
  }

  return <PeopleTable people={people} showNewRow />;
}

export default function Home() {
  return (
    <>
      <Topbar crumbs={[{ label: "사람" }]} />
      <PageBody>
        <div className="mb-8">
          <div className="mb-2 text-[56px] leading-none">👥</div>
          <h1 className="text-[40px] leading-tight font-bold">사람</h1>
          <p className="mt-1 text-muted-foreground">만난 사람들을 기록하고, 다음 만남을 준비합니다.</p>
        </div>
        <Suspense fallback={<p className="text-sm text-muted-foreground">불러오는 중…</p>}>
          <People />
        </Suspense>
      </PageBody>
    </>
  );
}
