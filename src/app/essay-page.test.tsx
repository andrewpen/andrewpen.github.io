import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { EssayPage } from "./EssayPage";
import { posts } from "./content";
import { generatedEssays } from "../content/writing";

describe("data-driven essays published via scripts/publish-essay.mjs", () => {
  it("renders every published essay with valid headings, TOC anchors, and HTML entrypoints", () => {
    for (const essay of generatedEssays) {
      const { container } = render(<EssayPage slug={essay.slug} />);
      const h1 = container.querySelector("h1");
      expect(h1?.textContent).toBe(essay.title);

      for (const section of essay.sections) {
        const heading = container.querySelector(`h2[id="${section.id}"]`);
        expect(heading?.textContent, `missing heading #${section.id}`).toBe(section.title);
        const tocLink = container.querySelector(`nav.essay-toc a[href="#${section.id}"]`);
        expect(tocLink?.textContent, `missing TOC link #${section.id}`).toBe(section.title);
      }

      const listed = posts.find((p) => p.slug === essay.slug);
      expect(listed?.hasFullPost, `${essay.slug} must appear in posts`).toBe(true);

      const htmlPath = resolve(__dirname, `../../writing/${essay.slug}.html`);
      expect(existsSync(htmlPath), `missing ${htmlPath}`).toBe(true);
      const html = readFileSync(htmlPath, "utf8");
      expect(html).toContain(`https://andrewpendleton.io/writing/${essay.slug}.html`);
      expect(html).toContain(`/src/entries/writing-${essay.slug}.tsx`);
    }
  });
});
