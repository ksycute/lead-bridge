import { createPersonAction } from "@/app/actions";
import { PersonForm } from "@/components/PersonForm";
import { PageBody, Topbar } from "@/components/Topbar";

export default function NewPersonPage() {
  return (
    <>
      <Topbar crumbs={[{ label: "사람", href: "/" }, { label: "새 사람" }]} />
      <PageBody>
        <PersonForm action={createPersonAction} submitLabel="추가" cancelHref="/" />
      </PageBody>
    </>
  );
}
