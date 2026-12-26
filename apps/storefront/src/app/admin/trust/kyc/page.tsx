import { ComingSoon } from "@/lib/admin/ui";
import { requireAdminPage } from "@/lib/auth/realms";
export const metadata = { title: "KYC Verifications" };
export default async function Page() {
  await requireAdminPage();
  return (
    <ComingSoon
      title="KYC Verifications"
      description="Identity document review — approve or reject."
      missionId="kingdom-025"
      operatingFromUrl="https://cambridgetcg.com/admin/verifications"
    />
  );
}
