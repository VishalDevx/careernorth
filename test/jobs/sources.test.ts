import { describe, expect, it } from "vitest";
import { decodeEntities, htmlToText, relevance } from "../../src/jobs/sources.js";

describe("htmlToText", () => {
  it("keeps list structure and decodes entities", () => {
    const text = htmlToText("<p>We&#39;re hiring &amp; growing</p><ul><li>React</li><li>Node&nbsp;js</li></ul>");
    expect(text).toBe("We're hiring & growing\n- React\n- Node js");
  });

  it("drops scripts and styles", () => {
    expect(htmlToText("<style>p{}</style><script>alert(1)</script><b>Hi</b>")).toBe("Hi");
  });

  it("decodes hex entities", () => {
    expect(decodeEntities("caf&#xe9;")).toBe("café");
  });
});

describe("relevance", () => {
  it("requires a query term in the title", () => {
    expect(relevance({ title: "Freelance Copywriter", description: "Experience with React is a plus" }, "react developer")).toBe(0);
  });

  it("ranks title matches above body matches", () => {
    const strong = relevance({ title: "Senior React Developer", description: "React, TypeScript" }, "react developer");
    const weak = relevance({ title: "Frontend Developer", description: "We use React" }, "react developer");
    expect(strong).toBeGreaterThan(weak);
    expect(weak).toBeGreaterThan(0);
  });

  it("ignores filler words like remote/jobs", () => {
    expect(relevance({ title: "Data Analyst", description: "" }, "remote data analyst jobs")).toBeGreaterThan(0);
  });
});
