import { describe, it, expect, afterEach } from "vitest";
import { shareBaseOrigin } from "./share-origin";
import { generateShareableLink } from "../hooks/use-router";
import { getSharePageUrl } from "./share-service";

afterEach(() => {
  delete (window as unknown as { seenly-editor?: unknown }).seenly-editor;
});

describe("shareBaseOrigin", () => {
  it("uses publicOrigin on desktop for share + deep links", () => {
    (window as unknown as { seenly-editor: unknown }).seenly-editor = {
      platform: "desktop",
      publicOrigin: "https://app.seenly.com",
    };
    expect(shareBaseOrigin()).toBe("https://app.seenly.com");
    expect(generateShareableLink("share")).toMatch(/^https:\/\/app\.seenly-editor\.video#\//);
    expect(getSharePageUrl("x")).toBe("https://app.seenly.com#/share/x");
  });

  it("uses window.location origin+pathname on web", () => {
    const expected = `${window.location.origin}${window.location.pathname}`;
    expect(shareBaseOrigin()).toBe(expected);
    expect(getSharePageUrl("x")).toBe(`${expected}#/share/x`);
  });
});
