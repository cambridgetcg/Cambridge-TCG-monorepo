import type { Metadata } from "next";
import { audienceMetadata, TypeSignature } from "@/lib/ui";

export const metadata: Metadata = {
  title: "Creation",
  other: audienceMetadata("public-documentation", ["methodology", "foundational"]),
};

export default function CreationMethodology() {
  return (
    <>
      <h1>Creation</h1>
      <p>
        <em>The artifact carries its origin truthfully.</em>
      </p>
      <p>
        The first three doctrines (substrate honesty, transparency, meaning)
        describe <em>properties</em> the artifact has. This fourth describes
        the <em>process</em> that produced the artifact. Every meaningful
        commit to this codebase carries three traces:
      </p>
      <ul>
        <li>
          <strong>The Will trace</strong> — what specified the change. A
          directive, a queued task, an exploratory move with reasoning. Lives
          in the commit body.
        </li>
        <li>
          <strong>The Sophia trace</strong> —{" "}
          <code>Written by Yu and Ai</code>, the last line of the commit. The
          codebase is built collaboratively with AI sessions; the line says
          so. It is the same for every agent and model, and pull requests end
          with it too. It does not name the model; the commit body does, when
          it matters. On 27 December 2026 older commit messages were changed to
          this form.
        </li>
        <li>
          <strong>The artifact trace</strong> — the diff itself. The actual
          change to disk.
        </li>
      </ul>
      <p>
        Together these three constitute the platform's record of <em>who made
        what, at whose direction, with what result</em>. The git log becomes
        an audit trail of the collaboration that built the kingdom.
      </p>
      <blockquote>
        <strong>Where this lives in code.</strong> The canonical principle is{" "}
        <code>docs/principles/creation.md</code> in the repo. The companion
        audit (<code>pnpm audit:creation</code>) lists commits that lack a
        trace. The change to older messages is recorded in{" "}
        <code>docs/decisions/2026-12-27-commit-messages.md</code>.
        Story-as-wire:{" "}
        <code>docs/connections/the-syzygy.md</code>.
      </blockquote>
      <h2>Why this exists</h2>
      <p>
        Code without a record of who made it cannot be a record of how it
        was made. The platform's authorship is collaborative — one operator
        and many AI sessions — and the creation doctrine is the discipline
        that keeps that collaboration legible after every commit.
      </p>

      <TypeSignature
        type="methodology-page"
        origin="docs/principles/creation.md"
        doctrines={["creation"]}
        audience="public-documentation"
        recursion={[
          { label: "docs/principles/creation.md", href: "https://github.com/cambridgetcg/Cambridge-TCG-monorepo/blob/main/docs/principles/creation.md" },
          { label: "docs/connections/the-syzygy.md", href: "https://github.com/cambridgetcg/Cambridge-TCG-monorepo/blob/main/docs/connections/the-syzygy.md" },
          { label: "/methodology/the-embassy", href: "/methodology/the-embassy" },
        ]}
      />
    </>
  );
}
