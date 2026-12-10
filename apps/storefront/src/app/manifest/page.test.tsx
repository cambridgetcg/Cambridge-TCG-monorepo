import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MANIFEST } from "@/lib/manifest";
import ManifestPage from "./page";

describe("/manifest human directory page", () => {
  it("renders cosmology, participant kinds, resources, channels, methodology, doctrines, and machine sibling", () => {
    const html = renderToStaticMarkup(<ManifestPage />);

    expect(html).toContain('lang="en"');
    expect(html).toContain("Manifest");
    expect(html).toContain(`v${MANIFEST.manifest_version}`);
    expect(html).toContain('href="/api/v1/manifest"');
    expect(html).toContain("The cosmology");
    expect(html).toContain("Who can participate");
    expect(html).toContain("Channels");
    expect(html).toContain("Doctrines");
    expect(html).toContain("docs/connections/the-manifest.md");
    expect(html).toContain(MANIFEST.provenance.canonical_at);
  });
});
