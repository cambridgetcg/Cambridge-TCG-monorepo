import { ComingSoon } from "@/lib/admin/ui";
import { requireAdminPage } from "@/lib/auth/realms";
export const metadata = { title: "Games & Sets" };
export default async function Page() {
  await requireAdminPage();
  return (
    <ComingSoon
      title="Games & Sets"
      description="Create and manage games, sets, and their active status."
      missionId="kingdom-026"
      operatingFromUrl="https://wholesale.cambridgetcg.com/admin/games"
    />
  );
}
