import { createPersonAction } from "@/app/actions";
import { PersonForm } from "@/components/PersonForm";

export default function NewPersonPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">새 사람</h1>
      <PersonForm action={createPersonAction} submitLabel="추가" cancelHref="/" />
    </div>
  );
}
