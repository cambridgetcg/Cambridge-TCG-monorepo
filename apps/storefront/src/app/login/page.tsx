import { Suspense } from "react";
import { isAccountAdmissionOpen, NEW_ACCOUNTS_CLOSED } from "@/lib/release/production-gates";
import { LoginForm } from "./_client";

// The switch is read on each request: the root layout reads cookies, so
// nothing here is prerendered.
export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm accountsClosed={isAccountAdmissionOpen() ? null : NEW_ACCOUNTS_CLOSED.en} />
    </Suspense>
  );
}
