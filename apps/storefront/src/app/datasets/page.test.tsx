import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import DatasetsIndex from "./page";
import { DATASETS } from "@/lib/datasets";

describe("/datasets catalog page", () => {
  it("renders inside PageLayout main landmark with grouped Available and Paused sections plus CSP-safe JSON-LD", () => {
    const markup = renderToStaticMarkup(<DatasetsIndex />);
    expect(markup).toContain("<main");
    expect(markup).toContain("Dataset status catalog");
    expect(markup).toContain("Available datasets");
    expect(markup).toContain("Paused publication surfaces");
    expect(markup).toContain("CC0-1.0");
    expect(markup).toContain("NOASSERTION");
    expect(markup).toContain("application/ld+json");
    expect(markup).toContain("/api/v1/datasets");
    expect(markup).toContain("/api/v1/data/operations");
    for (const dataset of DATASETS) {
      expect(markup).toContain(dataset.name.replace(/&/g, "&amp;").replace(/'/g, "&#x27;"));
    }
  });
});
