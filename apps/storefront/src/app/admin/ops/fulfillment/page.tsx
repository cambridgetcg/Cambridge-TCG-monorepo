import { ComingSoon } from "@/lib/admin/ui";
import { requireAdminPage } from "@/lib/auth/realms";
export const metadata = { title: "Fulfillment" };
export default async function Page() {
  await requireAdminPage();
  return (
    <ComingSoon
      title="Fulfillment"
      description="Pick lists, shipping labels, and order tracking across channels."
      missionId="kingdom-033"
    />
  );
}
