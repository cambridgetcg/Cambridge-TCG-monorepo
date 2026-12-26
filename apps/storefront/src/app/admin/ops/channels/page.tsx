import { ComingSoon } from "@/lib/admin/ui";
import { requireAdminPage } from "@/lib/auth/realms";
export const metadata = { title: "Channels" };
export default async function Page() {
  await requireAdminPage();
  return (
    <ComingSoon
      title="Channels"
      description="Shopify, eBay, and CardMarket sync status and configuration."
      missionId="kingdom-034"
      operatingFromUrl="https://wholesale.cambridgetcg.com/admin/channels"
    />
  );
}
