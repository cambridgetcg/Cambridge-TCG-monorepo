import { ComingSoon } from "@/lib/admin/ui";
import { requireAdminPage } from "@/lib/auth/realms";
export const metadata = { title: "Clients" };
export default async function Page() {
  await requireAdminPage();
  return (
    <ComingSoon
      title="Clients"
      description="B2B client management — discount tiers, spend history, and orders."
      missionId="kingdom-026"
      operatingFromUrl="https://wholesale.cambridgetcg.com/admin/clients"
    />
  );
}
