import { redirect } from "next/navigation";

// Sends /account/membership bookmarks to the consolidated membership & plan panel.
export default function AccountMembershipPage() {
  redirect("/account/data#membership-plan");
}
