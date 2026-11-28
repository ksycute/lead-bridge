import Link from "next/link";
import { PageBody } from "@/components/Topbar";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <PageBody>
      <div className="py-16 text-center">
        <div className="mb-3 text-5xl">🔍</div>
        <p className="text-muted-foreground">찾을 수 없는 페이지입니다.</p>
        <Link href="/" className={buttonVariants({ variant: "ghost", className: "mt-3" })}>
          사람 목록으로
        </Link>
      </div>
    </PageBody>
  );
}
