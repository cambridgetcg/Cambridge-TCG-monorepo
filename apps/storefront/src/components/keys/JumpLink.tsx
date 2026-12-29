"use client";

import type { ReactNode } from "react";

/** A link to a place further down the page, which goes there by itself. After a
 * plain "#" link, which Next doesn't know about, Back from the next page
 * changes the address and leaves that page standing. Next's own Link can wait
 * for the server before it moves. */
export function JumpLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <a
      href={`#${to}`}
      className="text-accent underline underline-offset-4 hover:text-accent-strong"
      onClick={(event) => {
        const place = document.getElementById(to);
        if (!place) return;
        event.preventDefault();
        place.scrollIntoView();
        // The next Tab, and a screen reader, go on from there.
        place.tabIndex = -1;
        place.focus({ preventScroll: true });
      }}
    >
      {children}
    </a>
  );
}
