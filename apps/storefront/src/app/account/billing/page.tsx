import { redirect } from "next/navigation";

// Redirects /account/billing bookmarks to the live consolidated membership &
// Stripe billing portal panel at /account/data#membership-plan.
export default function AccountBillingRedirectPage() {
  redirect("/account/data#membership-plan");
}
