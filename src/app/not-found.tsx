import Link from "next/link";

export default function NotFound() {
  return (
    <div className="rounded-lg border border-dashed border-slate-300 bg-white p-10 text-center text-slate-600">
      <p>찾을 수 없는 페이지입니다.</p>
      <Link href="/" className="mt-3 inline-block text-indigo-600 hover:underline">
        사람 목록으로
      </Link>
    </div>
  );
}
