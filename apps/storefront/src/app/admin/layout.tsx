// Admin role gate (Data Access Layer pattern).
//
// proxy.ts already redirected logged-out visitors at the network edge
// (cookie-presence check, no DB). This layout checks the role before it
// draws the admin shell.
//
// It does not protect the pages under it. Next.js can render a page without
// re-running its layout, so every server page here, and any
// generateMetadata that reads data, starts with its own
// `await requireAdminPage()`. React `cache()` keeps that to one DB read a
// request. See "Layouts and auth checks" in Next's authentication guide.
//
// See lib/auth/realms.ts for the helper; docs/connections/the-four-auth-realms.md
// for the realm topology.

import { requireAdminPage } from "@/lib/auth/realms";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdminPage();
  return <>{children}</>;
}
