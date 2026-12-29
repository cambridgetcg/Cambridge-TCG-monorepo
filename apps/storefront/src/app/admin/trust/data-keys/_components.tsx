"use client";

import { useTransition, type ReactNode } from "react";
import { adminEndDataKey } from "./_actions";
import { searchFor } from "./_search";

/** Goes around the search form. Staff look for a key when it got out, and may
 * paste all of it: it is cut before it goes into the address, where the
 * browser's history and our request logs would keep it. */
export function CutPastedKey({ children }: { children: ReactNode }) {
  return (
    <div
      onSubmit={(event) => {
        const box = (event.target as HTMLFormElement).elements.namedItem("q");
        if (box instanceof HTMLInputElement) box.value = searchFor(box.value);
      }}
    >
      {children}
    </div>
  );
}

export function EndKey({ id, ownerId, name, startsWith }: { id: string; ownerId: string; name: string; startsWith: string }) {
  const [pending, start] = useTransition();

  function onEnd() {
    const reason = window.prompt(
      `End “${name}” (${startsWith}…)? It stops working at once, and can't be brought back. Reason, for the staff log:`,
    );
    // Null is Cancel. An empty reason goes on, and the server says it needs one.
    if (reason === null) return;
    start(async () => {
      try {
        const r = await adminEndDataKey({ id, owner_id: ownerId, reason });
        if (!r.ok) alert(r.error);
      } catch {
        // The connection dropped, or the database failed: the same from here.
        alert("No clear answer, so the key may still work. Load the page again and look.");
      }
    });
  }

  return (
    <button
      type="button"
      onClick={onEnd}
      disabled={pending}
      aria-label={`End “${name}”`}
      className="min-h-11 px-3 rounded-md border border-red-700 text-xs text-red-300 disabled:opacity-50"
    >
      End
    </button>
  );
}
