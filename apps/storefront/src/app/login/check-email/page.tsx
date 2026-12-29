import Link from "next/link";
import { isAccountAdmissionOpen } from "@/lib/release/production-gates";
import { voice } from "@/lib/wardrobe/voice";

export default function CheckEmailPage() {
  // While accounts are closed, an address without one gets no email, so nothing
  // here may say that a letter is on its way.
  const open = isAccountAdmissionOpen();
  return (
    <main className="min-h-screen bg-page flex items-center justify-center">
      <div className="max-w-sm px-4 text-center">
        <h1 className="text-2xl font-display font-semibold text-ink mb-3">Check your email</h1>
        {open && (
          <p className="font-display italic text-ink-muted mb-2">
            {voice("standard", "login.checkEmail")}
          </p>
        )}
        <p className="text-sm text-ink-muted mb-6">
          {open
            ? "A sign-in link has been sent to your email address."
            : "If your address has an account, a sign-in link will arrive. New accounts are closed for now, so any other address gets no email."}
        </p>
        <p className="text-sm text-ink-faint mb-6">
          Check your spam folder if you don&apos;t see it.
        </p>
        <Link href="/login" className="text-sm text-accent hover:underline">
          Try a different email
        </Link>
      </div>
    </main>
  );
}
