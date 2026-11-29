import { createPersonAction, scanCardAction } from "@/app/actions";
import { NewPersonWithCard } from "@/components/NewPersonWithCard";
import { PageBody, Topbar } from "@/components/Topbar";

export default function NewPersonPage() {
  return (
    <>
      <Topbar crumbs={[{ label: "사람", href: "/" }, { label: "새 사람" }]} />
      <PageBody>
        <NewPersonWithCard scanAction={scanCardAction} createAction={createPersonAction} />
      </PageBody>
    </>
  );
}
